import { parseExpressionAt } from 'acorn';
import { CAMPFIRE_CLOSED_LABEL, identifyProject } from '../../src/lib/crowdfunding-campaign.mjs';

const KICKTRAQ_BASE_URL =
  'https://www.kicktraq.com/categories/games/video%20games/';
const CAMPFIRE_BASE_URL =
  'https://camp-fire.jp/projects/search?category=game&project_status=open&page=';

const FETCH_HEADERS = {
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'User-Agent':
    'Mozilla/5.0 (compatible; VisionBuildersCrowdfundingTracker/1.0)',
};

function assertNoCloudflareChallenge(html, url) {
  if (
    html.includes('Just a moment...') &&
    html.includes('challenges.cloudflare.com')
  ) {
    throw new Error(`Cloudflare challenge detected for ${url}`);
  }
}

async function fetchHtml(url) {
  let response;
  try {
    response = await fetch(url, { headers: FETCH_HEADERS, signal: AbortSignal.timeout(20000) });
  } catch (error) {
    const cause = error?.cause;
    const detail = cause?.code ?? cause?.message ?? error.message;
    throw new Error(`Fetch failed for ${url}: ${detail}`);
  }

  const html = await response.text();

  assertNoCloudflareChallenge(html, url);

  if (!response.ok) {
    throw new Error(`Fetch failed for ${url}: ${response.status}`);
  }

  return html;
}

function buildKicktraqUrl(page) {
  const url = new URL(KICKTRAQ_BASE_URL);
  if (page > 1) {
    url.searchParams.set('page', String(page));
  }
  return url.toString();
}

function cleanText(text = '') {
  return decodeHtml(text)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.:%)])/g, '$1')
    .trim();
}

function decodeHtml(text = '') {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&pound;/g, '\u00a3')
    .replace(/&euro;/g, '\u20ac')
    .replace(/&yen;/g, '\u00a5')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCharCode(Number.parseInt(code, 16)),
    );
}

function stripTags(html = '') {
  return cleanText(html.replace(/<[^>]*>/g, ' '));
}

function extractAttribute(html, attribute) {
  const match = html.match(new RegExp(`${attribute}=["']([^"']+)["']`, 'i'));
  return match ? decodeHtml(match[1]) : undefined;
}

function parseSrcset(srcset = '') {
  return srcset
    .split(',')
    .map((entry) => {
      const [rawUrl, rawSize] = entry.trim().split(/\s+/);
      const widthMatch = rawSize?.match(/^(\d+)w$/);
      const densityMatch = rawSize?.match(/^([\d.]+)x$/);

      return {
        url: rawUrl,
        score: widthMatch
          ? Number.parseInt(widthMatch[1], 10)
          : densityMatch
            ? Number.parseFloat(densityMatch[1]) * 1000
            : 0,
      };
    })
    .filter((entry) => entry.url)
    .sort((a, b) => b.score - a.score);
}

function extractImageUrl(html, baseUrl) {
  const imageMatch = html.match(/<img\b[^>]*>/i);
  if (!imageMatch) {
    return undefined;
  }

  const imageTag = imageMatch[0];
  const srcset = extractAttribute(imageTag, 'srcset');
  const srcsetUrl = parseSrcset(srcset)[0]?.url;
  const url =
    srcsetUrl ??
    extractAttribute(imageTag, 'data-src') ??
    extractAttribute(imageTag, 'data-original') ??
    extractAttribute(imageTag, 'data-lazy-src') ??
    extractAttribute(imageTag, 'data-srcset') ??
    extractAttribute(imageTag, 'src');

  return toAbsoluteUrl(url, baseUrl);
}

function toAbsoluteUrl(url, baseUrl) {
  if (!url) {
    return undefined;
  }
  return new URL(url, baseUrl).toString();
}

function parseMoneyAmount(value = '') {
  const numeric = value.replace(/[^\d.]/g, '');
  return numeric ? Math.round(Number.parseFloat(numeric)) : 0;
}

function parseFundingLine(detailsText) {
  const match = detailsText.match(
    /Funding:\s*([^\d\s-]*\s?[\d,.]+)\s+of\s+([^\d\s-]*\s?[\d,.]+)\s+\(\s*([\d,.]+)% funded\)/i,
  );

  if (!match) {
    return {
      currency: undefined,
      pledged_amount: 0,
      goal_amount: 0,
      percent_funded: 0,
    };
  }

  const [, pledged, goal, percent] = match;
  const currency = pledged.replace(/[\d,.\s]/g, '') || undefined;

  return {
    currency,
    pledged_amount: parseMoneyAmount(pledged),
    goal_amount: parseMoneyAmount(goal),
    percent_funded: Number.parseFloat(percent.replace(/,/g, '')) || 0,
  };
}

