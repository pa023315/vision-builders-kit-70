import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { preview } from 'vite';

const dist = new URL('../dist/', import.meta.url);
const read = (file) => readFileSync(new URL(file, dist), 'utf8');
const origin = 'https://gamecf.tw';
const publicPaths = ['/', '/taiwan-data', '/global-data', '/crowdfunding-tracker',
  '/news', '/cases', '/resources', '/about', '/changelog'];
const pageFile = (path) => path === '/' ? 'index.html' : path.slice(1) + '/index.html';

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

test('sitemap lists only the canonical public pages', () => {
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/gamecf\.tw\/sitemap\.xml$/m);
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(urls.sort(), publicPaths.map((path) => origin + path).sort());
});

test('admin pages are noindex and share aliases canonicalize to their public page', () => {
  for (const path of ['/admin', '/admin/login']) {
    const html = read(pageFile(path));
    assert.match(html, /name="robots" content="noindex"/);
    assert.doesNotMatch(html, /rel="canonical"/);
  }
  assert.match(read('share/news.html'), /rel="canonical" href="https:\/\/gamecf\.tw\/news"/);
});
