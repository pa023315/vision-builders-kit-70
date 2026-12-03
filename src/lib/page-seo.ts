export const siteOrigin = "https://gamecf.tw";
const siteName = "GameCF 數位遊戲群眾募資資訊站";
const shareImage = siteOrigin + "/lovable-uploads/0b5d0079-3daa-413d-a1d9-80c077436eb5.png";

export const trackerHeading = "電子遊戲群眾募資追蹤";
export const trackerDescription = "每日整理 Kickstarter 與 CAMPFIRE 募資中的電子遊戲專案。查看募資進度、支持人數與專案來源。";

const publicPages = new Map<string, [heading: string, description: string, title?: string]>([
  ["/", [siteName, "探索台灣與全球數位遊戲的群眾募資數據、成功案例與實務指南，並追蹤 Kickstarter 和 CAMPFIRE 的遊戲募資專案。", siteName]],
  ["/taiwan-data", ["台灣電子遊戲群眾募資數據", "查閱台灣電子遊戲群眾募資的歷年數據、募資金額與專案表現。"]],
  ["/global-data", ["國際電子遊戲群眾募資數據", "比較 Kickstarter 與 CAMPFIRE 的電子遊戲群眾募資數據，探索國際市場與代表專案。"]],
  ["/crowdfunding-tracker", [trackerHeading, trackerDescription, "電子遊戲募資追蹤：Kickstarter 與 CAMPFIRE｜GameCF"]],
  ["/news", ["遊戲募資新聞與深度報導", "掌握電子遊戲群眾募資的最新消息、深度分析與產業觀察。"]],
  ["/cases", ["遊戲群眾募資案例", "查看數位遊戲群眾募資案例，了解募資目標、實際募得金額與支持人數。"]],
  ["/resources", ["遊戲群眾募資資源與工具", "尋找遊戲群眾募資平台、專案規劃指南與募資準備工具。"]],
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
  return {
    title,
    heading,
    description,
    canonical,
    structuredData: path === "/" ? {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteName,
      alternateName: "GameCF",
      url: canonical,
      inLanguage: "zh-TW",
    } : undefined,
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
