import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { validContentId } from "@/lib/content-pages";

export function useContentPage(kind: "news" | "cases", id: string) {
  return useQuery({
    queryKey: ["content-page", kind, id],
    enabled: validContentId(id),
    queryFn: async () => {
      const { data, error } = await supabase.from(kind === "news" ? "news" : "crowdfunding_cases")
        .select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}