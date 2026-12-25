import { ChartColumn, Globe } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const actionStyle = "h-12 px-2.5 text-sm font-semibold min-[360px]:px-4 min-[360px]:text-[15px] sm:px-6 sm:text-base";

const HeroSection = () => (
  <section className="home-hero border-b">
    <div className="container flex flex-col items-center py-12 text-center sm:py-16 lg:py-[4.5rem]">
      <p aria-hidden="true" className="flex max-w-full items-center gap-4 text-xs font-semibold tracking-[0.2em] text-primary [overflow-wrap:anywhere] before:h-px before:w-8 before:bg-primary/50 after:h-px after:w-8 after:bg-primary/50">
        GAME CROWDFUNDING
      </p>
      <h1 className="mt-5 text-[clamp(2rem,9.5vw,2.75rem)] font-bold leading-[1.2] sm:text-[clamp(2.5rem,5vw,3.75rem)]">
        數位遊戲<br className="sm:hidden" />
        <span className="text-primary">群眾募資</span>資訊站
      </h1>
      <p className="mt-4 text-balance leading-relaxed text-muted-foreground sm:text-lg">
        比較台灣與全球遊戲募資數據，追蹤最新專案，探索成功案例。
      </p>
      <div className="mt-7 flex w-full flex-wrap justify-center gap-3 sm:mt-8 sm:gap-4">
        <Button asChild size="lg" className={actionStyle}>
          <Link to="/taiwan-data">
            <ChartColumn aria-hidden="true" />
            探索台灣數據
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline" className={cn(actionStyle, "border-foreground/30 bg-card")}>
          <Link to="/global-data">
            <Globe aria-hidden="true" />
            查看國際趨勢
          </Link>
        </Button>
      </div>
    </div>
  </section>
);

export default HeroSection;
