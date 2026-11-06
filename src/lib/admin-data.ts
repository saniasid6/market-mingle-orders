import { supabase } from "@/integrations/supabase/client";
export type Section =
  "menu" | "categories" | "reservations" | "customers" | "staff" | "inventory" | "tables";
type Field = {
  key: string;
  label: string;
  type?: "number" | "email" | "datetime-local" | "date" | "checkbox";
  required?: boolean;
};
export const management: Record<
  Section,
  {
    title: string;
    table:
      | "menu_items"
      | "menu_categories"
      | "reservations"
      | "customers"
      | "staff"
      | "inventory_items"
      | "dining_tables";
    fields: Field[];
  }
> = {
  menu: {
    title: "Food menu",
    table: "menu_items",
    fields: [
      { key: "name", label: "Dish name", required: true },
      { key: "description", label: "Description" },
      { key: "price", label: "Price (Rs)", type: "number", required: true },
      { key: "prep_minutes", label: "Preparation (minutes)", type: "number" },
      { key: "category_id", label: "Category" },
      { key: "available", label: "Available", type: "checkbox" },
      { key: "is_veg", label: "Vegetarian", type: "checkbox" },
    ],
  },
  categories: {
    title: "Categories",
    table: "menu_categories",
    fields: [
      { key: "name", label: "Category name", required: true },
      { key: "sort_order", label: "Display order", type: "number" },
    ],
  },
  reservations: {
    title: "Reservations",
    table: "reservations",
    fields: [
      { key: "full_name", label: "Guest name", required: true },
      { key: "phone", label: "Phone", required: true },
      { key: "email", label: "Email", type: "email" },
      { key: "party_size", label: "Guests", type: "number", required: true },
      { key: "reserved_at", label: "Date and time", type: "datetime-local", required: true },
      { key: "table_id", label: "Dining table" },
      { key: "status", label: "Status" },
      { key: "notes", label: "Notes" },
    ],
  },
  customers: {
    title: "Guests",
    table: "customers",
    fields: [
      { key: "full_name", label: "Full name", required: true },
      { key: "phone", label: "Phone", required: true },
      { key: "email", label: "Email", type: "email" },
      { key: "notes", label: "Notes" },
    ],
  },
  staff: {
    title: "Our team",
    table: "staff",
    fields: [
      { key: "full_name", label: "Full name", required: true },
      { key: "role", label: "Position", required: true },
      { key: "phone", label: "Phone" },
      { key: "email", label: "Email", type: "email" },
      { key: "monthly_salary", label: "Monthly salary (Rs)", type: "number" },
      { key: "hired_on", label: "Hired on", type: "date", required: true },
      { key: "active", label: "Active", type: "checkbox" },
    ],
  },
  inventory: {
    title: "Inventory",
    table: "inventory_items",
    fields: [
      { key: "name", label: "Ingredient", required: true },
      { key: "unit", label: "Unit", required: true },
      { key: "quantity", label: "Quantity", type: "number", required: true },
      { key: "reorder_level", label: "Reorder level", type: "number" },
      { key: "cost_per_unit", label: "Unit cost (Rs)", type: "number" },
      { key: "supplier", label: "Supplier" },
    ],
  },
  tables: {
    title: "Dining tables",
    table: "dining_tables",
    fields: [
      { key: "label", label: "Table label", required: true },
      { key: "seats", label: "Seats", type: "number", required: true },
      { key: "area", label: "Area", required: true },
    ],
  },
};
export function isSection(value: string): value is Section {
  return value in management;
}
export type AdminRow = Record<string, unknown> & { id: string };
export async function saveRecord(section: Section, fd: FormData, id?: string) {
  const str = (k: string) => String(fd.get(k) ?? "").trim(),
    num = (k: string) => Number(fd.get(k) ?? 0),
    flag = (k: string) => fd.get(k) === "on";
  async function finish(result: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await result;
    if (error) throw new Error(error.message);
  }
  switch (section) {
    case "menu": {
      const values = {
        name: str("name"),
        description: str("description"),
        price: num("price"),
        prep_minutes: num("prep_minutes"),
        category_id: str("category_id") || null,
        available: flag("available"),
        is_veg: flag("is_veg"),
      };
      return finish(
        id
          ? supabase.from("menu_items").update(values).eq("id", id)
          : supabase.from("menu_items").insert(values),
      );
    }
    case "categories": {
      const values = { name: str("name"), sort_order: num("sort_order") };
      return finish(
        id
          ? supabase.from("menu_categories").update(values).eq("id", id)
          : supabase.from("menu_categories").insert(values),
      );
    }
    case "customers": {
      const values = {
        full_name: str("full_name"),
        phone: str("phone"),
        email: str("email"),
        notes: str("notes"),
      };
      return finish(
        id
          ? supabase.from("customers").update(values).eq("id", id)
          : supabase.from("customers").insert(values),
      );
    }
    case "reservations": {
      const values = {
        full_name: str("full_name"),
        phone: str("phone"),
        email: str("email"),
        notes: str("notes"),
        party_size: num("party_size"),
        reserved_at: new Date(str("reserved_at")).toISOString(),
        table_id: str("table_id") || null,
        status: str("status") || "pending",
      };
      return finish(
        id
          ? supabase.from("reservations").update(values).eq("id", id)
          : supabase.from("reservations").insert(values),
      );
    }
    case "staff": {
      const values = {
        full_name: str("full_name"),
        role: str("role"),
        phone: str("phone"),
        email: str("email"),
        monthly_salary: num("monthly_salary"),
        hired_on: str("hired_on"),
        active: flag("active"),
      };
      return finish(
        id
          ? supabase.from("staff").update(values).eq("id", id)
          : supabase.from("staff").insert(values),
      );
    }
    case "inventory": {
      const values = {
        name: str("name"),
        unit: str("unit"),
        quantity: num("quantity"),
        reorder_level: num("reorder_level"),
        cost_per_unit: num("cost_per_unit"),
        supplier: str("supplier"),
      };
      return finish(
        id
          ? supabase.from("inventory_items").update(values).eq("id", id)
          : supabase.from("inventory_items").insert(values),
      );
    }
    case "tables": {
      const values = { label: str("label"), seats: num("seats"), area: str("area") };
      return finish(
        id
          ? supabase.from("dining_tables").update(values).eq("id", id)
          : supabase.from("dining_tables").insert(values),
      );
    }
  }
}
