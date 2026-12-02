import { createClient } from '@supabase/supabase-js';
import { campaignHasEnded, identifyProject } from '../../src/lib/crowdfunding-campaign.mjs';

import {
  classifyProject,
  resolveEffectiveClassification,
} from './classifier.mjs';

export { identifyProject };

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

export function createServiceClient() {
  return createClient(
    requireEnv('SUPABASE_URL'),
    requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}

export async function createFetchRun(
  supabase,
  { source, pages_requested = 0, metadata = {} },
) {
  const { data, error } = await supabase
    .from('crowdfunding_fetch_runs')
    .insert({
      source,
      pages_requested,
      metadata,
    })
    .select('id')
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function finishFetchRun(supabase, runId, updates = {}) {
  const { data, error } = await supabase
    .from('crowdfunding_fetch_runs')
    .update({
      ...updates,
      finished_at: new Date().toISOString(),
    })
    .eq('id', runId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

function countByEffectiveClassification(rows) {
  return rows.reduce(
    (counts, row) => {
      const effective = resolveEffectiveClassification(row);
      counts[`${effective}_count`] += 1;
      return counts;
    },
    {
      approved_count: 0,
      review_count: 0,
      rejected_count: 0,
    },
  );
}

async function fetchExistingRows(supabase, platform) {
  const rows = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('crowdfunding_tracked_projects')
      .select(
        'id,platform,source_url,title,description,image_url,currency,pledged_amount,goal_amount,percent_funded,backer_count,manual_classification,ignore_forever,admin_note,auto_classification,first_seen_at,last_seen_at,end_at,project_status,raw_payload',
      )
      .eq('platform', platform)
      .order('id')
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

function reviewPriority(row) {
  if (row.ignore_forever) return 4;
  if (row.manual_classification === 'rejected') return 3;
  if (row.manual_classification === 'review') return 2;
  if (row.manual_classification === 'approved') return 1;
  return 0;
}

export function groupStoredProjects(platform, rows) {
  const ordered = [...rows].sort((a, b) =>
    reviewPriority(b) - reviewPriority(a) ||
    Number(Boolean(b.admin_note)) - Number(Boolean(a.admin_note)) ||
    a.first_seen_at.localeCompare(b.first_seen_at) ||
    a.id.localeCompare(b.id),
  );
  const primary = new Map();
  const duplicates = [];
  for (const row of ordered) {
    const { id } = identifyProject(platform, row.source_url);
    if (primary.has(id)) duplicates.push({ row, primaryId: primary.get(id).id });
    else primary.set(id, row);
  }
  return { primary, duplicates };
}

function buildUpsertRow(candidate, existingRow) {
  const classification = classifyProject(candidate);
  const effective_classification = resolveEffectiveClassification({
    ...classification,
    manual_classification: existingRow?.manual_classification,
    ignore_forever: existingRow?.ignore_forever,
  });

  const updatedAt = new Date().toISOString();
  const campaign = {
    platform: candidate.platform,
    end_at: candidate.end_at ?? existingRow?.end_at ?? null,
    project_status: !candidate.end_at && existingRow?.project_status === 'ended'
      ? 'ended'
      : candidate.project_status ?? 'unknown',
    last_seen_at: updatedAt,
    raw_payload: {
      ...(candidate.raw_payload ?? {}),
      raw_text: candidate.raw_text ?? '',
    },
  };
  if (campaignHasEnded(campaign)) campaign.project_status = 'ended';

  return {
    ...campaign,
    platform: candidate.platform,
    source_id: candidate.source_id,
    source_url: candidate.source_url,
    title: candidate.title,
    description: candidate.description ?? '',
    image_url: candidate.image_url ?? existingRow?.image_url ?? null,
    currency: candidate.currency ?? existingRow?.currency ?? null,
    pledged_amount: candidate.pledged_amount ?? existingRow?.pledged_amount ?? 0,
    goal_amount: candidate.goal_amount ?? existingRow?.goal_amount ?? 0,
    percent_funded: candidate.percent_funded ?? existingRow?.percent_funded ?? 0,
    backer_count: candidate.backer_count ?? existingRow?.backer_count ?? 0,
    auto_classification: classification.auto_classification,
    effective_classification,
    confidence: classification.confidence,
    classification_reasons: classification.classification_reasons,
    last_fetched_at: updatedAt,
  };
}

export async function reconcileProjects(supabase, platform) {
  const rows = await fetchExistingRows(supabase, platform);
  const { primary, duplicates } = groupStoredProjects(platform, rows.filter((row) => !row.raw_payload?.duplicate_of));
  const publishedArchives = rows
    .filter((row) => row.raw_payload?.duplicate_of && !row.manual_classification && row.auto_classification === 'approved')
    .map((row) => ({ row, primaryId: row.raw_payload.duplicate_of }));
  let reclassified = 0;
  let ended = 0;
  const now = Date.now();
  for (const row of primary.values()) {
    const classification = classifyProject(row);
    const updates = {};
    if (row.auto_classification !== classification.auto_classification) {
      Object.assign(updates, classification);
      reclassified += 1;
    }
    if (row.project_status !== 'ended' && campaignHasEnded(row, now)) {
      updates.project_status = 'ended';
      row.project_status = 'ended';
      ended += 1;
    }
    if (Object.keys(updates).length === 0) continue;
    const { error } = await supabase.from('crowdfunding_tracked_projects')
      .update(updates).eq('id', row.id);
    if (error) throw error;
  }
  for (const { row, primaryId } of [...duplicates, ...publishedArchives]) {
    const updates = { raw_payload: { ...row.raw_payload, duplicate_of: primaryId } };
    if (!row.manual_classification && row.auto_classification === 'approved') {
      updates.raw_payload.pre_archive_auto_classification = row.auto_classification;
      updates.auto_classification = 'rejected';
    }
    const { error } = await supabase.from('crowdfunding_tracked_projects')
      .update(updates)
      .eq('id', row.id);
    if (error) throw error;
  }
  return { primary, reclassified, ended, duplicatesArchived: duplicates.length, publishedArchivesHidden: publishedArchives.length };
}

export async function syncCandidates(supabase, candidates, existingRows) {
  const unique = new Map();
  for (const candidate of candidates) {
    const identity = identifyProject(candidate.platform, candidate.source_url);
    if (!unique.has(identity.id)) unique.set(identity.id, { candidate, identity });
  }
  let createdCount = 0;
  const upsertRows = [...unique.values()].map(({ candidate, identity }) => {
    const existing = existingRows.get(identity.id);
    if (!existing) createdCount += 1;
    return buildUpsertRow({
      ...candidate,
      source_id: identity.id,
      source_url: existing?.source_url ?? identity.url,
    }, existing);
  });

  const { error } = await supabase
    .from('crowdfunding_tracked_projects')
    .upsert(upsertRows, { onConflict: 'platform,source_url' });

  if (error) {
    throw error;
  }

  const counts = countByEffectiveClassification(upsertRows);

  return {
    candidates_found: upsertRows.length,
    created_count: createdCount,
    updated_count: upsertRows.length - createdCount,
    ...counts,
  };
}
