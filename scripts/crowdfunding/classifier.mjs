const POSITIVE_SIGNALS = [
  'video game',
  'steam',
  'nintendo switch',
  'playstation',
  'ps5',
  'xbox',
  'pc game',
  'windows game',
  'mac game',
  'itch.io',
  'gameplay',
  'demo',
  'playable demo',
  'trailer',
  'early access',
  'alpha',
  'beta',
  'unity',
  'unreal',
  'godot',
  'game engine',
  'rpg',
  'jrpg',
  'action game',
  'adventure game',
  'visual novel',
  'metroidvania',
  'roguelike',
  'simulation',
  'pixel art',
  'indie game',
  'ビデオゲーム',
  'デジタルゲーム',
  'pcゲーム',
  'steam版',
  'switch版',
  'playstation版',
  'プレイステーション',
  'xbox版',
  'advゲーム',
  'ノベルゲーム',
  'シューティングゲーム',
  'アクションゲーム',
  'jrpg',
  'ローグライク',
  'ビジュアルノベル',
  'インディーゲーム',
  '体験版',
  'デモ版',
  'ゲームプレイ',
];

const GAME_FORMAT = /\b(?:video games?|pc games?|windows game|mac game|mobile games?|smartphone games?|console games?|browser games?|web games?|indie games?|visual novel|metroidvania|roguelike|jrpg|srpg)\b|\b(?:nes|snes|game boy) (?:[a-z-]+ ){0,2}games?\b|ビデオゲーム|デジタルゲーム|(?:pc|web|ブラウザ|スマホ|モバイル|携帯|家庭用|コンシューマー|adv|ノベル|シューティング|アクション)ゲーム|ノベル[×xX・]?カード(?:バトル)?ゲーム|ゲーム化.{0,12}dlc|ローグライク|インディーゲーム/u;
const GAME_RELEASE = /\b(?:coming to|launch(?:ing)? on|releas(?:e|ing) on|available on|for)\s+(?:steam|nintendo switch|playstation|ps5|xbox|itch\.io)\b|steam版|switch版|playstation版|xbox版/u;
const NON_GAME_PURPOSE = /\b(?:course|tutorial|workshop|convention|festival|documentary|gaming pc|streaming setup|learn to (?:build|make|develop))\b|講座|ワークショップ|交流会|購入プロジェクト/u;
const PHYSICAL_FORMAT = /\b(?:board games?|tabletop|trpg|tcg|playing cards?)\b|ボードゲーム|ボドゲ|アナログ.{0,8}ゲーム|実物.{0,8}(?:カード|ゲーム)|トレーディングカード|リアル[・\s-]*デスゲーム|体験型エンタメ/u;

const NEGATIVE_SIGNALS = [
  'board game',
  'tabletop',
  'card game',
  'trpg',
  'dice',
  'miniature',
  'tcg',
  'playing cards',
  'tabletop game',
  'book',
  'comic',
  'manga',
  'artbook',
  'novel',
  'soundtrack only',
  'merch',
  'figure',
  'plush',
  'event',
  'exhibition',
  'vtuber event',
  'goods',
  'ボードゲーム',
  'ボドゲ',
  '書籍',
  '漫画',
  '展示',
  'イベント',
  'リアル・デスゲーム',
  'リアルデスゲーム',
  '体験型エンタメ',
];

function findSignals(text, signals) {
  return signals.filter((signal) => {
    if (!/^[a-z]/.test(signal)) return text.includes(signal);
    const escaped = signal.replaceAll('.', '\\.');
    return new RegExp(`\\b${escaped}\\b`, 'u').test(text);
  });
}

function calculateConfidence(classification, positiveMatches, negativeMatches) {
  const strongestCount =
    classification === 'approved'
      ? positiveMatches.length
      : classification === 'rejected'
        ? negativeMatches.length
        : Math.min(positiveMatches.length, negativeMatches.length);

  if (classification === 'review') {
    return Math.min(75, 45 + strongestCount * 8);
  }

  return Math.min(95, 45 + strongestCount * 12);
}

function buildReasons(positiveMatches, negativeMatches) {
  const reasons = [];

  if (positiveMatches.length > 0) {
    reasons.push(`positive signals: ${positiveMatches.join(', ')}`);
  }

  if (negativeMatches.length > 0) {
    reasons.push(`negative signals: ${negativeMatches.join(', ')}`);
  }

  if (positiveMatches.length > 0 && negativeMatches.length > 0) {
    reasons.push('mixed crowdfunding signals require manual review');
  }

  if (reasons.length === 0) {
    reasons.push('no strong crowdfunding classification signals found');
  }

  return reasons;
}

export function resolveEffectiveClassification(project = {}) {
  if (project.ignore_forever === true) {
    return 'rejected';
  }

  if (project.manual_classification) {
    return project.manual_classification;
  }

  return project.auto_classification || 'review';
}

export function classifyProject(project = {}) {
  const title = (project.title ?? '').normalize('NFKC').toLowerCase();
  const description = (project.description ?? '').normalize('NFKC').toLowerCase();
  const text = `${title} ${description}`;
  const positiveMatches = findSignals(text, POSITIVE_SIGNALS);
  const descriptionFormat = description
    .replace(/\bvisual novel\b/g, '')
    .replace(/\b(?:digital|video|pc) card games?\b/g, '');
  const negativeMatches = findSignals(
    title.replace(/\bvisual novel\b/g, '')
      .replace(/\b(?:digital|video|pc) card games?\b/g, ''),
    NEGATIVE_SIGNALS,
  );
  const describesGame = GAME_FORMAT.test(text) || GAME_RELEASE.test(text) ||
    /\b(?:a|an|our) (?:[a-z0-9-]+ ){0,5}(?:rpg|platformer|video game)\b/u.test(description);
  const conflictingPurpose = NON_GAME_PURPOSE.test(text) ||
    PHYSICAL_FORMAT.test(descriptionFormat);

  let auto_classification = 'review';
  if (PHYSICAL_FORMAT.test(title) || (negativeMatches.length > 0 && !describesGame && positiveMatches.length === 0)) {
    auto_classification = 'rejected';
  } else if (describesGame && !conflictingPurpose) {
    auto_classification = 'approved';
  }
  const reasons = buildReasons(positiveMatches, negativeMatches);
  if (describesGame) reasons.push('video game format or release platform identified');
  if (auto_classification === 'review') reasons.push('video game eligibility requires manual confirmation');

  return {
    auto_classification,
    confidence: calculateConfidence(
      auto_classification,
      positiveMatches,
      negativeMatches,
    ),
    classification_reasons: reasons,
  };
}
