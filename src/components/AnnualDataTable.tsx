import React from 'react';
import { kickstarterAnnualRows, type TaiwanAnnualRow } from '../lib/annual-data.mjs';

export default function AnnualDataTable({ rows }: { rows?: TaiwanAnnualRow[] }) {
  const title = rows ? '台灣年度募資數據表' : 'Kickstarter 年度募資數據表';
  return <section aria-label={title} className="my-8 rounded-lg border border-border bg-card p-5">
    <h2 className="mb-2 text-xl font-semibold">{title}</h2>
    <p className="mb-4 text-sm text-muted-foreground">{rows
      ? '2013–2025 年，以啟動日期歸年；專案數含成功與失敗，金額及人次僅計成功專案。'
      : '2012–2024 年，對應既有 Kickstarter 趨勢圖；非即時數據。CAMPFIRE 尚無年度序列。'}</p>
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{title}，{rows ? '金額單位：新台幣；贊助人次非去重人數' : '金額單位：百萬美元'}</caption>
        <thead className="border-b border-border"><tr>{(rows
          ? ['年份', '專案數（含失敗）', '成功專案', '失敗專案', '成功專案金額（NT$）', '成功專案贊助人次']
          : ['年份', '贊助金額（百萬美元）']).map(label => <th key={label} scope="col" className="whitespace-nowrap p-3 text-left">{label}</th>)}</tr></thead>
        <tbody>{rows ? rows.map(row => <tr key={row.year} className="border-b border-border">
          <th scope="row" className="p-3 text-left">{row.year}</th>
          {[row.count, row.completed, row.failed, row.amount, row.backers].map((value, index) => <td key={index} className="whitespace-nowrap p-3">{value.toLocaleString('zh-TW')}</td>)}
        </tr>) : kickstarterAnnualRows.map(row => <tr key={row.year} className="border-b border-border">
          <th scope="row" className="p-3 text-left">{row.year}</th><td className="p-3">{row.amount}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}