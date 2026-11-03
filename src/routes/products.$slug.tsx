import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/lib/cart";
import { formatPrice, productQuery } from "@/lib/store";

export const Route = createFileRoute("/products/$slug")({
  head: () => ({
    meta: [
      { title: "Product — Soulmate" },
      { name: "description", content: "Home and kitchen goods from Soulmate." },
      { property: "og:title", content: "Product — Soulmate" },
      { property: "og:description", content: "Home and kitchen goods from Soulmate." },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: product, isLoading } = useQuery(productQuery(slug));
  const { add, items } = useCart();
  const [qty, setQty] = useState(1);

  if (isLoading) return <div className="mx-auto max-w-6xl px-4 py-10"><Skeleton className="aspect-square w-full max-w-lg" /></div>;
  if (!product)
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold">Product not found</h1>
        <Button asChild className="mt-6"><Link to="/">Back to shop</Link></Button>
      </div>
    );

  const inCart = items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const available = Math.max(0, product.stock - inCart);

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-2">
      <img src={product.image_url || "/placeholder.svg"} alt={product.name} width={816} height={816} className="aspect-square w-full rounded-md object-cover" />
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">← Back to shop</Link>
        <p className="mt-6 text-sm uppercase tracking-widest text-primary">{product.category}</p>
        <h1 className="mt-2 text-4xl font-semibold">{product.name}</h1>
        <p className="mt-3 text-xl">{formatPrice(Number(product.price))}</p>
        <p className="mt-6 leading-relaxed text-muted-foreground">{product.description}</p>
        <p className="mt-6 text-sm">
          {product.stock <= 0 ? <span className="text-destructive">Sold out</span> : product.stock <= 5 ? `Only ${product.stock} left` : "In stock"}
        </p>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex items-center rounded-md border">
            <Button variant="ghost" size="icon" aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="h-4 w-4" /></Button>
            <span className="w-8 text-center">{qty}</span>
            <Button variant="ghost" size="icon" aria-label="Increase" onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))}><Plus className="h-4 w-4" /></Button>
          </div>
          <Button
            size="lg"
            className="flex-1"
            disabled={available <= 0}
            onClick={() => {
              add({ productId: product.id, slug: product.slug, name: product.name, price: Number(product.price), imageUrl: product.image_url, stock: product.stock }, Math.min(qty, available));
              toast.success("Added to cart");
              setQty(1);
            }}
          >
            {product.stock <= 0 ? "Sold out" : available <= 0 ? "All stock in your cart" : "Add to cart"}
          </Button>
        </div>
      </div>
    </div>
  );
}
