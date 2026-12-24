# Content SEO

- Keep record metadata in `src/lib/content-pages.ts` shared by React and static SEO output, so crawler and visitor descriptions agree.
- Prerender at most 2,000 content records (two files each); retain all public URLs in the sitemap to stay below publishing limits.
- The live sitemap Edge Function reads only with a session-free publishable key; keep both live and build-time sitemap declarations in robots.txt because Lovable hosting does not proxy server endpoints.
- Annual charts and tables share `src/lib/annual-data.mjs`; render the same table and FAQ components in React and build-time HTML so crawler and visitor answers agree.
- News content uses Tiptap HTML in the existing text column; share `article-content.mjs` sanitization across editing, public display and static SEO, while metadata uses plain text to prevent markup leakage.