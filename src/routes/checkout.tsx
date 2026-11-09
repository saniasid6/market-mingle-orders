import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { DishImage } from "@/components/DishImage";
import { money, pageHead } from "@/lib/restaurant";
import { orderSchema } from "@/lib/order-schema";
export const Route = createFileRoute("/checkout")({
  head: () =>
    pageHead("Checkout", "Place your RestaurantOS order securely. Guest checkout is welcome."),
  component: Checkout,
});
function Checkout() {
  const cart = useCart();
  const [type, setType] = useState<"takeaway" | "delivery" | "dine_in">("takeaway");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ order_number: number; total: number } | null>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    const parsed = orderSchema.safeParse({
      name: String(fd.get("name") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      order_type: type,
      table_label: String(fd.get("table_label") ?? ""),
      address: String(fd.get("address") ?? ""),
      notes: String(fd.get("notes") ?? ""),
    });
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => `${i.path.join(" ")}: ${i.message}`).join(". "));
      return;
    }
    if (!cart.items.length) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("place_food_order", {
        _customer: parsed.data,
        _items: cart.items.map((i) => ({ menu_item_id: i.productId, quantity: i.quantity })),
      });
      if (error) throw error;
      if (
        data &&
        typeof data === "object" &&
        !Array.isArray(data) &&
        typeof data["order_number"] === "number" &&
        typeof data["total"] === "number"
      ) {
        setResult({ order_number: data["order_number"], total: data["total"] });
        cart.clear();
      } else
        throw new Error(
          "Unable to confirm the saved order. Please contact the restaurant before retrying.",
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to place your order. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  if (result)
    return (
      <section className="page-wrap py-24 text-center">
        <CheckCircle2 className="mx-auto size-12 text-success" />
        <p className="eyebrow mt-6">Sent to our kitchen</p>
        <h1 className="mt-3 text-5xl">Thank you for your order.</h1>
        <p className="mt-5">
          Order #{result.order_number} · {money(result.total)}
        </p>
        <p className="mt-2 text-muted-foreground">
          Payment is due in cash. Your order has not been marked paid.
        </p>
        <Button asChild className="mt-8">
          <Link to="/track">
            Track your order <ArrowRight />
          </Link>
        </Button>
      </section>
    );
  if (!cart.items.length)
    return (
      <section className="page-wrap py-24 text-center">
        <h1 className="text-4xl">Your order is empty.</h1>
        <Button asChild className="mt-6">
          <Link to="/menu">Browse the menu</Link>
        </Button>
      </section>
    );
  return (
    <section className="page-wrap py-14">
      <p className="eyebrow">One last little detail</p>
      <h1 className="mt-3 text-5xl">Let’s get your order ready.</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_320px]">
        <form onSubmit={submit} className="max-w-xl space-y-6">
          <div>
            <Label>How would you like your order?</Label>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["takeaway", "dine_in", "delivery"] as const).map((t) => (
                <Button
                  key={t}
                  type="button"
                  variant={type === t ? "secondary" : "outline"}
                  onClick={() => setType(t)}
                >
                  {t === "dine_in" ? "Dine in" : t === "takeaway" ? "Take away" : "Delivery"}
                </Button>
              ))}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">Full name</Label>
              <Input
                className="mt-2"
                id="name"
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone number</Label>
              <Input
                className="mt-2"
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                pattern="[0-9+\-\s()]{7,20}"
              />
            </div>
          </div>
          {type === "dine_in" && (
            <div>
              <Label htmlFor="table_label">Table number</Label>
              <Input
                className="mt-2"
                id="table_label"
                name="table_label"
                placeholder="e.g. T3"
                required
                maxLength={20}
              />
            </div>
          )}
          {type === "delivery" && (
            <div>
              <Label htmlFor="address">Delivery address</Label>
              <Textarea
                className="mt-2"
                id="address"
                name="address"
                autoComplete="street-address"
                required
                minLength={5}
                maxLength={300}
              />
            </div>
          )}
          <div>
            <Label htmlFor="notes">
              Special requests <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="notes"
              name="notes"
              className="mt-2"
              placeholder="Allergies, preferences, or anything we should know"
              maxLength={500}
            />
          </div>
          <div className="border-y py-5">
            <p className="text-sm font-medium">Pay in cash</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Pay at the restaurant or on delivery. Online card payments are not available yet.
            </p>
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button className="h-11 w-full" disabled={busy}>
            {busy ? "Sending your order…" : "Place order"} <ArrowRight />
          </Button>
        </form>
        <aside>
          <h2 className="border-b pb-4 text-3xl">At your table</h2>
          {cart.items.map((i) => (
            <div key={i.productId} className="flex items-center justify-between gap-4 py-4 text-sm">
              <span className="flex items-center gap-3">
                <span className="size-12 shrink-0 overflow-hidden rounded-md">
                  <DishImage name={i.name} compact />
                </span>
                <span>
                  {i.name} × {i.quantity}
                </span>
              </span>
              <span className="shrink-0">{money(i.price * i.quantity)}</span>
            </div>
          ))}
          <div className="mt-4 flex justify-between border-t pt-5 font-semibold">
            <span>Total</span>
            <span>{money(cart.subtotal)}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
