import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Search, ClipboardList, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { management, saveRecord, type Section, type AdminRow } from "@/lib/admin-data";
import { money } from "@/lib/restaurant";
export function AdminManager({ section }: { section: Section }) {
  const config = management[section];
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AdminRow | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<AdminRow | null>(null);
  const {
    data = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin", config.table],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(config.table)
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as AdminRow[];
    },
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["admin", "menu_categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_categories")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data ?? [];
    },
    enabled: section === "menu",
  });
  const { data: tables = [] } = useQuery({
    queryKey: ["admin", "dining_tables"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dining_tables").select("*");
      if (error) throw error;
      return data ?? [];
    },
    enabled: section === "reservations",
  });
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await saveRecord(section, fd, editing?.id);
      toast.success("Saved successfully");
      await qc.invalidateQueries({ queryKey: ["admin", config.table] });
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      const { error } = await supabase.from(config.table).delete().eq("id", deleting.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["admin", config.table] });
      toast.success("Record deleted");
      setDeleting(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to delete");
    } finally {
      setBusy(false);
    }
  }
  const columns = config.fields.slice(0, section === "inventory" ? 6 : 5);
  const filtered = data.filter((row) =>
    Object.values(row).some((v) => String(v).toLowerCase().includes(search.toLowerCase())),
  );
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Restaurant management</p>
          <h1 className="mt-2 text-4xl">{config.title}</h1>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus />
          Add {section === "menu" ? "dish" : "record"}
        </Button>
      </div>
      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <Input
          aria-label={`Search ${config.title}`}
          className="pl-9"
          placeholder={`Search ${config.title.toLowerCase()}…`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {isLoading && (
        <p className="py-10 text-muted-foreground">Loading {config.title.toLowerCase()}…</p>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          Unable to load records. Please try again.
        </p>
      )}
      {!isLoading && !error && (
        <div className="overflow-x-auto rounded-md border bg-card">
          <table className="admin-table">
            <thead>
              <tr>
                {columns.map((f) => (
                  <th key={f.key}>{f.label}</th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  {columns.map((f) => {
                    let v = row[f.key];
                    if (f.key === "category_id")
                      v = categories.find((c) => c.id === v)?.name ?? "Uncategorized";
                    if (f.key === "reserved_at") v = new Date(String(v)).toLocaleString();
                    if (
                      f.key === "monthly_salary" ||
                      f.key === "price" ||
                      f.key === "cost_per_unit"
                    )
                      v = money(Number(v));
                    return (
                      <td key={f.key} className="max-w-64">
                        <span
                          className={f.key === "name" || f.key === "full_name" ? "font-medium" : ""}
                        >
                          {typeof v === "boolean" ? (v ? "Yes" : "No") : String(v ?? "—")}
                        </span>
                        {section === "inventory" &&
                          f.key === "quantity" &&
                          Number(row["quantity"]) <= Number(row["reorder_level"]) && (
                            <span className="ml-2 text-xs text-destructive">Low stock</span>
                          )}
                      </td>
                    );
                  })}
                  <td>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${row["name"] ?? row["full_name"] ?? row["label"]}`}
                        onClick={() => {
                          setEditing(row);
                          setOpen(true);
                        }}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${row["name"] ?? row["full_name"] ?? row["label"]}`}
                        onClick={() => setDeleting(row)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <div className="py-16 text-center text-muted-foreground">
              <ClipboardList className="mx-auto mb-4 size-8" />
              <p>No records found.</p>
            </div>
          )}
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-3xl">
              {editing ? "Edit" : "Add"} {section === "menu" ? "dish" : config.title.toLowerCase()}
            </DialogTitle>
            <DialogDescription>RestaurantOS management</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            {config.fields.map((f) => {
              const value = editing?.[f.key];
              if (f.type === "checkbox")
                return (
                  <Label key={f.key} className="flex gap-3">
                    <input
                      name={f.key}
                      type="checkbox"
                      defaultChecked={
                        editing ? Boolean(value) : f.key === "available" || f.key === "active"
                      }
                      className="accent-primary"
                    />
                    {f.label}
                  </Label>
                );
              const choices =
                f.key === "category_id"
                  ? categories.map((c) => ({ id: c.id, label: c.name }))
                  : f.key === "table_id"
                    ? tables.map((t) => ({ id: t.id, label: `${t.label} · ${t.seats} seats` }))
                    : f.key === "status"
                      ? ["pending", "confirmed", "seated", "completed", "cancelled", "no_show"].map(
                          (s) => ({ id: s, label: s.replace("_", " ") }),
                        )
                      : null;
              let defaultValue = String(value ?? (f.type === "number" ? "0" : ""));
              if (f.key === "hired_on" && !value)
                defaultValue = new Date().toISOString().slice(0, 10);
              if (f.type === "datetime-local" && value) {
                const d = new Date(String(value));
                defaultValue = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
                  .toISOString()
                  .slice(0, 16);
              }
              return (
                <div key={f.key}>
                  <Label htmlFor={f.key}>{f.label}</Label>
                  {choices ? (
                    <select
                      id={f.key}
                      name={f.key}
                      defaultValue={defaultValue}
                      className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm"
                    >
                      <option value="">{f.key === "status" ? "Pending" : "Unassigned"}</option>
                      {choices.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id={f.key}
                      name={f.key}
                      type={f.type ?? "text"}
                      defaultValue={defaultValue}
                      min={f.key === "party_size" || f.key === "seats" ? 1 : 0}
                      max={f.key === "party_size" ? 30 : undefined}
                      step={f.type === "number" ? "any" : undefined}
                      required={f.required}
                      className="mt-2"
                    />
                  )}
                </div>
              );
            })}
            <Button disabled={busy} className="w-full">
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleting}
        onOpenChange={(v) => {
          if (!v) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-3xl">Delete this record?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Existing orders keep their recorded dish names and
              prices.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDeleting(null)}>
              <X />
              Cancel
            </Button>
            <Button variant="destructive" disabled={busy} onClick={remove}>
              <Trash2 />
              {busy ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
