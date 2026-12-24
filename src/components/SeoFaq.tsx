import React from 'react';
import { pageFaqs } from '../lib/seo-faq';

export default function SeoFaq({ path }: { path: string }) {
  const faqs = pageFaqs[path];
  if (!faqs) return null;
  return <section aria-label="募資常見問答" className="my-8 rounded-lg border border-border bg-card p-5">
    <h2 className="mb-4 text-xl font-semibold">募資常見問答</h2>
    <div className="space-y-5">{faqs.map(faq => <div key={faq.question}>
      <h3 className="mb-1 font-semibold">{faq.question}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
    </div>)}</div>
  </section>;
}