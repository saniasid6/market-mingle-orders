import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { friendlyAuthError, isLeakedPassword, newPasswordSchema } from "@/lib/auth-schema";
import { dishPhoto, photographedDishes } from "@/lib/menu-images";

describe("Sign-up password rules", () => {
  it("accepts a passphrase without digits", () =>
    expect(newPasswordSchema.safeParse("royal saffron lantern").success).toBe(true));
  it("accepts a password without letters", () =>
    expect(newPasswordSchema.safeParse("4829-1736-55").success).toBe(true));
  it("accepts the suggested example password", () =>
    expect(newPasswordSchema.safeParse("Saffron-Lantern-Velvet-47").success).toBe(true));
  it("rejects fewer than 8 characters", () =>
    expect(newPasswordSchema.safeParse("Ab1#xyz").success).toBe(false));
  it("rejects more than 72 characters", () =>
    expect(newPasswordSchema.safeParse("a".repeat(73)).success).toBe(false));
  it("explains the backend's leaked-password rejection", () =>
    expect(
      friendlyAuthError("Password is known to be weak and easy to guess, please choose a different one."),
    ).toMatch(/data leak/));
});

describe("Leaked password check", () => {
  const suffixOf = (p: string) => createHash("sha1").update(p).digest("hex").toUpperCase().slice(5);
  const respond = (body: string) => (async () => new Response(body)) as unknown as typeof fetch;
  it("flags a password present in the leak list", async () =>
    expect(await isLeakedPassword("Password123", respond(`${suffixOf("Password123")}:5000\n`))).toBe(true));
  it("passes a password absent from the leak list", async () =>
    expect(await isLeakedPassword("Saffron-Lantern-Velvet-47", respond("ABCDEF:3\n"))).toBe(false));
  it("ignores padding entries with a zero count", async () =>
    expect(await isLeakedPassword("x-unique-pass", respond(`${suffixOf("x-unique-pass")}:0\n`))).toBe(false));
  it("returns null when the check cannot run", async () =>
    expect(
      await isLeakedPassword("anything-123", (async () => {
        throw new Error("offline");
      }) as unknown as typeof fetch),
    ).toBeNull());
});

const MENU = [
  "Chicken Corn Soup", "Crispy Fish Bites", "Dahi Bhallay", "Chicken Karahi (Half)", "Daal Makhani",
  "Mutton Nihari", "Palak Paneer", "Beef Seekh Kabab (4 pcs)", "Chicken Tikka (2 pcs)", "Malai Boti",
  "Chicken Biryani", "Garlic Naan", "Roghni Naan", "Gulab Jamun (2 pcs)", "Kheer", "Doodh Patti Chai",
  "Mineral Water (1.5L)", "Mint Margarita",
];

describe("Menu photos", () => {
  it("every current dish has its own photo", () => {
    const photos = MENU.map(dishPhoto);
    expect(photos.every(Boolean)).toBe(true);
    expect(new Set(photos).size).toBe(MENU.length);
  });
  it("a dish without a verified photo gets no look-alike", () => {
    expect(dishPhoto("Paneer Tikka")).toBeUndefined();
    expect(dishPhoto("Margherita Pizza")).toBeUndefined();
  });
  it("lists exactly the photographed dishes", () => expect(photographedDishes).toHaveLength(18));
});
