import assert from 'node:assert/strict';

import {
  classifyProject,
  resolveEffectiveClassification,
} from './classifier.mjs';

const approvedGame = classifyProject({
  title: 'Pixel art roguelike RPG',
  description:
    'A pixel art roguelike RPG for Steam and Nintendo Switch with a playable demo, trailer, and gameplay footage.',
});
assert.equal(approvedGame.auto_classification, 'approved');
assert.ok(approvedGame.confidence >= 65);

const rejectedBoardGame = classifyProject({
  title: 'Tabletop board game',
  description:
    'A tabletop board game with dice, miniatures, and card game mechanics.',
});
assert.equal(rejectedBoardGame.auto_classification, 'rejected');

const mixedProject = classifyProject({
  title: 'Adventure game artbook',
  description:
    'An adventure game artbook campaign with a Steam key reward, merch, and behind-the-scenes goods.',
});
assert.equal(mixedProject.auto_classification, 'review');

const campfireBoardGame = classifyProject({
  title: 'Slay the Spire - Downfall ボードゲーム 日本語版',
});
assert.equal(campfireBoardGame.auto_classification, 'rejected');

const campfireRealEvent = classifyProject({
  title: '【LIAR GAME×今際の国のアリス】没入型リアル・デスゲーム体験を生み出す！',
});
assert.equal(campfireRealEvent.auto_classification, 'rejected');

const campfirePcPurchase = classifyProject({
  title: '高品質な配信環境へ。架城シエスタの新型PC購入プロジェクト',
});
assert.equal(campfirePcPurchase.auto_classification, 'review');

const campfireVisualNovel = classifyProject({
  title: '男性Vライバーノベルゲーム！「ニュー・ライフ」製作プロジェクト',
});
assert.equal(campfireVisualNovel.auto_classification, 'approved');
const campfireNovelCardGame = classifyProject({
  title: 'ナンパで戦う！？ノベル×カードゲーム『勇ざこ』制作プロジェクト',
});
assert.equal(campfireNovelCardGame.auto_classification, 'approved');
assert.equal(classifyProject({
  title: '『勇者がざぁこで魔王ちゃんを倒せるの？』PCゲーム制作プロジェクト',
}).auto_classification, 'approved');
assert.equal(classifyProject({
  title: 'オリジナルのアナログカードゲーム制作プロジェクト',
}).auto_classification, 'rejected');
assert.equal(classifyProject({
  title: 'Pixel art roguelike RPG official merchandise and plush rewards',
}).auto_classification, 'approved');
for (const title of [
  'Santa Soars: A New Festive NES Arcade Game',
  'プレイヤーが主人公となるWebゲーム「鏡の占い師KAGAMI」',
  '『義妹生活』ゲーム化＆追加ＤＬＣ制作プロジェクト',
]) {
  assert.equal(classifyProject({ title }).auto_classification, 'approved', title);
}

assert.equal(classifyProject({
  title: 'Launch trailer for our creator studio',
  description: 'Watch our demo and join the beta.',
  raw_payload: { page_url: 'https://example.com/steam' },
}).auto_classification, 'review');

assert.equal(classifyProject({
  title: 'Space Pilot - a video game',
  description: 'Coming to Steam. Artbook and plush included as bonus rewards.',
}).auto_classification, 'approved');

assert.equal(classifyProject({
  title: 'Learn to build video games',
  description: 'A game development course with a playable demo.',
}).auto_classification, 'review');

const ignoredProject = resolveEffectiveClassification({
  ignore_forever: true,
  manual_classification: 'approved',
  auto_classification: 'approved',
});
assert.equal(ignoredProject, 'rejected');

const manuallyRejectedProject = resolveEffectiveClassification({
  manual_classification: 'rejected',
  auto_classification: 'approved',
});
assert.equal(manuallyRejectedProject, 'rejected');

console.log('classifier checks passed');
