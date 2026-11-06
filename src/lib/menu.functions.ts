import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { queryOptions } from "@tanstack/react-query";
import type { Database } from "@/integrations/supabase/types";
export const getMenu = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const [categories, items] = await Promise.all([
    client.from("menu_categories").select("id,name,sort_order").order("sort_order"),
    client.from("menu_items").select("*").eq("available", true).order("name"),
  ]);
  if (categories.error || items.error)
    throw new Error("The menu is temporarily unavailable. Please try again.");
  return { categories: categories.data ?? [], items: items.data ?? [] };
});
export const menuOptions = queryOptions({ queryKey: ["menu"], queryFn: () => getMenu() });
