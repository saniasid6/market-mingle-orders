import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, type Product } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/admin/products")({
  component: ProductsAdmin,
});

const productSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  category: z.string().trim().min(2, "Category is required").max(40),
  price: z.coerce.number().min(0, "Price must be 0 or more").max(10_000_000),
  stock: z.coerce.number().int("Stock must be a whole number").min(0).max(100000),
  image_url: z.string().trim().max(500).refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "Use an https:// link or leave empty"),
  description: z.string().trim().max(2000),
});

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

function ProductsAdmin() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const { data: products, isLoading } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["products"] }).then(() => qc.invalidateQueries({ queryKey: ["admin", "products"] }));

  const toggle = useMutation({
    mutationFn: async (p: Product) => {
      const { error } = await supabase.from("products").update({ active: !p.active }).eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Product updated"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (p: Product) => {
      const { error } = await supabase.from("products").delete().eq("id", p.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Product deleted"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Products</h1>
        <Button onClick={() => setEditing("new")}>Add product</Button>
      </div>
      {isLoading && <p className="mt-6 text-muted-foreground">Loading…</p>}
      <ul className="mt-6 divide-y border-y">
        {(products ?? []).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-4 py-3">
            <img src={p.image_url || "/placeholder.svg"} alt="" width={56} height={56} className="h-14 w-14 rounded object-cover" />
            <div className="min-w-40 flex-1">
              <p className="font-medium">{p.name}</p>
              <p className="text-sm text-muted-foreground">{p.category} · {formatPrice(Number(p.price))} · {p.stock} in stock</p>
            </div>
            <Badge variant={p.active ? "default" : "secondary"}>{p.active ? "Visible" : "Hidden"}</Badge>
            <Button size="sm" variant="outline" onClick={() => toggle.mutate(p)}>{p.active ? "Hide" : "Show"}</Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(p)}>Edit</Button>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (confirm(`Delete ${p.name}? Past orders keep their details.`)) remove.mutate(p); }}>Delete</Button>
          </li>
        ))}
      </ul>
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing === "new" ? "Add product" : "Edit product"}</DialogTitle></DialogHeader>
          {editing !== null && <ProductForm product={editing === "new" ? null : editing} onDone={() => { setEditing(null); refresh(); }} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProductForm({ product, onDone }: { product: Product | null; onDone: () => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [active, setActive] = useState(product?.active ?? true);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = productSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
      return setErrors(errs);
    }
    setErrors({});
    setSaving(true);
    const row = { ...parsed.data, active };
    const { error } = product
      ? await supabase.from("products").update({ ...row, updated_at: new Date().toISOString() }).eq("id", product.id)
      : await supabase.from("products").insert({ ...row, slug: `${slugify(row.name)}-${Math.random().toString(36).slice(2, 6)}` });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(product ? "Product saved" : "Product added");
    onDone();
  }

  const field = (name: keyof z.infer<typeof productSchema>, label: string, props: Record<string, unknown> = {}) => (
    <div>
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={product ? String(product[name] ?? "") : ""} className="mt-1" {...props} />
      {errors[name] && <p className="mt-1 text-sm text-destructive">{errors[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      {field("name", "Name")}
      {field("category", "Category", { placeholder: "Kitchen, Dining, Living…" })}
      <div className="grid grid-cols-2 gap-3">
        {field("price", "Price (Rs)", { type: "number", min: 0, step: "1" })}
        {field("stock", "Stock", { type: "number", min: 0, step: "1" })}
      </div>
      {field("image_url", "Image link", { placeholder: "https://…" })}
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" defaultValue={product?.description ?? ""} className="mt-1" rows={4} />
      </div>
      <div className="flex items-center gap-2"><Switch id="active" checked={active} onCheckedChange={setActive} /><Label htmlFor="active">Visible in shop</Label></div>
      <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
    </form>
  );
}
