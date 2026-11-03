import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: OrdersPage,
});

const STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"] as const;
const PAYMENT = ["pending", "paid", "refunded"] as const;

function OrdersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const { data: orders, isLoading, error } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { status?: string; payment_status?: string } }) => {
      const { error } = await supabase.from("orders").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Order updated"); qc.invalidateQueries({ queryKey: ["admin", "orders"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const list = (orders ?? []).filter((o) => filter === "all" || o.status === filter);
  const revenue = (orders ?? []).filter((o) => o.payment_status === "paid").reduce((n, o) => n + Number(o.total), 0);

  return (
    <div className="py-6">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Orders" value={String(orders?.length ?? 0)} />
        <Stat label="Pending" value={String((orders ?? []).filter((o) => o.status === "pending").length)} />
        <Stat label="Paid revenue" value={formatPrice(revenue)} />
      </div>
      <div className="mt-8 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Orders</h1>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {isLoading && <p className="mt-6 text-muted-foreground">Loading orders…</p>}
      {error && <p className="mt-6 text-destructive">{(error as Error).message}</p>}
      {!isLoading && list.length === 0 && <p className="mt-6 text-muted-foreground">No orders yet. They'll appear here as soon as a customer checks out.</p>}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <tbody>
            {list.map((o) => (
              <Fragment key={o.id}>
                <tr className="border-b">
                  <td className="py-3 pr-3 font-medium">#{o.order_number}</td>
                  <td className="py-3 pr-3">{o.customer_name}<div className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</div></td>
                  <td className="py-3 pr-3">{formatPrice(Number(o.total))}</td>
                  <td className="py-3 pr-3"><Badge variant={o.payment_status === "paid" ? "default" : "secondary"} className="capitalize">{o.payment_status}</Badge></td>
                  <td className="py-3 pr-3 capitalize">{o.status}</td>
                  <td className="py-3 text-right"><Button size="sm" variant="ghost" onClick={() => setOpen(open === o.id ? null : o.id)}>{open === o.id ? "Hide" : "View"}</Button></td>
                </tr>
                {open === o.id && (
                  <tr className="border-b bg-card">
                    <td colSpan={6} className="p-4">
                      <div className="grid gap-6 md:grid-cols-2">
                        <div className="space-y-1">
                          <p className="font-medium">{o.customer_name}</p>
                          <p>{o.email} · {o.phone}</p>
                          <p>{o.address}, {o.city} {o.postal_code}</p>
                          {o.notes && <p className="text-muted-foreground">Note: {o.notes}</p>}
                          <p className="pt-2 text-muted-foreground">Payment method: {o.payment_method === "cod" ? "Cash on delivery" : "Card"}</p>
                        </div>
                        <div>
                          <ul className="space-y-1">
                            {o.order_items.map((i) => <li key={i.id} className="flex justify-between"><span>{i.product_name} × {i.quantity}</span><span>{formatPrice(Number(i.unit_price) * i.quantity)}</span></li>)}
                          </ul>
                          <p className="mt-2 flex justify-between border-t pt-2 text-muted-foreground"><span>Delivery</span><span>{formatPrice(Number(o.shipping))}</span></p>
                          <p className="flex justify-between font-semibold"><span>Total</span><span>{formatPrice(Number(o.total))}</span></p>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Select value={o.status} onValueChange={(v) => update.mutate({ id: o.id, patch: { status: v } })}>
                          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                          <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">Status: {s}</SelectItem>)}</SelectContent>
                        </Select>
                        <Select value={o.payment_status} onValueChange={(v) => update.mutate({ id: o.id, patch: { payment_status: v } })}>
                          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                          <SelectContent>{PAYMENT.map((s) => <SelectItem key={s} value={s} className="capitalize">Payment: {s}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-card p-4">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}
