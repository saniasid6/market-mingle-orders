import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { formatPrice, shippingFor, FREE_SHIPPING_THRESHOLD } from "@/lib/store";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your cart — Soulmate" },
      { name: "description", content: "Review the items in your Soulmate cart." },
      { property: "og:title", content: "Your cart — Soulmate" },
      { property: "og:description", content: "Review the items in your Soulmate cart." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, subtotal, setQuantity, remove } = useCart();
  const shipping = shippingFor(subtotal);

  if (items.length === 0)
    return (
      <div className="mx-auto max-w-6xl px-4 py-24 text-center">
        <h1 className="text-4xl font-semibold">Your cart is empty</h1>
        <Button asChild className="mt-6"><Link to="/">Continue shopping</Link></Button>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-semibold">Your cart</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <ul className="divide-y border-y">
          {items.map((item) => (
            <li key={item.productId} className="flex gap-4 py-5">
              <img src={item.imageUrl || "/placeholder.svg"} alt={item.name} width={96} height={96} className="h-24 w-24 rounded-md object-cover" />
              <div className="flex flex-1 flex-col">
                <Link to="/products/$slug" params={{ slug: item.slug }} className="font-medium hover:text-primary">{item.name}</Link>
                <span className="text-sm text-muted-foreground">{formatPrice(item.price)}</span>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center rounded-md border">
                    <Button variant="ghost" size="icon" aria-label="Decrease" disabled={item.quantity <= 1} onClick={() => setQuantity(item.productId, item.quantity - 1)}><Minus className="h-4 w-4" /></Button>
                    <span className="w-8 text-center">{item.quantity}</span>
                    <Button variant="ghost" size="icon" aria-label="Increase" disabled={item.quantity >= item.stock} onClick={() => setQuantity(item.productId, item.quantity + 1)}><Plus className="h-4 w-4" /></Button>
                  </div>
                  <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
                </div>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Remove ${item.name}`} onClick={() => remove(item.productId)}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
        <aside className="h-fit rounded-md bg-card p-6 shadow-sm">
          <Row label="Subtotal" value={formatPrice(subtotal)} />
          <Row label="Delivery" value={shipping === 0 ? "Free" : formatPrice(shipping)} />
          {shipping > 0 && <p className="mt-1 text-xs text-muted-foreground">Add {formatPrice(FREE_SHIPPING_THRESHOLD - subtotal)} more for free delivery.</p>}
          <div className="mt-4 border-t pt-4"><Row label="Total" value={formatPrice(subtotal + shipping)} bold /></div>
          <Button asChild size="lg" className="mt-6 w-full"><Link to="/checkout">Checkout</Link></Button>
        </aside>
      </div>
    </div>
  );
}

export function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between py-1 ${bold ? "text-lg font-semibold" : "text-sm"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