function parseProjectBlocks(html) {
  const starts = [...html.matchAll(/<div class="project(?:\s[^"]*)?">/g)].map(
    (match) => match.index,
  );

  return starts.map((start, index) => {
    const nextStart = starts[index + 1] ?? html.length;
    return html.slice(start, nextStart);
  });
}

export function parseKicktraqCandidates(html, pageUrl = KICKTRAQ_BASE_URL) {
  assertNoCloudflareChallenge(html, pageUrl);

  return parseProjectBlocks(html)
    .map((block) => {
      const titleMatch = block.match(
        /<h2>\s*<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)<\/a>\s*<\/h2>/is,
      );
      if (!titleMatch) {
        return undefined;
      }

      const sourceUrl = toAbsoluteUrl(titleMatch[1], pageUrl);
      const title = stripTags(titleMatch[2]);
      const imageMatch = block.match(
        /<div class="project-image">[\s\S]*?<img\b[^>]*>/i,
      );
      const imageUrl = imageMatch
        ? extractImageUrl(imageMatch[0], pageUrl)
        : undefined;

      const afterHeading = block.slice(
        block.indexOf(titleMatch[0]) + titleMatch[0].length,
      );
      const descriptionMatch = afterHeading.match(/<div>([\s\S]*?)<\/div>/i);
      const description = descriptionMatch ? stripTags(descriptionMatch[1]) : '';

      const detailsMatch = block.match(
        /<div class="project-details">([\s\S]*?)<\/div>/i,
      );
      const detailsText = detailsMatch ? stripTags(detailsMatch[1]) : '';
      const funding = parseFundingLine(detailsText);
      const backersMatch = detailsText.match(/Backers:\s*([\d,]+)/i);
      const campaignDatesMatch = detailsText.match(
        /Campaign Dates:\s*(.*?)(?: Time left:|$)/i,
      );
      const timeLeftMatch = detailsText.match(/Time left:\s*(.*?)$/i);
      const detailTextForClassifier = detailsText
        .replace(/Campaign Dates:\s*.*?(?= Time left:|$)/i, '')
        .replace(/Time left:\s*.*$/i, '')
        .trim();

      return {
        platform: 'kickstarter',
        source_url: sourceUrl,
        title,
        description,
        image_url: imageUrl,
        currency: funding.currency,
        pledged_amount: funding.pledged_amount,
        goal_amount: funding.goal_amount,
        percent_funded: funding.percent_funded,
        backer_count: backersMatch
          ? Number.parseInt(backersMatch[1].replace(/,/g, ''), 10)
          : 0,
        project_status: timeLeftMatch ? 'active' : 'unknown',
        raw_text: cleanText([title, description, detailTextForClassifier].join(' ')),
        raw_payload: {
          source: 'kicktraq',
          campaign_dates: campaignDatesMatch
            ? cleanText(campaignDatesMatch[1])
            : undefined,
          time_left: timeLeftMatch ? cleanText(timeLeftMatch[1]) : undefined,
          kicktraq_url: sourceUrl,
        },
      };
    })
    .filter(Boolean);
}

export function parseKicktraqFeed(xml) {
  const candidates = [];
  for (const [, item] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const title = item.match(/<title>([\s\S]*?)<\/title>/i)?.[1]
      .replace(/^<!\[CDATA\[|\]\]>$/g, '');
    const link = item.match(/<link>\s*(https?:\/\/(?:www\.)?kicktraq\.com\/projects\/[^<\s]+)\s*<\/link>/i)?.[1];
    if (!title || !link) continue;
    const sourceUrl = new URL(decodeHtml(link));
    sourceUrl.protocol = 'https:';
    const body = item.match(/<description>([\s\S]*?)<\/description>/i)?.[1]
      .replace(/^<!\[CDATA\[|\]\]>$/g, '') ?? '';
    const description = stripTags(body);
    const funding = description.match(
      /\[currently\s+([^\d\]]*\s*[\d,.]+)\s*\(([\d,.]+)%\)\s+of\s+([^\d\]]*\s*[\d,.]+)\s+goal\]/i,
    );
    candidates.push({
      platform: 'kickstarter',
      source_url: sourceUrl.href,
      title: cleanText(title),
      description: funding ? description.replace(funding[0], '').trim() : description,
      image_url: extractImageUrl(body, sourceUrl.href),
      ...(funding ? parseFundingLine(`Funding: ${funding[1]} of ${funding[3]} (${funding[2]}% funded)`) : {}),
      project_status: funding ? 'active' : 'unknown',
      raw_payload: { source: 'kicktraq', format: 'rss' },
    });
  }
  return candidates;
}

