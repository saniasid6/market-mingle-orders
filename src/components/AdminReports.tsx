import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ordersOptions } from "@/components/AdminOrders";
import { money } from "@/lib/restaurant";
export function AdminReports() {
  const { data = [], isLoading, error } = useQuery(ordersOptions);
  const [days, setDays] = useState(7);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  const orders = data.filter((o) => new Date(o.created_at) >= start);
  const paid = orders.filter((o) => o.payment_status === "paid");
  const revenue = paid.reduce((n, o) => n + o.total, 0);
  const daily = Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const rows = orders.filter((o) => new Date(o.created_at).toDateString() === d.toDateString());
    return {
      date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      orders: rows.length,
      revenue: rows.filter((o) => o.payment_status === "paid").reduce((n, o) => n + o.total, 0),
    };
  });
  const max = Math.max(1, ...daily.map((d) => d.revenue));
  function download() {
    const csv = [
      "Date,Orders,Paid revenue (Rs)",
      ...daily.map((d) => `"${d.date}",${d.orders},${d.revenue}`),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "restaurantos-sales.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">The bigger picture</p>
          <h1 className="mt-2 text-4xl">Sales & revenue</h1>
        </div>
        <Button variant="outline" disabled={isLoading || !!error} onClick={download}>
          <Download />
          Export report
        </Button>
      </div>
      <div className="mb-8 flex gap-2">
        {[7, 30].map((n) => (
          <Button variant={n === days ? "secondary" : "outline"} key={n} onClick={() => setDays(n)}>
            Last {n} days
          </Button>
        ))}
      </div>
      {isLoading ? (
        <p>Loading reports…</p>
      ) : error ? (
        <p className="text-destructive">Unable to load reports.</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Paid revenue", money(revenue)],
              ["Total orders", orders.length],
              ["Average paid order", money(paid.length ? revenue / paid.length : 0)],
            ].map(([label, value]) => (
              <div className="rounded-md border bg-card p-6" key={label}>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-3 font-display text-3xl text-primary">{value}</p>
              </div>
            ))}
          </div>
          <h2 className="mb-5 mt-10 text-3xl">Daily paid revenue</h2>
          <div className="space-y-3">
            {daily.map((d) => (
              <div
                key={d.date}
                className="grid grid-cols-[55px_1fr_100px] items-center gap-3 text-xs"
              >
                <span className="text-muted-foreground">{d.date}</span>
                <div className="h-6 bg-secondary">
                  <div
                    className="h-full bg-primary/75"
                    style={{ width: `${(d.revenue / max) * 100}%` }}
                  />
                </div>
                <span className="text-right">{money(d.revenue)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
