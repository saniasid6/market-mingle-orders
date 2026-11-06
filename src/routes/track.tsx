import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { PackageCheck, Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { money, pageHead } from "@/lib/restaurant";
export const Route = createFileRoute("/track")({
  head: () =>
    pageHead(
      "Track your order",
      "Check the progress of your RestaurantOS order using your order number and phone.",
    ),
  component: Track,
});
function Track() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    order_number: number;
    status: string;
    total: number;
    payment_status: string;
  } | null>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    const fd = new FormData(e.currentTarget);
    try {
      const { data, error } = await supabase.rpc("track_order", {
        _order_number: Number(fd.get("number")),
        _phone: String(fd.get("phone")),
      });
      if (error) throw error;
      if (
        data &&
        typeof data === "object" &&
        !Array.isArray(data) &&
        typeof data["order_number"] === "number" &&
        typeof data["status"] === "string" &&
        typeof data["total"] === "number" &&
        typeof data["payment_status"] === "string"
      )
        setResult({
          order_number: data["order_number"],
          status: data["status"],
          total: data["total"],
          payment_status: data["payment_status"],
        });
      else setError("No order matches these details. Check the order number and phone.");
    } catch {
      setError("Unable to look up your order right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="page-wrap py-16">
      <div className="mx-auto max-w-xl">
        <p className="eyebrow">From our kitchen to you</p>
        <h1 className="mt-3 text-5xl">Something good is on its way.</h1>
        <form onSubmit={submit} className="mt-10 space-y-5">
          <div>
            <Label htmlFor="number">Order number</Label>
            <Input
              id="number"
              name="number"
              type="number"
              min={1}
              placeholder="e.g. 2001"
              required
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="phone">Phone used for your order</Label>
            <Input id="phone" name="phone" type="tel" required minLength={7} className="mt-2" />
          </div>
          <Button disabled={busy} className="w-full">
            <Search />
            {busy ? "Looking up your order…" : "Find my order"}
          </Button>
        </form>
        {error && (
          <p className="mt-5 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        {result && (
          <div className="mt-10 border-t pt-7">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl">Order #{result.order_number}</h2>
              <PackageCheck className="text-primary" />
            </div>
            <p className="mt-4 text-sm">
              {money(result.total)} · Payment: {result.payment_status}
            </p>
            {result.status === "cancelled" ? (
              <p className="mt-6 text-destructive">This order was cancelled.</p>
            ) : (
              <ol className="mt-7 space-y-4">
                {["new", "preparing", "ready", "completed"].map((s, i) => {
                  const active =
                    i <= ["new", "preparing", "ready", "completed"].indexOf(result.status);
                  return (
                    <li
                      className={`flex items-center gap-3 text-sm ${active ? "text-secondary-foreground" : "text-muted-foreground"}`}
                      key={s}
                    >
                      <span
                        className={`flex size-7 items-center justify-center rounded-full ${active ? "bg-secondary" : "bg-muted"}`}
                      >
                        {active ? <Check className="size-4" /> : i + 1}
                      </span>
                      {
                        [
                          "Order received",
                          "Preparing in the kitchen",
                          "Ready to serve",
                          "Completed",
                        ][i]
                      }
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
