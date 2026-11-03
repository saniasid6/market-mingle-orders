import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import hero from "@/assets/hero-food.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RestaurantOS — Menu" },
      { name: "description", content: "Browse our full menu of Pakistani starters, grills, mains and desserts." },
      { property: "og:title", content: "RestaurantOS — Menu" },
      { property: "og:description", content: "Browse our full menu." },
    ],
  }),
  component: Index,
});

const rs = (n: number) => `Rs ${Number(n).toLocaleString("en-PK")}`;

function Index() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["menu"],
    queryFn: async () => {
      const [cats, items] = await Promise.all([
        supabase.from("menu_categories").select("*").order("sort_order"),
        supabase.from("menu_items").select("*").eq("available", true).order("name"),
      ]);
      if (cats.error) throw cats.error;
      if (items.error) throw items.error;
      return { cats: cats.data, items: items.data };
    },
  });

  return (
    <>
      <section className="relative">
        <img src={hero} alt="Karahi, kebabs, naan and biryani on a dark table" width={1600} height={1008} className="h-[50vh] min-h-[320px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-8 text-primary-foreground">
          <h1 className="text-4xl font-semibold sm:text-6xl">Our menu</h1>
          <p className="mt-2 max-w-md text-primary-foreground/90">Fresh from the tandoor and the karahi, every day.</p>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-4 pt-10">
        {isLoading && <p className="text-muted-foreground">Loading menu…</p>}
        {error && <p className="text-destructive">We couldn't load the menu. Please refresh.</p>}
        {data?.cats.map((c) => {
          const items = data.items.filter((i) => i.category_id === c.id);
          if (!items.length) return null;
          return (
            <div key={c.id} className="mb-10">
              <h2 className="border-b pb-2 text-3xl font-semibold">{c.name}</h2>
              <ul className="mt-4 space-y-4">
                {items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-4">
                    <div>
                      <p className="font-medium">{i.name}{i.is_veg && <span className="ml-2 text-xs text-success">Veg</span>}</p>
                      <p className="text-sm text-muted-foreground">{i.description}</p>
                    </div>
                    <span className="shrink-0 font-medium">{rs(Number(i.price))}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </>
  );
}
