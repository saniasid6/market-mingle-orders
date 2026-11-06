import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Receipt, Clock3, CalendarDays, Wallet, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ordersOptions } from "@/components/AdminOrders";
import { money, pageHead } from "@/lib/restaurant";
export const Route = createFileRoute("/_authenticated/admin/")({
  head: () =>
    pageHead("Dashboard", "RestaurantOS daily sales, orders, reservations and service overview."),
  component: Dashboard,
});
function Dashboard() {
  const { data: orders = [], isLoading, error } = useQuery(ordersOptions);
  const { data: reservations = [] } = useQuery({
    queryKey: ["admin", "reservations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("reservations").select("*").order("reserved_at");
      if (error) throw error;
      return data ?? [];
    },
  });
  const today = orders.filter(
    (o) => new Date(o.created_at).toDateString() === new Date().toDateString(),
  );
  const pending = orders.filter((o) => ["new", "preparing"].includes(o.status));
  const future = reservations.filter(
    (r) =>
      new Date(r.reserved_at) >= new Date() &&
      !["cancelled", "completed", "no_show"].includes(r.status),
  );
  return (
    <>
      <div className="mb-9 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">The royal service</p>
          <h1 className="mt-2 text-4xl sm:text-5xl">Welcome back.</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
        <Button asChild>
          <Link to="/admin/$section" params={{ section: "kitchen" }}>
            <Crown />
            Open kitchen <ArrowUpRight />
          </Link>
        </Button>
      </div>
      {error && <p className="mb-6 text-destructive">Unable to load orders.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Today’s paid revenue",
            value: money(
              today.filter((o) => o.payment_status === "paid").reduce((n, o) => n + o.total, 0),
            ),
            icon: Wallet,
          },
          { label: "Today’s orders", value: today.length, icon: Receipt },
          { label: "Pending orders", value: pending.length, icon: Clock3 },
          { label: "Upcoming reservations", value: future.length, icon: CalendarDays },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-md border bg-card p-6">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">{label}</p>
              <Icon className="size-4 text-primary" />
            </div>
            <p className="mt-5 font-display text-3xl text-primary">{isLoading ? "—" : value}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 grid gap-10 xl:grid-cols-[1.5fr_1fr]">
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-3xl">Recent orders</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/$section" params={{ section: "orders" }}>
                View all <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="overflow-x-auto rounded-md border bg-card">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order / guest</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 7).map((o) => (
                  <tr key={o.id}>
                    <td>
                      <p className="font-medium">
                        #{o.order_number} · {o.customer_name}
                      </p>
                      <p className="mt-1 text-xs capitalize text-muted-foreground">
                        {o.order_type.replace("_", " ")}
                      </p>
                    </td>
                    <td>
                      <span className="rounded-sm border border-primary/25 bg-secondary/70 px-2 py-1 text-xs capitalize text-primary">
                        {o.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">{money(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!orders.length && !isLoading && (
              <p className="py-10 text-center text-sm text-muted-foreground">No orders yet.</p>
            )}
          </div>
        </section>
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-3xl">Expected guests</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/$section" params={{ section: "reservations" }}>
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="divide-y border-y">
            {future.slice(0, 5).map((r) => (
              <div key={r.id} className="py-5">
                <div className="flex justify-between gap-3">
                  <p className="font-medium">{r.full_name}</p>
                  <span className="text-xs text-primary">{r.party_size} guests</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {new Date(r.reserved_at).toLocaleString()} · {r.status}
                </p>
              </div>
            ))}
            {!future.length && (
              <p className="py-10 text-sm text-muted-foreground">No upcoming reservations.</p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
