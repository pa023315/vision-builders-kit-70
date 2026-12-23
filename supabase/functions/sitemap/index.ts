import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { sitemapXml } from "./xml.mjs";

// Public read-only sitemap: never use service-role credentials or a caller session.
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!["GET", "HEAD"].includes(req.method)) return new Response("Method not allowed", { status: 405, headers: { ...corsHeaders, Allow: "GET, HEAD, OPTIONS" } });
  try {
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    async function read(table: "news" | "crowdfunding_cases") {
      const rows: { id: string; updated_at: string }[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await client.from(table).select("id,updated_at").order("id").range(offset, offset + 499);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 500) return rows;
        if (rows.length >= 40000) throw new Error("Sitemap needs partitioning.");
      }
    }
    const [news, cases] = await Promise.all([read("news"), read("crowdfunding_cases")]);
    const xml = sitemapXml(news, cases);
    return new Response(req.method === "HEAD" ? null : xml, { headers: {
      ...corsHeaders, "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    } });
  } catch {
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { ...corsHeaders, "Cache-Control": "no-store" } });
  }
});