export async function fetchKickstarterCandidates({ pages = 3 } = {}) {
  const allCandidates = [];

  for (let page = 1; page <= pages; page += 1) {
    const pageUrl = buildKicktraqUrl(page);
    let pageCandidates;
    try {
      pageCandidates = parseKicktraqCandidates(await fetchHtml(pageUrl), pageUrl);
    } catch (error) {
      console.warn(error.message);
      break;
    }
    if (pageCandidates.length === 0) break;
    allCandidates.push(...pageCandidates);
  }

  if (allCandidates.length === 0) {
    const feedUrl = new URL('latest.rss', KICKTRAQ_BASE_URL);
    console.log('Using the Kicktraq video games RSS feed');
    return parseKicktraqFeed(await fetchHtml(feedUrl));
  }
  return allCandidates;
}

export function parseCampfireCandidates(html, pageUrl) {
  assertNoCloudflareChallenge(html, pageUrl);

  const sourceCards = readCampfireCards(html);
  const seen = new Set();
  const candidates = [];
  const linkPattern = /(<a\b[^>]+href=["']([^"']*\/projects\/\d+[^"']*)["'][^>]*>)([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(linkPattern)) {
    const sourceUrl = toAbsoluteUrl(decodeHtml(match[2]), pageUrl);
    const { id } = identifyProject('campfire', sourceUrl);
    const text = stripTags(match[3]);

    if (!text || seen.has(id)) {
      continue;
    }

    seen.add(id);
    const imageUrl = extractImageUrl(match[3], pageUrl);
    const stats = parseCampfireListStats(text);
    const card = sourceCards.get(id);
    const title = card?.name || extractAttribute(match[1], 'data-gtm-data-name') || stats.title;
    const end = Date.parse(card?.ended_at);

    candidates.push({
      platform: 'campfire',
      source_url: sourceUrl,
      title,
      description: '',
      image_url: imageUrl,
      currency: 'JPY',
      pledged_amount: stats.pledged_amount,
      goal_amount: stats.goal_amount,
      percent_funded: stats.percent_funded,
      backer_count: stats.backer_count,
      end_at: Number.isFinite(end) ? new Date(end).toISOString() : undefined,
      project_status: campfireStatus(card?.status, text),
      raw_text: title,
      raw_payload: {
        source: 'campfire',
        page_url: pageUrl,
        list_text: text,
      },
    });
  }

  return candidates;
}

function readCampfireCards(html) {
  const cards = new Map();
  const marker = /\bprojectCards\s*:\s*(?=\[)/.exec(html);
  if (!marker) return cards;
  try {
    const expression = parseExpressionAt(html, marker.index + marker[0].length, { ecmaVersion: 'latest' });
    const array = expression.type === 'SequenceExpression' ? expression.expressions[0] : expression;
    for (const item of array.elements ?? []) {
      if (item?.type !== 'ObjectExpression') continue;
      const fields = Object.fromEntries(item.properties
        .filter((field) => field.type === 'Property' && field.value.type === 'Literal')
        .map((field) => [field.key.name ?? field.key.value, field.value.value]));
      if (fields.id != null) cards.set(String(fields.id), fields);
    }
  } catch (error) {
    console.warn(`Unable to read CAMPFIRE card metadata: ${error.message}`);
  }
  return cards;
}

function campfireStatus(status, text) {
  if (CAMPFIRE_CLOSED_LABEL.test(text)) return 'ended';
  if (status === 'opened') return 'active';
  if (/^(closed|finished|funded|failed|cancelled|canceled)$/.test(status ?? '')) return 'ended';
  if (/COMING SOON|公開前|開始前/i.test(text)) return 'upcoming';
  if (/残り\s*[\d,]+\s*(日|時間|分)/.test(text)) return 'active';
  return 'unknown';
}

function parseCampfireListStats(text) {
  const percentMatch = text.match(/([\d,]+)%/);
  const pledgedMatch = text.match(/現在\s*([\d,]+)\s*円/);
  const backersMatch = text.match(/支援者\s*([\d,]+)\s*人/);
  const percent_funded = percentMatch
    ? Number.parseInt(percentMatch[1].replace(/,/g, ''), 10)
    : 0;
  const pledged_amount = pledgedMatch
    ? Number.parseInt(pledgedMatch[1].replace(/,/g, ''), 10)
    : 0;
  const backer_count = backersMatch
    ? Number.parseInt(backersMatch[1].replace(/,/g, ''), 10)
    : 0;
  const goal_amount =
    pledged_amount > 0 && percent_funded > 0
      ? Math.round((pledged_amount / percent_funded) * 100)
      : 0;
  const title = cleanText(text.replace(/\s+[\d,]+%[\s\S]*$/, ''));

  return {
    title,
    pledged_amount,
    goal_amount,
    percent_funded,
    backer_count,
  };
}

export async function fetchCampfireCandidates({ pages = 3 } = {}) {
  const allCandidates = [];

  for (let page = 1; page <= pages; page += 1) {
    const pageUrl = `${CAMPFIRE_BASE_URL}${page}`;
    const html = await fetchHtml(pageUrl);
    allCandidates.push(...parseCampfireCandidates(html, pageUrl));
  }

  return allCandidates;
}
