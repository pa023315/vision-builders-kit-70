import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { preview } from 'vite';
import { sitemapXml, publicPagePaths } from '../supabase/functions/sitemap/xml.mjs';
import { launchYear, taiwanAnnualRows } from '../src/lib/annual-data.mjs';
import { articleHtml, articleText, articleHasContent } from '../src/lib/article-content.mjs';

test('legacy news text retains paragraphs and literal characters', () => {
  assert.equal(articleHtml('第一段 & 資料\n下一行\n\n第二段 < 3'), '<p>第一段 &amp; 資料<br />下一行</p><p>第二段 &lt; 3</p>');
  assert.equal(articleText('第一段 & 資料\n下一行\n\n第二段 < 3'), '第一段 & 資料\n下一行\n第二段 < 3');
});

test('article formats survive while scripts and unsafe links are removed', () => {
  const html = articleHtml('<h2>標題</h2><p><strong>粗體</strong><em>斜體</em><u>底線</u></p><ul><li>項目</li></ul><blockquote>引用</blockquote><a href="https://gamecf.tw">來源</a><a href="javascript:alert(1)">危險</a><img src="https://gamecf.tw/image.png" onerror="alert(1)"><script>alert(1)</script><iframe src="https://example.com"></iframe>');
  assert.match(html, /<h2>標題<\/h2>/);
  assert.match(html, /<strong>粗體<\/strong><em>斜體<\/em><u>底線<\/u>/);
  assert.match(html, /<ul><li>項目<\/li><\/ul>/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /javascript:|onerror|<script|<iframe|alert\(1\)/);
  assert.equal(articleText('<h2>標題</h2><p>募資 &amp; 集資</p>'), '標題\n募資 & 集資');
});

test('empty article formatting cannot be published as content', () => {
  assert.equal(articleHasContent('<p><br></p>'), false);
  assert.equal(articleHasContent('<p> </p>'), false);
  assert.equal(articleHasContent('<script>alert(1)</script>'), false);
  assert.equal(articleHasContent('<p>新聞</p>'), true);
  assert.equal(articleHasContent('<img src="https://gamecf.tw/image.png">'), true);
  assert.equal(articleHasContent('<img src="javascript:alert(1)">'), false);
});

test('launch years support spreadsheet serials, whitespace and cross-year start dates', () => {
  assert.equal(launchYear(' 2025/10/09 12:00 – 2025/11/13 00:00'), 2025);
  assert.equal(launchYear('2024/10/28 21:00 ~ 2025/01/20'), 2024);
  assert.equal(launchYear('43643.99930555555'), 2019);
  assert.equal(launchYear('41973.99930555555'), 2014);
  assert.equal(launchYear('2025-01-22'), 2025);
  assert.equal(launchYear('2025年01月22日'), 2025);
  assert.equal(launchYear(''), null);
  assert.equal(launchYear('not-a-date'), null);
});

test('annual counts include failed projects but amounts and backers only include completed projects', () => {
  const rows = taiwanAnnualRows([
    { launch_date: '2025/01/22', status: 'completed', amount: 100, backers: 4 },
    { launch_date: ' 2025/10/09', status: 'failed', amount: 80, backers: 3 },
    { launch_date: '2025/01/01', status: 'active', amount: 50, backers: 2 },
    { launch_date: '2026/01/01', status: 'completed', amount: 90, backers: 6 },
  ]);
  assert.equal(rows.length, 13);
  assert.deepEqual(rows.at(-1), { year: 2025, count: 2, completed: 1, failed: 1, amount: 100, backers: 4 });
});

test('annual tables and shared answers are readable in initial HTML', () => {
  for (const path of ['/taiwan-data', '/global-data']) {
    const html = read(pageFile(path));
    assert.match(html, /<table\b/);
    assert.match(html, /scope="col"/);
    assert.match(html, /scope="row"/);
    assert.match(html, /募資常見問答/);
  }
  assert.match(read(pageFile('/taiwan-data')), /成功專案金額（NT\$）/);
  assert.match(read(pageFile('/global-data')), /贊助金額（百萬美元）/);
  assert.match(read(pageFile('/global-data')), /CAMPFIRE 尚無年度序列/);
  assert.match(read(pageFile('/resources')), /群眾募資與群眾集資有什麼不同/);
});

const dist = new URL('../dist/', import.meta.url);
const read = (file) => readFileSync(new URL(file, dist), 'utf8');
const origin = 'https://gamecf.tw';
const publicPaths = ['/', '/taiwan-data', '/global-data', '/crowdfunding-tracker',
  '/news', '/cases', '/resources', '/about', '/changelog'];
