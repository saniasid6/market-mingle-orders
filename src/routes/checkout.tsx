import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { checkoutSchema } from "@/lib/checkout-schema";
import { formatPrice, shippingFor } from "@/lib/store";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Soulmate" },
      { name: "description", content: "Enter your delivery details to place your Soulmate order." },
      { property: "og:title", content: "Checkout — Soulmate" },
      { property: "og:description", content: "Place your Soulmate order." },
    ],
  }),
  component: CheckoutPage,
});

const FIELDS = [
  { name: "name", label: "Full name", required: true, autoComplete: "name" },
  { name: "email", label: "Email", required: true, type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone", required: true, type: "tel", autoComplete: "tel" },
  { name: "address", label: "Street address", required: true, autoComplete: "street-address" },
  { name: "city", label: "City", required: true, autoComplete: "address-level2" },
  { name: "postal_code", label: "Postal code (optional)", autoComplete: "postal-code" },
] as const;

function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [placed, setPlaced] = useState<{ order_number: number; total: number } | null>(null);
  const shipping = shippingFor(subtotal);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError("");
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const parsed = checkoutSchema.safeParse(values);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[String(issue.path[0])] ??= issue.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const { data, error } = await supabase.rpc("place_order", {
      _customer: parsed.data,
      _items: items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
    });
    setSubmitting(false);
    if (error) {
      setServerError(error.message || "We couldn't place your order. Please try again.");
      return;
    }
    setPlaced(data as { order_number: number; total: number });
    clear();
    qc.invalidateQueries({ queryKey: ["products"] });
  }

  if (placed)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-sm uppercase tracking-widest text-primary">Order received</p>
        <h1 className="mt-2 text-4xl font-semibold">Thank you — order #{placed.order_number}</h1>
        <p className="mt-4 text-muted-foreground">
          Your order has been recorded. Payment of {formatPrice(Number(placed.total))} is due in cash when it's delivered — nothing has been charged. We'll contact you to confirm delivery.
        </p>
        <Button asChild className="mt-8"><Link to="/">Continue shopping</Link></Button>
      </div>
    );

  if (items.length === 0)
    return (
      <div className="mx-auto max-w-6xl px-4 py-24 text-center">
        <h1 className="text-4xl font-semibold">Your cart is empty</h1>
        <Button asChild className="mt-6"><Link to="/">Continue shopping</Link></Button>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-semibold">Checkout</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {FIELDS.map((f) => (
            <div key={f.name}>
              <Label htmlFor={f.name}>{f.label}</Label>
              <Input id={f.name} name={f.name} type={"type" in f ? f.type : "text"} autoComplete={f.autoComplete} aria-invalid={!!errors[f.name]} className="mt-1" />
              {errors[f.name] && <p className="mt-1 text-sm text-destructive">{errors[f.name]}</p>}
            </div>
          ))}
          <div>
            <Label htmlFor="notes">Delivery notes (optional)</Label>
            <Textarea id="notes" name="notes" maxLength={500} className="mt-1" />
          </div>
          <div className="rounded-md border bg-card p-4">
            <p className="font-medium">Payment: Cash on delivery</p>
            <p className="text-sm text-muted-foreground">You pay when your order arrives. No card is charged.</p>
          </div>
          {serverError && <p className="text-sm text-destructive">{serverError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Placing order…" : `Place order · ${formatPrice(subtotal + shipping)}`}
          </Button>
        </form>
        <aside className="h-fit rounded-md bg-card p-6 shadow-sm">
          <ul className="space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-2"><span>{i.name} × {i.quantity}</span><span>{formatPrice(i.price * i.quantity)}</span></li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t pt-4 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span></div>
            <div className="flex justify-between pt-2 text-lg font-semibold"><span>Total</span><span>{formatPrice(subtotal + shipping)}</span></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
