import { useDeferredValue } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, Search } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NewsGrid from "@/components/NewsGrid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNews } from "@/hooks/useNews";

const pageSize = 12;
const categories = ["全部", "新聞", "知識"];

const News = () => {
  // Keep the current results when the reader returns from an article.
  const [params, setParams] = useSearchParams();
  const searchTerm = params.get("q") || "";
  const selectedCategory = categories.find((category) => category === params.get("category")) || "全部";
  const pages = Number(params.get("pages"));
  const pageCount = Number.isSafeInteger(pages) && pages > 0 ? pages : 1;
  const visibleCount = pageCount * pageSize;
  const { data: news = [], isLoading, isError, refetch } = useNews();

  function updateResults(search: string, category: string, count = 1) {
    const next = new URLSearchParams();
    if (search) next.set("q", search);
    if (category !== "全部") next.set("category", category);
    if (count > 1) next.set("pages", String(count));
    setParams(next, { replace: true });
  }

  const query = useDeferredValue(searchTerm.trim().toLowerCase());
  const filteredNews = news.filter((item) => {
    const matchesCategory = selectedCategory === "全部" || (item.category || "新聞") === selectedCategory;
    return matchesCategory && (!query || item.title.toLowerCase().includes(query) || item.excerpt?.toLowerCase().includes(query));
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="container flex-1 py-8 sm:py-12">
        <h1 className="text-3xl font-bold sm:text-4xl">
          新聞與<span className="text-primary">深度報導</span>
        </h1>
        <p className="mt-3 text-balance leading-relaxed text-muted-foreground sm:text-lg">
          掌握數位遊戲群眾募資的最新消息、深度分析與產業觀察。
        </p>

        <div className="my-6 flex flex-col gap-4 sm:my-8 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div role="group" aria-label="新聞分類" className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "ghost"}
                className="h-11 flex-1 px-5 sm:flex-none"
                aria-pressed={selectedCategory === category}
                onClick={() => updateResults(searchTerm, category)}
              >
                {category}
              </Button>
            ))}
          </div>
          <div className="relative sm:w-80">
            <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="搜尋新聞標題或摘要"
              placeholder="搜尋新聞標題或摘要"
              value={searchTerm}
              onChange={(event) => updateResults(event.target.value, selectedCategory)}
              className="h-11 bg-card pl-11"
            />
          </div>
        </div>

        {news.length > 0 && !filteredNews.length ? (
          <div className="space-y-4 py-12 text-center">
            <p role="status">找不到符合條件的新聞</p>
            <Button variant="outline" size="lg" onClick={() => updateResults("", "全部")}>
              清除篩選
            </Button>
          </div>
        ) : (
          <NewsGrid
            items={filteredNews.slice(0, visibleCount)}
            heading="h2"
            isLoading={isLoading}
            isError={isError}
            onRetry={() => refetch()}
          />
        )}

        {filteredNews.length > visibleCount && (
          <div className="mt-8 text-center">
            <Button
              variant="outline"
              size="lg"
              className="max-w-full whitespace-normal px-4"
              onClick={() => updateResults(searchTerm, selectedCategory, pageCount + 1)}
            >
              載入更多新聞
              <ChevronDown aria-hidden="true" />
            </Button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default News;
