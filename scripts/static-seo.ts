import { loadEnv, type Plugin } from "vite";
import { getPageSeo, getDataMethodology, pagePaths, siteOrigin } from "../src/lib/page-seo";
import { contentPage } from "../src/lib/content-pages";
import { readPublicContent, readPublicTaiwanProjects } from "./content-data";
import { sitemapXml } from "../supabase/functions/sitemap/xml.mjs";
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AnnualDataTable from '../src/components/AnnualDataTable';
import SeoFaq from '../src/components/SeoFaq';
import { taiwanAnnualRows, type TaiwanAnnualRow } from '../src/lib/annual-data.mjs';

// Two output files per record; leave ample room below the hosting file limit.
const MAX_PRERENDER_PAGES = 2000;

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function withPageSeo(html: string, path: string, content?: ReturnType<typeof contentPage>, annualRows?: TaiwanAnnualRow[]) {
  const { title, meta, canonical, structuredData, heading, description } = content ?? getPageSeo(path);
  // Helmet owns these same head tags after the SPA mounts or navigates.
  const head = [
    `<title>${escapeHtml(title)}</title>`,
    ...meta.map((tag) => {
      const key = tag.name ? `name="${tag.name}"` : `property="${"property" in tag ? tag.property : ""}"`;
      return `<meta ${key} content="${escapeHtml(tag.content)}" data-rh="true" />`;
    }),
    canonical && `<link rel="canonical" href="${canonical}" data-rh="true" />`,
    structuredData && `<script type="application/ld+json" data-rh="true">${JSON.stringify(structuredData).replaceAll("<", "\\u003c")}</script>`,
  ].filter(Boolean).join("\n    ");

  const related = path === "/"
    ? '<p><a href="/crowdfunding-tracker">電子遊戲群眾募資追蹤</a></p>'
    : path === "/crowdfunding-tracker"
      ? '<p><a href="/global-data">國際電子遊戲募資數據</a></p>'
      : "";
  const methodology = getDataMethodology(path);
  const details = methodology ? `<section><h2>資料範圍與統計口徑</h2><p>${escapeHtml(methodology)}</p><p>引用來源：GameCF 數位遊戲群眾募資資訊站，${escapeHtml(siteOrigin + path)}；請另註明查閱日期。</p></section>` : "";
  const annualTable = path === '/global-data' || (path === '/taiwan-data' && annualRows)
    ? renderToStaticMarkup(React.createElement(AnnualDataTable, { rows: path === '/taiwan-data' ? annualRows : undefined })) : '';
  const faq = renderToStaticMarkup(React.createElement(SeoFaq, { path }));
  const contentBody = content ? `<article><div class="article-content"${content.news ? "" : ' style="white-space:pre-wrap"'}>${content.news ? content.bodyHtml : escapeHtml(content.body)}</div>${content.news ? `<p>作者：${escapeHtml(content.news.author)}；發布日期：${escapeHtml(content.news.published_at)}</p>` : ""}${content.project ? `<section><h2>募資數據</h2><dl><dt>最終金額</dt><dd>${escapeHtml(content.project.currency || "USD")} ${content.project.amount}</dd><dt>目標金額</dt><dd>${escapeHtml(content.project.currency || "USD")} ${content.project.target}</dd><dt>支持者</dt><dd>${content.project.backers}</dd><dt>達成率</dt><dd>${content.project.success_rate}%</dd></dl></section>` : ""}${content.source ? `<p><a href="${escapeHtml(content.source)}" rel="noopener noreferrer">${content.news ? "閱讀原始報導" : "前往募資專案"}</a></p>` : ""}<p><a href="/${content.news ? "news" : "cases"}">返回內容列表</a></p></article>` : "";
  const intro = heading && description
    ? `<main class="container py-8"><h1 class="mb-4 text-4xl font-bold">${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p>${details}${related}${contentBody}${annualTable}${faq}</main>`
    : "";
  return html.replace("<!--page-seo-->", () => head).replace("<!--page-intro-->", () => intro);
}

export function staticSeo(): Plugin {
  let env: Record<string, string>;
  return {
    name: "gamecf-static-seo",
    configResolved(config) { env = loadEnv(config.mode, config.root, "VITE_"); },
    async transformIndexHtml(html, context) {
      if (context.server) {
        const path = new URL(context.originalUrl ?? context.path, siteOrigin).pathname;
        const match = path.match(/^\/(news|cases)\/([0-9a-f-]{36})\/?$/i);
        if (match) {
          const data = await readPublicContent(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY);
          const kind = match[1] as "news" | "cases";
          const item = data[kind].find(item => item.id === match[2]);
          return withPageSeo(html, path, item ? contentPage(kind, item) : undefined);
        }
        const rows = path === '/taiwan-data' ? taiwanAnnualRows(await readPublicTaiwanProjects(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)) : undefined;
        return withPageSeo(html, path === "/index.html" ? "/" : path, undefined, rows);
      }
    },
    generateBundle: {
      order: "post",
      async handler(_options, bundle) {
        const data = await readPublicContent(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY);
        const annualRows = taiwanAnnualRows(await readPublicTaiwanProjects(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY));
        const index = bundle["index.html"];
        if (index?.type !== "asset" || typeof index.source !== "string") {
          this.error("Expected the built index.html to generate page metadata.");
        }
        const template = index.source;
        index.source = withPageSeo(template, "/");
        for (const path of pagePaths.filter((path) => path !== "/")) {
          const source = withPageSeo(template, path, undefined, annualRows);
          // Support static hosts that resolve clean URLs to either form.
          for (const suffix of [".html", "/index.html"]) {
            this.emitFile({ type: "asset", fileName: path.slice(1) + suffix, source });
          }
        }
        const records = [...data.news.map(item => contentPage("news", item)), ...data.cases.map(item => contentPage("cases", item))]
          .sort((a, b) => Date.parse(b.news?.updated_at ?? b.project!.updated_at) - Date.parse(a.news?.updated_at ?? a.project!.updated_at));
        if (records.length > MAX_PRERENDER_PAGES) this.warn(`Prerender limited to ${MAX_PRERENDER_PAGES} records; all public URLs remain in sitemap.`);
        for (const page of records.slice(0, MAX_PRERENDER_PAGES)) {
          const path = new URL(page.canonical).pathname;
          for (const suffix of [".html", "/index.html"]) this.emitFile({ type: "asset", fileName: path.slice(1) + suffix, source: withPageSeo(template, path, page) });
        }
        this.emitFile({ type: "asset", fileName: "content-manifest.json", source: JSON.stringify(records.map(page => ({ path: new URL(page.canonical).pathname, title: page.title }))) });
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: sitemapXml(data.news, data.cases),
        });
      },
    },
  };
}
