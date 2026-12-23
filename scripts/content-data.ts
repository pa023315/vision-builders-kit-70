import type { NewsItem, CrowdfundingCase } from "../src/lib/supabase";

// Read only published, publicly accessible rows with a session-free publishable key.
export async function readPublicContent(url: string, key: string) {
  if (!url || !key) throw new Error("Public Supabase configuration is required for content SEO.");
  async function read<T>(table: string): Promise<T[]> {
    const rows: T[] = [];
    for (let offset = 0; ; offset += 500) {
      const endpoint = new URL(`/rest/v1/${table}`, url);
      endpoint.searchParams.set("select", "*");
      endpoint.searchParams.set("order", "id.asc");
      endpoint.searchParams.set("offset", String(offset));
      endpoint.searchParams.set("limit", "500");
      const response = await fetch(endpoint, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`Public ${table} read failed (${response.status}).`);
      const batch = await response.json() as T[];
      rows.push(...batch);
      if (batch.length < 500) return rows;
      if (rows.length >= 40000) throw new Error("Content sitemap requires partitioning beyond 40000 records.");
    }
  }
  const [news, cases] = await Promise.all([read<NewsItem>("news"), read<CrowdfundingCase>("crowdfunding_cases")]);
  return { news, cases };
}
