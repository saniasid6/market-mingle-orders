import { describe, it, expect } from "vitest";
import { orderSchema } from "@/lib/order-schema";
import { clampQuantity } from "@/lib/cart";
const input = {
  name: "Test Guest",
  phone: "03001234567",
  order_type: "takeaway",
  table_label: "",
  address: "",
  notes: "",
};
describe("Restaurant ordering rules", () => {
  it("requires a guest name", () =>
    expect(orderSchema.safeParse({ ...input, name: "" }).success).toBe(false));
  it("requires a valid phone", () =>
    expect(orderSchema.safeParse({ ...input, phone: "abc" }).success).toBe(false));
  it("requires a table for dine in", () =>
    expect(orderSchema.safeParse({ ...input, order_type: "dine_in" }).success).toBe(false));
  it("requires an address for delivery", () =>
    expect(orderSchema.safeParse({ ...input, order_type: "delivery" }).success).toBe(false));
  it("accepts guest takeaway", () => expect(orderSchema.safeParse(input).success).toBe(true));
  it("limits an item to the database maximum of 50", () => expect(clampQuantity(60, 99)).toBe(50));
});
