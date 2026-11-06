import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { money, pageHead } from "@/lib/restaurant";
export const Route = createFileRoute("/cart")({
  head: () => pageHead("Your order", "Review your dishes before placing your restaurant order."),
  component: Cart,
});
function Cart() {
  const cart = useCart();
  return (
    <section className="page-wrap py-14">
      <p className="eyebrow">Something delicious awaits</p>
      <h1 className="mt-3 text-5xl">Your order.</h1>
      {!cart.items.length ? (
        <div className="py-20 text-center">
          <ShoppingBag className="mx-auto mb-5 size-10 text-primary" />
          <h2 className="text-3xl">Your table is waiting.</h2>
          <p className="mt-3 text-muted-foreground">There’s nothing in your order just yet.</p>
          <Button asChild className="mt-6">
            <Link to="/menu">
              Explore the menu <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_320px]">
          <ul className="divide-y">
            {cart.items.map((i) => (
              <li key={i.productId} className="flex flex-wrap items-center gap-4 py-5">
                {i.imageUrl && (
                  <img
                    src={i.imageUrl}
                    alt={i.name}
                    width={80}
                    height={80}
                    className="size-20 rounded-md object-cover"
                  />
                )}
                <div className="min-w-32 flex-1">
                  <h2 className="text-2xl">{i.name}</h2>
                  <p className="mt-1 text-sm text-primary">{money(i.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Decrease ${i.name}`}
                    disabled={i.quantity <= 1}
                    onClick={() => cart.setQuantity(i.productId, i.quantity - 1)}
                  >
                    <Minus />
                  </Button>
                  <span className="w-6 text-center text-sm">{i.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Increase ${i.name}`}
                    disabled={i.quantity >= 50}
                    onClick={() => cart.setQuantity(i.productId, i.quantity + 1)}
                  >
                    <Plus />
                  </Button>
                </div>
                <span className="w-24 text-right text-sm font-medium">
                  {money(i.price * i.quantity)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${i.name}`}
                  onClick={() => cart.remove(i.productId)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          <aside className="border-t pt-6">
            <h2 className="text-3xl">Order summary</h2>
            <div className="mt-6 flex justify-between text-sm">
              <span>{cart.count} dishes</span>
              <span>{money(cart.subtotal)}</span>
            </div>
            <div className="mt-6 flex justify-between border-t pt-5 font-semibold">
              <span>Total</span>
              <span>{money(cart.subtotal)}</span>
            </div>
            <Button asChild className="mt-7 h-11 w-full">
              <Link to="/checkout">
                Continue to checkout <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="ghost" className="mt-3 w-full">
              <Link to="/menu">Add more dishes</Link>
            </Button>
          </aside>
        </div>
      )}
    </section>
  );
}
