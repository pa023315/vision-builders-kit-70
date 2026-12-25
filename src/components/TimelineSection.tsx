const milestones = [
  { year: "2009", title: "Kickstarter 成立，開創現代群眾募資模式" },
  { year: "2012", title: "《Double Fine Adventure》募得超過 330 萬美元" },
  { year: "2015", title: "亞洲群眾募資市場開始蓬勃發展" },
  { year: "現今", title: "遊戲團隊透過多個平台向全球玩家募資" },
];

const TimelineSection = () => (
  <section aria-labelledby="timeline-heading">
    <h2 id="timeline-heading" className="section-heading mb-6">群眾募資發展歷程</h2>
    <ol className="ml-1.5">
      {milestones.map(({ year, title }) => (
        <li
          key={year}
          className="relative border-l border-primary/30 pb-6 pl-6 last:border-transparent last:pb-0 before:absolute before:-left-[5px] before:top-2 before:size-[9px] before:rounded-full before:bg-primary before:ring-4 before:ring-background lg:pb-12"
        >
          <h3 className="text-lg font-bold leading-6 text-primary">{year}</h3>
          <p className="mt-1 leading-relaxed text-muted-foreground">{title}</p>
        </li>
      ))}
    </ol>
  </section>
);

export default TimelineSection;
