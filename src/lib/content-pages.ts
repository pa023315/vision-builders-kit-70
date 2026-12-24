import type { NewsItem, CrowdfundingCase } from "./supabase";
import { getPageSeo, siteOrigin } from "./page-seo";
import { articleHtml, articleText } from './article-content.mjs';

export const validContentId = (id = "") => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export const safeSourceUrl = (value?: string) => {
  try {
    const url = new URL(value ?? "");
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
};

export function contentPage(kind: "news" | "cases", item: NewsItem | CrowdfundingCase) {
  const news = kind === "news" ? item as NewsItem : undefined;
  const project = kind === "cases" ? item as CrowdfundingCase : undefined;
  const heading = news ? news.title : project!.name;
  const rawBody = news ? news.content || news.excerpt : project!.description;
  const body = news ? articleText(rawBody) : rawBody;
  const bodyHtml = news ? articleHtml(rawBody) : undefined;
  const description = (news ? articleText(news.excerpt || rawBody) : body).slice(0, 160);
  const path = `/${kind}/${item.id}`;
  const canonical = siteOrigin + path;
  const image = safeSourceUrl(news ? news.featured_image : project!.image_url);
  const source = safeSourceUrl(news ? news.url : project!.project_url);
  const base = getPageSeo(`/${kind}`);
  const title = `${heading}｜GameCF`;
  const meta = base.meta.map(tag => {
    const key = ("property" in tag ? tag.property : tag.name) ?? "";
    return { ...tag, content: key === "og:type" ? (news ? "article" : "website")
      : ["og:title", "twitter:title"].includes(key) ? title
      : ["description", "og:description", "twitter:description"].includes(key) ? description
      : key === "og:url" ? canonical
      : image && ["og:image", "twitter:image"].includes(key) ? image
      : ["og:image:alt", "twitter:image:alt"].includes(key) ? heading : tag.content };
  }).filter(tag => !(image && "property" in tag && ["og:image:width", "og:image:height"].includes(tag.property ?? "")));
  const graph = base.structuredData!['@graph'].filter(node => ["Organization", "WebSite"].includes(node['@type'] as string));
  graph.push({
    "@type": news ? "NewsArticle" : "WebPage", "@id": canonical + "#content",
    url: canonical, name: heading, headline: heading, description, inLanguage: "zh-TW",
    ...(image ? { image } : {}),
    ...(news ? {
      datePublished: news.published_at, dateModified: news.updated_at,
      ...(news.author ? { author: { "@type": "Person", name: news.author } } : {}),
      articleBody: body,
    } : { dateModified: item.updated_at }),
    publisher: { "@id": siteOrigin + "/#organization" },
    isPartOf: { "@id": siteOrigin + "/#website" },
    breadcrumb: { "@id": canonical + "#breadcrumb" },
    ...(source ? { citation: source } : {}),
  });
  graph.push({ "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb", itemListElement: [
    { "@type": "ListItem", position: 1, name: "首頁", item: siteOrigin + "/" },
    { "@type": "ListItem", position: 2, name: kind === "news" ? "新聞與深度報導" : "經典案例", item: siteOrigin + `/${kind}` },
    { "@type": "ListItem", position: 3, name: heading, item: canonical },
  ] });
  return { title, heading, description, canonical, meta, structuredData: { "@context": "https://schema.org", "@graph": graph }, body, bodyHtml, image, source, news, project };
}