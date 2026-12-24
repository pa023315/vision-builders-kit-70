export const siteOrigin = "https://gamecf.tw";
const siteName = "GameCF 數位遊戲群眾募資資訊站";
const shareImage = siteOrigin + "/lovable-uploads/0b5d0079-3daa-413d-a1d9-80c077436eb5.png";

export const trackerHeading = "電子遊戲群眾募資追蹤";
export const trackerDescription = "每日整理 Kickstarter 與 CAMPFIRE 募資中的電子遊戲專案。查看募資進度、支持人數與專案來源。";

export const taiwanDataMethodology = "年度趨勢涵蓋 2013–2025 年，以專案啟動日期歸年。年度專案數包含成功與失敗專案；年度贊助金額、贊助人數僅計入成功專案，金額以新台幣表示。專案總數與成功率以本站收錄的成功及失敗專案為基礎；成功率為成功專案數除以收錄專案總數。贊助人數為各專案人次加總，並非去重後的個人數。";
export const globalDataMethodology = "本頁分別呈現 Kickstarter 與 CAMPFIRE 的電子遊戲群眾募資資料。平台彙總與本站收錄的代表專案屬不同統計範圍，不應視為相同母體；年度趨勢圖呈現 2012–2024 年資料。Kickstarter 金額以美元、CAMPFIRE 金額以日圓表示，未進行匯率換算，不宜直接加總。引用時請註明平台、資料範圍、年度與查閱日期。";

export function getDataMethodology(path: string) {
  return path === "/taiwan-data" ? taiwanDataMethodology
    : path === "/global-data" ? globalDataMethodology : undefined;
}

const publicPages = new Map<string, [heading: string, description: string, title?: string]>([
  ["/", [siteName, "探索台灣與全球數位遊戲的群眾募資數據、成功案例與實務指南，並追蹤 Kickstarter 和 CAMPFIRE 的遊戲募資專案。", siteName]],
  ["/taiwan-data", ["台灣電子遊戲群眾募資數據", "查閱台灣電子遊戲群眾募資（群眾集資）的年度專案數、成功專案金額與贊助人次，了解統計口徑與常見問答。"]],
  ["/global-data", ["國際電子遊戲群眾募資數據", "比較 Kickstarter 與 CAMPFIRE 的電子遊戲群眾募資數據，探索國際市場與代表專案。"]],
  ["/crowdfunding-tracker", [trackerHeading, trackerDescription, "電子遊戲募資追蹤：Kickstarter 與 CAMPFIRE｜GameCF"]],
  ["/news", ["遊戲募資新聞與深度報導", "掌握電子遊戲群眾募資的最新消息、深度分析與產業觀察。"]],
  ["/cases", ["遊戲群眾募資案例", "查看數位遊戲群眾募資案例，了解募資目標、實際募得金額與支持人數。"]],
  ["/resources", ["遊戲群眾募資資源與工具", "尋找遊戲群眾募資（群眾集資）平台、專案企劃指南、預算規劃與準備工具，閱讀新手常見問答。"]],
  ["/about", ["關於 GameCF", "了解 GameCF 數位遊戲群眾募資資訊站的創立初衷與團隊。"]],
  ["/changelog", ["GameCF 更新紀錄", "查看 GameCF 的網站功能、資料與內容更新紀錄。"]],
]);

const privatePages = new Map([
  ["/admin", "管理後台｜GameCF"],
  ["/admin/login", "後台登入｜GameCF"],
]);

export const publicPaths = [...publicPages.keys()];
export const pagePaths = [...publicPaths, ...privatePages.keys()];

export function getPageAlias(pathname: string) {
  const path = pathname.toLowerCase();
  if (!path.endsWith(".html")) return null;
  const clean = path.replace(/(?:\/index)?\.html$/, "") || "/";
  return publicPages.has(clean) || privatePages.has(clean) ? clean : null;
}

export function getPageSeo(pathname: string) {
  const path = getPageAlias(pathname) ?? (pathname.replace(/\/+$/, "").toLowerCase() || "/");
  const page = publicPages.get(path);
  if (!page) {
    return {
      title: privatePages.get(path) ?? "找不到頁面｜GameCF",
      meta: [{ name: "robots", content: "noindex" }],
    };
  }

  const [heading, description, title = heading + "｜GameCF"] = page;
  const canonical = siteOrigin + path;
  const organizationId = siteOrigin + "/#organization";
  const websiteId = siteOrigin + "/#website";
  const webpageId = canonical + "#webpage";
  const isDataset = path === "/taiwan-data" || path === "/global-data";
  const pageType = path === "/about" ? "AboutPage"
    : ["/news", "/cases", "/resources", "/crowdfunding-tracker", "/changelog"].includes(path)
      ? "CollectionPage" : "WebPage";
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Organization", "@id": organizationId,
      name: siteName, alternateName: "GameCF", url: siteOrigin + "/",
      logo: siteOrigin + "/lovable-uploads/a565a0fc-11ce-4c46-bc85-316fab5f3ddf.png",
      email: "service@pa023315.com",
    },
    {
      "@type": "WebSite", "@id": websiteId,
      name: siteName, alternateName: "GameCF", url: siteOrigin + "/",
      inLanguage: "zh-TW", publisher: { "@id": organizationId },
    },
    {
      "@type": pageType, "@id": webpageId, url: canonical,
      name: title, description, inLanguage: "zh-TW",
      isPartOf: { "@id": websiteId }, publisher: { "@id": organizationId },
      ...(path !== "/" ? { breadcrumb: { "@id": canonical + "#breadcrumb" } } : {}),
      ...(isDataset ? { mainEntity: { "@id": canonical + "#dataset" } } : {}),
    },
  ];
  if (path !== "/") {
    graph.push({
      "@type": "BreadcrumbList", "@id": canonical + "#breadcrumb",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "首頁", item: siteOrigin + "/" },
        { "@type": "ListItem", position: 2, name: heading, item: canonical },
      ],
    });
  }
  if (isDataset) {
    graph.push({
      "@type": "Dataset", "@id": canonical + "#dataset",
      name: heading, description: description + getDataMethodology(path),
      url: canonical, inLanguage: "zh-TW", creator: { "@id": organizationId },
      publisher: { "@id": organizationId }, mainEntityOfPage: { "@id": webpageId },
      keywords: ["電子遊戲", "群眾募資", "群眾集資", ...(path === "/taiwan-data" ? ["台灣"] : ["Kickstarter", "CAMPFIRE"])],
      variableMeasured: path === "/taiwan-data"
        ? ["專案數量", "成功專案贊助金額（新台幣）", "成功專案贊助人次", "成功率"]
        : ["平台專案數量", "募資金額（各平台原幣）", "支持人次"],
    });
  }
  return {
    title,
    heading,
    description,
    canonical,
    structuredData: { "@context": "https://schema.org", "@graph": graph },
    meta: [
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "zh_TW" },
      { property: "og:site_name", content: siteName },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: shareImage },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: siteName },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: shareImage },
      { name: "twitter:image:alt", content: siteName },
    ],
  };
}
