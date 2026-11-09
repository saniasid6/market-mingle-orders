import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Please enter your email address.")
  .max(255, "Email is too long.")
  .email("Please enter a valid email address.");

/**
 * Password rules shared by the sign-up form and the account system.
 * The account system itself requires at least 6 characters and rejects
 * passwords found in known data leaks. The form asks for 8+ characters
 * (a little stricter) and runs the same leaked-password check before
 * sending, so any password the form accepts is also accepted by the backend.
 * No forced digits or symbols: long passphrases are valid.
 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Password must be ${PASSWORD_MAX} characters or fewer.`)
  .refine((p) => p.trim().length > 0, "Password cannot be only spaces.");

export const LEAKED_PASSWORD_MESSAGE =
  "This password has appeared in a known data leak, so it can't be used. Try a longer, unique password such as three random words with a number (e.g. Saffron-Lantern-Velvet-47).";

/**
 * Checks the password against the Have I Been Pwned list — the same list the
 * account system uses — via k-anonymity: only the first 5 characters of the
 * SHA-1 hash leave the browser. Returns null if the check could not run; the
 * backend still enforces the rule in that case.
 */
export async function isLeakedPassword(
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean | null> {
  try {
    const bytes = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
    const hash = Array.from(new Uint8Array(bytes))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
    const res = await fetchImpl(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
    });
    if (!res.ok) return null;
    const suffix = hash.slice(5);
    return (await res.text())
      .split("\n")
      .some((line) => {
        const [s, count] = line.trim().split(":");
        return s === suffix && Number(count) > 0;
      });
  } catch {
    return null;
  }
}

export function friendlyAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Incorrect email or password. Please try again.";
  if (m.includes("email not confirmed"))
    return "Please confirm your email first — check your inbox (and spam folder) for the confirmation link.";
  if (m.includes("already registered") || m.includes("already exists"))
    return "An account with this email already exists. Please sign in instead.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("known to be weak") || m.includes("pwned")) return LEAKED_PASSWORD_MESSAGE;
  if (m.includes("should be at least"))
    return `Password must be at least ${PASSWORD_MIN} characters.`;
  if (m.includes("email address is not allowed") || (m.includes("email address") && m.includes("invalid")))
    return "This email address can't receive mail. Please use a real email address you can open.";
  if (m.includes("same password") || m.includes("different from the old"))
    return "Your new password must be different from your current one.";
  return message || "Something went wrong. Please try again.";
}
