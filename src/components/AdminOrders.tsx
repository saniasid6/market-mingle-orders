import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ChefHat, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/restaurant";
import type { Tables } from "@/integrations/supabase/types";
type FoodOrder = Tables<"food_orders"> & { food_order_items: Tables<"food_order_items">[] };
export const ordersOptions = {
  queryKey: ["admin", "food_orders"],
  queryFn: async () => {
    const orders: FoodOrder[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase
        .from("food_orders")
        .select("*, food_order_items(*)")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) throw error;
      orders.push(...(data ?? []));
      if (!data || data.length < pageSize) return orders;
    }
  },
  refetchInterval: 20000,
};
export function AdminOrders({ kitchen = false }: { kitchen?: boolean }) {
  const qc = useQueryClient();
  const { data = [], isLoading, error } = useQuery(ordersOptions);
  const [search, setSearch] = useState("");
  const update = useMutation({
    mutationFn: async ({ id, status, payment_status }: { id: string; status?: string; payment_status?: string }) => {
      const { data, error } = await supabase
        .from("food_orders")
        .update({ ...(status === undefined ? {} : { status }), ...(payment_status === undefined ? {} : { payment_status }), updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (saved) => {
      qc.setQueryData<FoodOrder[]>(ordersOptions.queryKey, (orders) =>
        orders?.map((order) => order.id === saved.id ? { ...order, ...saved } : order),
      );
      qc.invalidateQueries({ queryKey: ["admin", "food_orders"] });
      toast.success(saved.payment_status === "paid" ? "Order saved · marked paid" : "Order saved");
    },
    onError: () => toast.error("Unable to update order"),
  });
  const orders = data.filter(
    (o) =>
      (!kitchen || ["new", "preparing", "ready"].includes(o.status)) &&
      `${o.order_number} ${o.customer_name} ${o.status}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">{kitchen ? "Service in motion" : "Restaurant management"}</p>
          <h1 className="mt-2 text-4xl">{kitchen ? "The kitchen" : "Guest orders"}</h1>
        </div>
        <Button
          variant="outline"
          onClick={() => qc.invalidateQueries({ queryKey: ["admin", "food_orders"] })}
        >
          <RefreshCw />
          Refresh
        </Button>
      </div>
      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <Input
          aria-label="Search orders"
          className="pl-9"
          placeholder="Search guest, order or status…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {isLoading && <p className="py-10 text-muted-foreground">Loading orders…</p>}
      {error && <p className="text-destructive">Unable to load orders.</p>}
      <div className={kitchen ? "grid gap-5 md:grid-cols-2 xl:grid-cols-3" : "divide-y border-y"}>
        {orders.map((o) => (
          <article
            key={o.id}
            className={
              kitchen ? "rounded-md border bg-card p-5" : "flex flex-wrap items-center gap-5 py-5"
            }
          >
            <div className="min-w-48 flex-1">
              <p className="font-display text-2xl text-primary">
                #{o.order_number} · {o.customer_name}
              </p>
              <p className="mt-1 text-xs capitalize text-muted-foreground">
                {o.order_type.replace("_", " ")} {o.table_label && `· ${o.table_label}`} ·{" "}
                {new Date(o.created_at).toLocaleString()}
              </p>
              <p className="mt-3 text-sm leading-6">
                {o.food_order_items.map((i) => `${i.item_name} ×${i.quantity}`).join(", ")}
              </p>
              {o.notes && <p className="mt-2 text-sm text-primary">Note: {o.notes}</p>}
              {o.address && <p className="mt-2 text-xs text-muted-foreground">{o.address}</p>}
            </div>
            <div
              className={
                kitchen
                  ? "mt-5 flex items-center justify-between gap-3"
                  : "flex flex-wrap items-center gap-4"
              }
            >
              <span className="text-sm">
                {money(o.total)}
              </span>
              {!kitchen && (
                <label className="flex flex-col gap-1 text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                Payment
                <Select
                  value={o.payment_status.trim().toLowerCase()}
                  disabled={update.isPending}
                  onValueChange={(payment_status) => update.mutate({ id: o.id, payment_status })}
                >
                  <SelectTrigger aria-label={`Payment for order ${o.order_number}`} className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from(new Set(["paid", "unpaid", o.payment_status.trim().toLowerCase()])).map((status) => (
                      <SelectItem key={status} value={status} className="capitalize">{status}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                </label>
              )}
              {kitchen && <span className="text-xs text-muted-foreground">{o.payment_status}</span>}
              <label className="flex flex-col gap-1 text-[0.65rem] uppercase tracking-widest text-muted-foreground">
              Order status
              <Select
                value={o.status}
                disabled={update.isPending}
                onValueChange={(status) => update.mutate({ id: o.id, status })}
              >
                <SelectTrigger aria-label={`Status for order ${o.order_number}`} className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["new", "preparing", "ready", "completed", "cancelled"].map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              </label>
            </div>
          </article>
        ))}
      </div>
      {!isLoading && !error && !orders.length && (
        <div className="py-20 text-center text-muted-foreground">
          <ChefHat className="mx-auto mb-4 size-9" />
          <p>{kitchen ? "The kitchen is all caught up." : "No orders found."}</p>
        </div>
      )}
    </>
  );
}
