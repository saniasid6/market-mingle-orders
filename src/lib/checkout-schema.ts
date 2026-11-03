import { z } from "zod";

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  phone: z.string().trim().regex(/^[0-9+\-\s()]{7,20}$/, "Please enter a valid phone number"),
  address: z.string().trim().min(5, "Please enter your delivery address").max(300),
  city: z.string().trim().min(2, "Please enter your city").max(80),
  postal_code: z.string().trim().max(20).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
