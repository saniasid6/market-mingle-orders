import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Please enter your email address.")
  .max(255, "Email is too long.")
  .email("Please enter a valid email address.");

export const newPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Password must include a letter.")
  .regex(/[0-9]/, "Password must include a number.");

export function friendlyAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Incorrect email or password. Please try again.";
  if (m.includes("email not confirmed"))
    return "Please confirm your email first — check your inbox for the confirmation link.";
  if (m.includes("already registered") || m.includes("already exists"))
    return "An account with this email already exists. Please sign in instead.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("weak") || m.includes("pwned"))
    return "This password is too common — it appears on lists of leaked passwords, so it isn't allowed for your safety. Try a longer, unique password such as three random words with a number (e.g. Saffron-Lantern-Velvet-47).";
  return message || "Something went wrong. Please try again.";
}
