import assert from 'node:assert/strict';

import {
  parseCampfireCandidates,
  parseKicktraqCandidates,
  parseKicktraqFeed,
} from './fetch-sources.mjs';

const kicktraqHtml = `
  <div class="project">
    <div class="project-image">
      <img
        src="/thumbs/projects/example-low.jpg"
        srcset="/thumbs/projects/example-low.jpg 320w, /big/projects/example-high.jpg 1024w"
        alt="Example"
      >
    </div>
    <h2><a href="/projects/example/high-res-game/">High Res Game</a></h2>
    <div>A pixel art video game.</div>
    <div class="project-details">
      Funding: $1,000 of $5,000 (20% funded) Backers: 25 Campaign Dates: Jan 1 - Feb 1 Time left: 7 days
    </div>
  </div>
`;

const campfireHtml = `
  <script>start({projectCards:[{id:123456,status:"opened",ended_at:"2026-12-31T23:59:59+09:00",succeeded_at:"2026-12-01T09:00:00+09:00"},{id:123457,status:"closed",ended_at:"2026-11-20T23:59:59+09:00"}],total:2})</script>
  <article class="project-card">
    <a href="/projects/123456/view">
      <img
        data-src="https://static.camp-fire.jp/uploads/project/image/123456/high-cover.jpg"
        src="https://static.camp-fire.jp/assets/placeholder.png"
        alt="LAST JOB"
      >
      <h3>ゾンビ×超能力 サバイバルADVゲーム『LAST JOB』を届けたい！</h3>
      <p>2%</p>
      <p>現在 76,500 円</p>
      <p>支援者 8 人</p>
    </a>
  </article>
  <a href="/projects/123457/view"><h3>Closed video game</h3><p>120%</p></a>
  <a href="/projects/123456/view?list=popular"><h3>Duplicate link</h3></a>
`;

const kicktraqCandidates = parseKicktraqCandidates(
  kicktraqHtml,
  'https://www.kicktraq.com/categories/games/video%20games/',
);

assert.equal(kicktraqCandidates.length, 1);
assert.equal(
  kicktraqCandidates[0].image_url,
  'https://www.kicktraq.com/big/projects/example-high.jpg',
);

const campfireCandidates = parseCampfireCandidates(
  campfireHtml,
  'https://camp-fire.jp/projects/search?category=game&page=1',
);

assert.equal(campfireCandidates.length, 2);
assert.equal(campfireCandidates[0].end_at, '2026-12-31T14:59:59.000Z');
assert.equal(campfireCandidates[0].project_status, 'active');
assert.equal(campfireCandidates[1].project_status, 'ended');
assert.equal(
  campfireCandidates[0].image_url,
  'https://static.camp-fire.jp/uploads/project/image/123456/high-cover.jpg',
);
assert.equal(
  campfireCandidates[0].title,
  'ゾンビ×超能力 サバイバルADVゲーム『LAST JOB』を届けたい！',
);

const [feedProject] = parseKicktraqFeed(`
  <rss><channel><item>
    <title><![CDATA[Festive NES Arcade Game]]></title>
    <link>http://www.kicktraq.com/projects/studio/nes-game/</link>
    <description><![CDATA[<img src="https://i.kickstarter.com/cover.jpg"><br />
      A new NES game. &#91;currently &pound;436 (67%) of &pound;650 goal&#93;
    ]]></description>
  </item></channel></rss>
`);
assert.equal(feedProject.source_url, 'https://www.kicktraq.com/projects/studio/nes-game/');
assert.equal(feedProject.image_url, 'https://i.kickstarter.com/cover.jpg');
assert.equal(feedProject.pledged_amount, 436);
assert.equal(feedProject.goal_amount, 650);
assert.equal(feedProject.percent_funded, 67);
assert.equal(feedProject.currency, '\u00a3');
assert.equal(feedProject.backer_count, undefined);

console.log('image and source parsing checks passed');
