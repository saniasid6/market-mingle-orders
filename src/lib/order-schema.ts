import { z } from "zod";
export const orderSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{7,20}$/),
    order_type: z.enum(["dine_in", "takeaway", "delivery"]),
    table_label: z.string().max(20),
    address: z.string().max(300),
    notes: z.string().max(500),
  })
  .superRefine((data, ctx) => {
    if (data.order_type === "dine_in" && !data.table_label.trim())
      ctx.addIssue({ code: "custom", path: ["table_label"], message: "Enter your table number" });
    if (data.order_type === "delivery" && data.address.trim().length < 5)
      ctx.addIssue({ code: "custom", path: ["address"], message: "Enter your delivery address" });
  });
