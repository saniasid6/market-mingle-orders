import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: OrdersPage,
});

const STATUSES = ["new", "preparing", "ready", "completed", "cancelled"] as const;
const rs = (n: number) => `Rs ${Number(n).toLocaleString("en-PK")}`;

function OrdersPage() {
  const qc = useQueryClient();
  const { data: orders, isLoading, error } = useQuery({
    queryKey: ["admin", "food_orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("food_orders").select("*, food_order_items(*)").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("food_orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Order updated"); qc.invalidateQueries({ queryKey: ["admin", "food_orders"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const paid = (orders ?? []).filter((o) => o.payment_status === "paid").reduce((n, o) => n + Number(o.total), 0);

  return (
    <div className="py-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-md border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">Orders</p><p className="text-xl font-semibold">{orders?.length ?? 0}</p></div>
        <div className="rounded-md border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">Paid revenue</p><p className="text-xl font-semibold">{rs(paid)}</p></div>
      </div>
      <h1 className="mt-8 text-3xl font-semibold">Orders</h1>
      {isLoading && <p className="mt-4 text-muted-foreground">Loading…</p>}
      {error && <p className="mt-4 text-destructive">{(error as Error).message}</p>}
      <ul className="mt-4 divide-y border-y">
        {(orders ?? []).map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
            <div className="min-w-48 flex-1">
              <p className="font-medium">#{o.order_number} · {o.customer_name} <span className="text-muted-foreground">({o.order_type.replace("_", " ")})</span></p>
              <p className="text-muted-foreground">{o.food_order_items.map((i) => `${i.item_name} ×${i.quantity}`).join(", ")}</p>
            </div>
            <span>{rs(Number(o.total))} · {o.payment_status}</span>
            <Select value={o.status} onValueChange={(v) => update.mutate({ id: o.id, status: v })}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
            </Select>
          </li>
        ))}
      </ul>
    </div>
  );
}
