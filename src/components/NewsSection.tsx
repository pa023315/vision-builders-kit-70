import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import NewsGrid from "@/components/NewsGrid";
import { useNews } from "@/hooks/useNews";

const NewsSection = () => {
  const { data: news = [], isLoading, isError, refetch } = useNews();

  return (
    <section className="container py-8 sm:py-12" aria-labelledby="latest-news">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 id="latest-news" className="section-heading">最新新聞</h2>
        <Link
          to="/news"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline hover:underline-offset-4"
        >
          查看所有新聞
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <NewsGrid
        items={news.slice(0, 8)}
        heading="h3"
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
      />
    </section>
  );
};

export default NewsSection;
