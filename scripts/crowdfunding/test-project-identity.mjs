import assert from 'node:assert/strict';
import { groupStoredProjects, identifyProject, syncCandidates } from './sync-supabase.mjs';
import { campaignHasEnded, visibleActiveCampaigns } from '../../src/lib/crowdfunding-campaign.mjs';

const firstUrl = 'https://camp-fire.jp/projects/123/view?list=game_popular';
const secondUrl = 'https://camp-fire.jp/projects/123/view?list=game_fresh';
assert.deepEqual(identifyProject('campfire', firstUrl), identifyProject('campfire', secondUrl));
assert.equal(
  identifyProject('kickstarter', 'https://www.kickstarter.com/projects/studio/game?ref=search').id,
  identifyProject('kickstarter', 'https://www.kicktraq.com/projects/studio/game/').id,
);

const { primary, duplicates } = groupStoredProjects('campfire', [
  { id: 'original', source_url: firstUrl, first_seen_at: '2026-06-01' },
  { id: 'reviewed', source_url: secondUrl, first_seen_at: '2026-06-02', manual_classification: 'rejected' },
]);
assert.equal(primary.get('123').id, 'reviewed');
assert.equal(duplicates[0].primaryId, 'reviewed');

const supabase = {
  from(table) {
    assert.equal(table, 'crowdfunding_tracked_projects');
    return {
      upsert(rows) {
        assert.equal(rows.length, 1);
        assert.equal(rows[0].source_url, secondUrl);
        assert.equal(rows[0].source_id, '123');
        assert.equal(rows[0].effective_classification, 'rejected');
        return { error: null };
      },
    };
  },
};
const candidate = { platform: 'campfire', title: 'A video game' };
const result = await syncCandidates(supabase, [
  { ...candidate, source_url: firstUrl },
  { ...candidate, source_url: secondUrl },
], primary);
assert.equal(result.created_count, 0);
assert.equal(result.updated_count, 1);

const now = Date.parse('2026-12-02T01:00:00Z');
const active = {
  id: 'active', platform: 'campfire', source_url: firstUrl,
  project_status: 'active', end_at: '2026-12-03T00:00:00Z',
  last_seen_at: '2026-12-02T00:00:00Z', percent_funded: 120,
};
assert.equal(campaignHasEnded({
  platform: 'kickstarter', project_status: 'active',
  raw_payload: { campaign_dates: 'July 15th -> August 14th (2026)' },
}, now), true);
assert.equal(campaignHasEnded({
  ...active, end_at: null, last_seen_at: '2026-08-04T00:00:00Z',
  raw_payload: { list_text: '120% 残り 18 時間' },
}, now), true);
assert.deepEqual(visibleActiveCampaigns([
  { ...active, id: 'archive', raw_payload: { duplicate_of: 'active' } },
  active,
  { ...active, id: 'duplicate', source_url: secondUrl },
  { ...active, id: 'past', source_url: 'https://camp-fire.jp/projects/456/view', end_at: '2026-12-01T00:00:00Z' },
  { ...active, id: 'stale', source_url: 'https://camp-fire.jp/projects/789/view', end_at: null, last_seen_at: '2026-08-04T00:00:00Z' },
], now).map((project) => project.id), ['active']);
console.log('project identity checks passed');
