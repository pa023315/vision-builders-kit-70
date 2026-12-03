import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { getPageSeo } from "@/lib/page-seo";

export function PageSeo() {
  const { pathname } = useLocation();
  const { title, meta, canonical, structuredData } = getPageSeo(pathname);
  return (
    <Helmet
      defer={false}
      title={title}
      meta={meta}
      link={canonical ? [{ rel: "canonical", href: canonical }] : []}
      script={structuredData ? [{ type: "application/ld+json", innerHTML: JSON.stringify(structuredData) }] : []}
    />
  );
}
