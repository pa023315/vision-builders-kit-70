import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { contentPage, validContentId } from "@/lib/content-pages";
import { useContentPage } from "@/hooks/useContentPage";
import type { NewsItem, CrowdfundingCase } from "@/lib/supabase";

export default function ContentDetail({ kind }: { kind: "news" | "cases" }) {
  const { id = "" } = useParams();
  const { data, isLoading, isError, refetch } = useContentPage(kind, id);
  const page = data ? contentPage(kind, data as NewsItem | CrowdfundingCase) : undefined;
  const listing = kind === "news" ? "新聞與深度報導" : "經典案例";
  const missing = !validContentId(id) || (!isLoading && !isError && !data);
  return <div className="min-h-screen bg-background">
    <Header />
    <Helmet defer={false} title={page?.title ?? (missing ? "找不到內容｜GameCF" : "載入內容｜GameCF")}
      meta={page?.meta ?? [{ name: "robots", content: "noindex" }]}
      link={page ? [{ rel: "canonical", href: page.canonical }] : []}
      script={page ? [{ type: "application/ld+json", innerHTML: JSON.stringify(page.structuredData).replace(/</g, "\\u003c") }] : []} />
    <main className="container max-w-4xl py-8">
      <nav aria-label="內容導覽" className="mb-8 text-sm text-muted-foreground flex flex-wrap gap-2">
        <Link to="/">首頁</Link><span aria-hidden="true">／</span><Link to={`/${kind}`}>{listing}</Link>
      </nav>
      {!validContentId(id) || missing ? <><h1 className="text-3xl font-bold mb-4">找不到內容</h1><p>這篇內容不存在或已移除。</p></>
        : isError ? <div role="alert"><h1 className="text-3xl font-bold mb-4">內容暫時無法載入</h1><Button onClick={() => refetch()}>重新載入</Button></div>
        : isLoading ? <p role="status">載入中...</p>
        : page && <article>
          <Badge className="mb-4">{page.news?.category || page.project?.game_type || "募資案例"}</Badge>
          <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-4">{page.heading}</h1>
          {page.news && <p className="text-sm text-muted-foreground mb-6">{page.news.author && `作者：${page.news.author} ｜ `}<time dateTime={page.news.published_at}>{new Date(page.news.published_at).toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei" })}</time></p>}
          {page.project?.project_year && <p className="text-muted-foreground mb-6">募資年度：{page.project.project_year}</p>}
          {page.image && <img src={page.image} alt={page.heading} className="w-full max-h-[480px] object-contain rounded-lg bg-muted mb-8" />}
          {page.news ? <div className="article-content text-lg mb-8" dangerouslySetInnerHTML={{ __html: page.bodyHtml! }} />
            : <div className="text-lg leading-relaxed whitespace-pre-wrap break-words mb-8">{page.body}</div>}
          {page.project && <section aria-label="募資數據" className="rounded-lg border p-6 mb-8">
            <h2 className="text-xl font-bold mb-4">募資數據</h2>
            <dl className="grid grid-cols-2 gap-6">{[
              ["最終金額", `${page.project.currency || "USD"} ${page.project.amount.toLocaleString()}`],
              ["目標金額", `${page.project.currency || "USD"} ${page.project.target.toLocaleString()}`],
              ["支持者", page.project.backers.toLocaleString()], ["達成率", `${page.project.success_rate}%`],
            ].map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-xl font-bold mt-1">{value}</dd></div>)}</dl>
          </section>}
          {page.source && <Button asChild variant="outline"><a href={page.source} target="_blank" rel="noopener noreferrer">{kind === "news" ? "閱讀原始報導" : "前往募資專案"} ↗</a></Button>}
        </article>}
      <div className="mt-8"><Button asChild variant="secondary"><Link to={`/${kind}`}>返回{listing}</Link></Button></div>
    </main><Footer />
  </div>;
}