const pageFile = (path) => path === '/' ? 'index.html' : path.slice(1) + '/index.html';
const contentManifest = JSON.parse(read('content-manifest.json'));

test('public pages have unique metadata in the initial HTML', () => {
  const titles = new Set();
  for (const path of publicPaths) {
    assert.ok(existsSync(new URL(pageFile(path), dist)), `${path} is missing built HTML`);
    const html = read(pageFile(path));
    assert.match(html, /<html lang="zh-TW">/);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), `${path} needs a unique title`);
    titles.add(title);
    assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((match) => match[1]), [origin + path]);
    assert.equal(html.match(/property="og:url" content="([^"]+)"/)?.[1], origin + path);
    assert.equal([...html.matchAll(/name="description"/g)].length, 1);
    assert.doesNotMatch(html, /noindex|gamecf\.lovableproject\.com|location\.replace/);
    assert.match(html, /type="module"[^>]+src="\/assets\//);
  }
});

test('tracker HTML describes the correct platforms and links to related pages', () => {
  const html = read(pageFile('/crowdfunding-tracker'));
  assert.match(html, /<title>[^<]*電子遊戲募資追蹤/);
  assert.match(html, /<h1\b[^>]*>電子遊戲群眾募資追蹤<\/h1>/);
  assert.match(html, /name="description" content="[^"]*Kickstarter[^"]*CAMPFIRE/);
  assert.match(html, /<a href="\/global-data">/);
});

const schemaGraph = (path) => {
  const html = read(pageFile(path));
  const scripts = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, `${path} needs one structured data graph`);
  const schema = JSON.parse(scripts[0][1]);
  assert.equal(schema['@context'], 'https://schema.org');
  return schema['@graph'];
};

test('public pages share brand identity and accurate page types', () => {
  for (const path of publicPaths) {
    const graph = schemaGraph(path);
    const organization = graph.find((node) => node['@type'] === 'Organization');
    assert.equal(organization['@id'], origin + '/#organization');
    assert.equal(organization.email, 'service@pa023315.com');
    assert.equal(graph.find((node) => node['@type'] === 'WebSite').url, origin + '/');
    if (path !== '/') {
      const breadcrumb = graph.find((node) => node['@type'] === 'BreadcrumbList');
      assert.deepEqual(breadcrumb.itemListElement.map((node) => node.item), [origin + '/', origin + path]);
    }
    // Listing pages must not impersonate individual articles or invented FAQs.
    assert.ok(!graph.some((node) => ['NewsArticle', 'FAQPage', 'HowTo'].includes(node['@type'])));
  }
  assert.ok(schemaGraph('/news').some((node) => node['@type'] === 'CollectionPage'));
  assert.ok(schemaGraph('/about').some((node) => node['@type'] === 'AboutPage'));
});

test('data pages include dataset descriptions and readable methodology without JavaScript', () => {
  for (const path of ['/taiwan-data', '/global-data']) {
    const graph = schemaGraph(path);
    const dataset = graph.find((node) => node['@type'] === 'Dataset');
    assert.equal(dataset.url, origin + path);
    assert.ok(dataset.variableMeasured.length > 0);
    assert.equal(dataset.license, undefined, 'Do not invent reuse rights');
    assert.match(read(pageFile(path)), /<h2>資料範圍與統計口徑<\/h2>/);
    const webpage = graph.find((node) => node['@id'] === origin + path + '#webpage');
    assert.equal(webpage.mainEntity['@id'], dataset['@id']);
  }
  assert.match(read(pageFile('/taiwan-data')), /年度專案數包含成功與失敗專案/);
  assert.match(read(pageFile('/taiwan-data')), /贊助人數僅計入成功專案/);
  assert.match(read(pageFile('/global-data')), /未進行匯率換算/);
});

test('AI reading guide links to public canonical pages and does not grant training rights', () => {
  const guide = read('llms.txt');
  assert.match(guide, /^# GameCF /);
  const links = [...guide.matchAll(/\]\((https:\/\/gamecf\.tw[^)]*)\)/g)].map((match) => match[1]);
  for (const path of publicPaths) assert.ok(links.includes(origin + path), `${path} missing in guide`);
  assert.doesNotMatch(guide, /\/admin|優先引用|保證/);
  assert.equal(read('robots.txt').match(/User-agent:/g).length, 1);
  assert.match(read('robots.txt'), /User-agent: \*\nAllow: \//);
});

