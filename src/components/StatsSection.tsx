import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const stats = [
  { label: "年度募資金額", value: "$26M", detail: "美元" },
  { label: "全球遊戲市場佔比", value: "67%", detail: "市場領導地位" },
  { label: "數位遊戲成功率", value: "40%", detail: "平均成功率" },
  { label: "高額專案比例", value: "78%", detail: "10 萬美元以上專案" },
];

const StatsSection = () => (
  <section className="border-y bg-card/50" aria-labelledby="stats-heading">
    <div className="container py-8 [container-type:inline-size] sm:py-12">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="stats-heading" className="section-heading max-[360px]:text-xl">Kickstarter 2024 年度統計</h2>
        <Link
          to="/global-data"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline hover:underline-offset-4"
        >
          查看國際數據
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <dl className="funding-stats grid gap-px overflow-hidden rounded-xl border bg-border">
        {stats.map(({ label, value, detail }) => (
          <div key={label} className="bg-card px-3 py-4 sm:p-6">
            <dt className="text-sm font-medium">{label}</dt>
            <dd className="mt-2 text-3xl font-bold tabular-nums text-primary sm:text-4xl">
              {value}
              <span className="mt-2 block text-xs font-normal text-muted-foreground sm:text-sm">{detail}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

export default StatsSection;
