import type { Plugin } from "vite";
import { getPageSeo, getDataMethodology, pagePaths, publicPaths, siteOrigin } from "../src/lib/page-seo";

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function withPageSeo(html: string, path: string) {
  const { title, meta, canonical, structuredData, heading, description } = getPageSeo(path);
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
  const intro = heading && description
    ? `<main class="container py-8"><h1 class="mb-4 text-4xl font-bold">${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p>${details}${related}</main>`
    : "";
  return html.replace("<!--page-seo-->", () => head).replace("<!--page-intro-->", () => intro);
}

export function staticSeo(): Plugin {
  return {
    name: "gamecf-static-seo",
    transformIndexHtml(html, context) {
      if (context.server) {
        const path = new URL(context.originalUrl ?? context.path, siteOrigin).pathname;
        return withPageSeo(html, path === "/index.html" ? "/" : path);
      }
    },
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const index = bundle["index.html"];
        if (index?.type !== "asset" || typeof index.source !== "string") {
          this.error("Expected the built index.html to generate page metadata.");
        }
        const template = index.source;
        index.source = withPageSeo(template, "/");
        for (const path of pagePaths.filter((path) => path !== "/")) {
          const source = withPageSeo(template, path);
          // Support static hosts that resolve clean URLs to either form.
          for (const suffix of [".html", "/index.html"]) {
            this.emitFile({ type: "asset", fileName: path.slice(1) + suffix, source });
          }
        }
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...publicPaths.map((path) => `  <url><loc>${siteOrigin + path}</loc></url>`),
            "</urlset>",
            "",
          ].join("\n"),
        });
      },
    },
  };
}
