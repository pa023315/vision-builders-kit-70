import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { NewsItem } from "@/lib/supabase";

interface NewsGridProps {
  items: NewsItem[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  heading: "h2" | "h3";
}

const publishDate = new Intl.DateTimeFormat("zh-TW", {
  timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit",
});

const gridLayout = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export default function NewsGrid({ items, isLoading, isError, onRetry, heading: Heading }: NewsGridProps) {
  if (isLoading) {
    return (
      <div role="status" className={gridLayout}>
        <span className="sr-only">正在載入新聞</span>
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="aspect-[16/10] pb-36 box-content motion-reduce:animate-none" />
        ))}
      </div>
    );
  }

  if (isError && !items.length) {
    return (
      <div role="alert" className="space-y-4 py-10 text-center">
        <p>暫時無法載入新聞</p>
        <Button variant="outline" size="lg" onClick={onRetry}>重新載入</Button>
      </div>
    );
  }

  if (!items.length) {
    return <p role="status" className="py-12 text-center text-muted-foreground">目前沒有新聞</p>;
  }

  return (
    <div className={gridLayout}>
      {items.map((item) => (
        <Link
          key={item.id}
          to={`/news/${item.id}`}
          className="group min-w-0 overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary/60"
        >
          <div className="aspect-[16/10] bg-muted">
            <img
              src={item.featured_image || "/placeholder.svg"}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover object-[center_30%]"
              onError={(event) => {
                const image = event.currentTarget;
                if (image.getAttribute("src") !== "/placeholder.svg") image.src = "/placeholder.svg";
              }}
            />
          </div>
          <div className="p-4">
            <div className="mb-2.5 flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
              <span className="max-w-full truncate rounded bg-primary/10 px-2 py-1 font-semibold text-primary">
                {item.category || "新聞"}
              </span>
              <time className="tabular-nums" dateTime={item.published_at}>
                {publishDate.format(new Date(item.published_at))}
              </time>
              {item.author && <span className="truncate border-l pl-2.5">{item.author}</span>}
            </div>
            <Heading className="line-clamp-3 break-words text-base font-semibold leading-relaxed transition-colors group-hover:text-primary group-focus-visible:text-primary">
              {item.title}
            </Heading>
          </div>
        </Link>
      ))}
    </div>
  );
}
