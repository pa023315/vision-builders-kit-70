import assert from 'node:assert/strict';
import { groupStoredProjects, identifyProject, syncCandidates } from './sync-supabase.mjs';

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
console.log('project identity checks passed');
