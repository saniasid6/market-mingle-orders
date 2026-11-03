import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/lib/cart";
import { formatPrice, productsQuery, FREE_SHIPPING_THRESHOLD, type Product } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Soulmate — Home & Kitchen Goods" },
      { name: "description", content: "Stoneware, linen, wood and glass for the kitchen and home. Cash on delivery across Pakistan." },
      { property: "og:title", content: "Soulmate — Home & Kitchen Goods" },
      { property: "og:description", content: "Stoneware, linen, wood and glass for the kitchen and home." },
    ],
  }),
  component: Index,
});

function Index() {
  const { data, isLoading, error } = useQuery(productsQuery);
  const [category, setCategory] = useState("All");
  const categories = ["All", ...Array.from(new Set((data ?? []).map((p) => p.category)))];
  const visible = (data ?? []).filter((p) => category === "All" || p.category === category);

  return (
    <>
      <section className="relative">
        <img src="/products/hero.jpg" alt="Stoneware and linen on a sunlit kitchen counter" width={1600} height={1008} className="h-[60vh] min-h-[380px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-foreground/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-10 text-primary-foreground">
          <h1 className="max-w-xl text-5xl font-semibold leading-tight sm:text-6xl">Things you'll keep for a long time.</h1>
          <p className="mt-3 max-w-md text-primary-foreground/90">
            Stoneware, linen, wood and glass for everyday cooking and gathering. Free delivery over {formatPrice(FREE_SHIPPING_THRESHOLD)}.
          </p>
          <Button asChild size="lg" className="mt-6">
            <a href="#shop">Shop the collection</a>
          </Button>
        </div>
      </section>

      <section id="shop" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl font-semibold">The collection</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Button key={c} size="sm" variant={c === category ? "default" : "outline"} onClick={() => setCategory(c)}>
                {c}
              </Button>
            ))}
          </div>
        </div>

        {error && <p className="mt-8 text-destructive">We couldn't load products. Please refresh the page.</p>}
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {isLoading && Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="aspect-square w-full" />)}
          {visible.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        {!isLoading && !error && visible.length === 0 && <p className="mt-8 text-muted-foreground">No products here yet.</p>}
      </section>
    </>
  );
}

function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const soldOut = product.stock <= 0;
  return (
    <div className="group flex flex-col">
      <Link to="/products/$slug" params={{ slug: product.slug }} className="block overflow-hidden rounded-md bg-muted">
        <img src={product.image_url || "/placeholder.svg"} alt={product.name} loading="lazy" width={816} height={816} className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      </Link>
      <Link to="/products/$slug" params={{ slug: product.slug }} className="mt-3 font-medium leading-snug hover:text-primary">
        {product.name}
      </Link>
      <span className="text-sm text-muted-foreground">{formatPrice(Number(product.price))}</span>
      <Button
        variant="outline"
        size="sm"
        className="mt-3"
        disabled={soldOut}
        onClick={() => {
          add({ productId: product.id, slug: product.slug, name: product.name, price: Number(product.price), imageUrl: product.image_url, stock: product.stock });
          toast.success(`${product.name} added to cart`);
        }}
      >
        {soldOut ? "Sold out" : "Add to cart"}
      </Button>
    </div>
  );
}
