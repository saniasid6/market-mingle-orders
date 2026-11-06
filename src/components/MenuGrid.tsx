import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Clock, Utensils, Search, Leaf } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart } from "@/lib/cart";
import { money, foodImage } from "@/lib/restaurant";
import { menuOptions } from "@/lib/menu.functions";
export function MenuGrid({ featured = false }: { featured?: boolean }) {
  const { data } = useSuspenseQuery(menuOptions);
  const cart = useCart();
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const list = data.items.filter(
    (i) =>
      (category === "all" || i.category_id === category) &&
      `${i.name} ${i.description}`.toLowerCase().includes(search.toLowerCase()),
  );
  const items = featured
    ? ["Chicken Biryani", "Chicken Karahi (Half)", "Chicken Tikka (2 pcs)"].flatMap((name) =>
        list.filter((i) => i.name === name),
      )
    : list;
  return (
    <>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
          <Button
            variant={category === "all" ? "secondary" : "ghost"}
            onClick={() => setCategory("all")}
          >
            All dishes
          </Button>
          {data.categories.map((c) => (
            <Button
              key={c.id}
              variant={category === c.id ? "secondary" : "ghost"}
              onClick={() => setCategory(c.id)}
            >
              {c.name}
            </Button>
          ))}
        </div>
        {!featured && (
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
            <Input
              aria-label="Search menu"
              className="pl-9"
              placeholder="Find something delicious…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => {
          const image = foodImage(i.name);
          return (
            <article key={i.id} className="food-card overflow-hidden rounded-lg border bg-card">
              <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
                {image ? (
                  <img
                    src={image}
                    alt={i.name}
                    loading="lazy"
                    width={1024}
                    height={1024}
                    className="h-full w-full object-cover transition-transform duration-500"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-primary">
                    <Utensils className="size-12" />
                  </div>
                )}
                <span className="absolute left-4 top-4 rounded-md bg-card/95 px-3 py-1.5 text-xs font-medium">
                  {data.categories.find((c) => c.id === i.category_id)?.name}
                </span>
              </div>
              <div className="p-5">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <h3 className="text-2xl font-semibold">{i.name}</h3>
                  {i.is_veg && (
                    <Leaf className="mt-1 size-4 shrink-0 text-success" aria-label="Vegetarian" />
                  )}
                </div>
                <p className="min-h-10 text-sm leading-relaxed text-muted-foreground">
                  {i.description}
                </p>
                <div className="mt-5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-primary">{money(i.price)}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="size-3" />
                      {i.prep_minutes} min
                    </p>
                  </div>
                  <Button
                    size="icon"
                    aria-label={`Add ${i.name}`}
                    title={`Add ${i.name}`}
                    onClick={() => {
                      cart.add({
                        productId: i.id,
                        slug: i.id,
                        name: i.name,
                        price: i.price,
                        imageUrl: image ?? "",
                        stock: 50,
                      });
                      toast.success(`${i.name} added to your order`);
                    }}
                  >
                    <Plus />
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {!items.length && (
        <div className="py-14 text-center text-muted-foreground">
          <Utensils className="mx-auto mb-4 size-8" />
          <p>No dishes found in this selection.</p>
        </div>
      )}
    </>
  );
}
