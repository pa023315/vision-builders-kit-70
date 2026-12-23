# Content SEO

- Keep record metadata in `src/lib/content-pages.ts` shared by React and static SEO output, so crawler and visitor descriptions agree.
- Prerender at most 2,000 content records (two files each); retain all public URLs in the sitemap to stay below publishing limits.
- The live sitemap Edge Function reads only with a session-free publishable key; keep both live and build-time sitemap declarations in robots.txt because Lovable hosting does not proxy server endpoints.