import { ExternalLink } from "lucide-react";

const HighestFundingSection = () => (
  <section aria-labelledby="highest-funding-heading">
    <h2 id="highest-funding-heading" className="section-heading mb-6">史上募資金額最高專案</h2>
    <div className="overflow-hidden rounded-xl border bg-card">
      <img
        src="/lovable-uploads/a6e7c438-2772-4d0c-acd0-83b63f0d2ec9.png"
        alt=""
        loading="lazy"
        className="aspect-[5/2] w-full object-cover"
      />
      <div className="p-5 sm:p-6">
        <h3 className="text-xl font-bold">
          <a
            href="https://robertsspaceindustries.com/en/funding-goals"
            target="_blank"
            rel="noopener noreferrer"
            className="-my-2 inline-flex min-h-11 items-center gap-2 transition-colors hover:text-primary"
          >
            星際公民 Star Citizen
            <ExternalLink aria-hidden="true" className="size-4 text-primary" />
          </a>
        </h3>
        <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-4 text-lg font-semibold tabular-nums sm:text-xl">
          <div>
            <dt className="mb-1 text-sm font-normal text-muted-foreground">贊助人數</dt>
            <dd>{(864198850).toLocaleString()}</dd>
          </div>
          <div>
            <dt className="mb-1 text-sm font-normal text-muted-foreground">贊助金額</dt>
            <dd>${(5895600).toLocaleString()} USD</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
);

export default HighestFundingSection;