test('clean URLs serve route metadata and the sitemap directly over HTTP', async () => {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
  try {
    const url = server.resolvedUrls.local[0];
    for (const path of [...publicPaths, '/admin', '/admin/login']) {
      const response = await fetch(new URL(path, url), { headers: { Accept: 'text/html' } });
      assert.equal(response.status, 200, path);
      assert.equal(await response.text(), read(pageFile(path)), path);
    }
    const trackerWithSlash = await fetch(new URL('/crowdfunding-tracker/', url), { headers: { Accept: 'text/html' } });
    assert.equal(await trackerWithSlash.text(), read(pageFile('/crowdfunding-tracker')));
    const sitemap = await fetch(new URL('/sitemap.xml', url));
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.headers.get('content-type'), /xml/);
    assert.equal(await sitemap.text(), read('sitemap.xml'));
  } finally {
    await new Promise((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
  }
});

test('sitemap lists canonical public pages and all public content records', () => {
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/gamecf\.tw\/sitemap\.xml$/m);
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(urls.sort(), [...publicPaths, ...contentManifest.map(page => page.path)].map((path) => origin + path).sort());
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/mkllbwsxvkcacyztgsgv.supabase.co\/functions\/v1\/sitemap$/m);
});

test('independent content has readable initial HTML and record-specific metadata', () => {
  assert.ok(contentManifest.some(page => page.path.startsWith('/news/')));
  assert.ok(contentManifest.some(page => page.path.startsWith('/cases/')));
  for (const page of contentManifest.slice(0, 2000)) {
    const html = read(pageFile(page.path));
    assert.equal(html.match(/<title>([^<]+)<\/title>/)?.[1], page.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'));
    assert.equal([...html.matchAll(/rel="canonical"/g)].length, 1);
    assert.match(html, new RegExp(`href="${origin + page.path}"`));
    assert.match(html, /<article>/);
    assert.doesNotMatch(html, /noindex|location\.replace/);
    const graph = schemaGraph(page.path);
    const record = graph.find(node => node['@id'] === origin + page.path + '#content');
    assert.equal(record['@type'], page.path.startsWith('/news/') ? 'NewsArticle' : 'WebPage');
    assert.equal(record.url, origin + page.path);
    assert.equal(graph.find(node => node['@type'] === 'BreadcrumbList').itemListElement.length, 3);
    if (page.path.startsWith('/cases/')) assert.match(html, /<h2>募資數據<\/h2>/);
  }
});

test('dynamic sitemap uses content timestamps and excludes invalid or duplicate URLs', () => {
  assert.deepEqual(publicPagePaths, publicPaths);
  const id = '12345678-1234-1234-1234-123456789abc';
  const xml = sitemapXml([{ id, updated_at: '2025-09-01T00:00:00Z' }, { id }, { id: '../admin' }], [{ id, updated_at: 'not-a-date' }]);
  assert.equal([...xml.matchAll(new RegExp(`<loc>${origin}/news/${id}</loc>`, 'g'))].length, 1);
  assert.match(xml, /<lastmod>2025-09-01T00:00:00.000Z<\/lastmod>/);
  assert.equal([...xml.matchAll(/<lastmod>/g)].length, 1);
  assert.doesNotMatch(xml, /admin|not-a-date/);
  // Every query result is represented, not just the first Supabase page.
  const rows = Array.from({ length: 1001 }, (_, index) => ({ id: `12345678-1234-1234-1234-${String(index).padStart(12, '0')}` }));
  assert.equal([...sitemapXml(rows, []).matchAll(/<loc>/g)].length, publicPaths.length + 1001);
});

test('admin pages are noindex and share aliases canonicalize to their public page', () => {
  for (const path of ['/admin', '/admin/login']) {
    const html = read(pageFile(path));
    assert.match(html, /name="robots" content="noindex"/);
    assert.doesNotMatch(html, /rel="canonical"/);
  }
  assert.match(read('share/news.html'), /rel="canonical" href="https:\/\/gamecf\.tw\/news"/);
});

test('legacy share titles and descriptions match public pages', () => {
  for (const name of ['home', 'about', 'cases', 'global-data', 'news', 'resources', 'taiwan-data']) {
    const path = name === 'home' ? '/' : '/' + name;
    const main = read(pageFile(path));
    const share = read('share/' + name + '.html');
    assert.equal(share.match(/<title>([^<]*)<\/title>/)[1], main.match(/<title>([^<]*)<\/title>/)[1]);
    assert.equal(share.match(/name="description" content="([^"]*)"/)[1], main.match(/name="description" content="([^"]*)"/)[1]);
  }
});
