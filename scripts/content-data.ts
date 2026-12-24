import type { NewsItem, CrowdfundingCase, Project } from "../src/lib/supabase";

export async function readPublicTaiwanProjects(url: string, key: string): Promise<Project[]> {
  if (!url || !key) throw new Error("Public configuration is required for annual data SEO.");
  const rows: Project[] = [];
  for (let offset = 0; ; offset += 500) {
    const endpoint = new URL('/rest/v1/projects', url);
    for (const [name, value] of Object.entries({ select: 'id,launch_date,status,amount,backers', country: 'eq.台灣', order: 'id.asc', offset: String(offset), limit: '500' })) endpoint.searchParams.set(name, value);
    const response = await fetch(endpoint, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Public annual data read failed (${response.status}).`);
    const batch = await response.json() as Project[];
    rows.push(...batch);
    if (batch.length < 500) return rows;
    if (rows.length >= 40000) throw new Error('Annual data exceeds build-time read limit.');
  }
}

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
