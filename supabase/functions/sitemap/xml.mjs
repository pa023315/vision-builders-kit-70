export const publicPagePaths = ['/', '/taiwan-data', '/global-data', '/crowdfunding-tracker', '/news', '/cases', '/resources', '/about', '/changelog'];
export const siteOrigin = 'https://gamecf.tw';
const xmlEscape = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export function sitemapXml(news, cases) {
  const entries = publicPagePaths.map(path => ({ path }));
  for (const [kind, rows] of [['news', news], ['cases', cases]]) {
    for (const row of rows) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.id)) continue;
      entries.push({ path: `/${kind}/${row.id}`, modified: row.updated_at });
    }
  }
  if (entries.length > 45000) throw new Error('Sitemap requires partitioning.');
  const seen = new Set();
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.filter(entry => {
    if (seen.has(entry.path)) return false;
    seen.add(entry.path); return true;
  }).map(entry => {
    const modified = entry.modified && Number.isFinite(Date.parse(entry.modified)) ? new Date(entry.modified).toISOString() : undefined;
    return `  <url><loc>${xmlEscape(siteOrigin + entry.path)}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ''}</url>`;
  }).join('\n') + '\n</urlset>\n';
}