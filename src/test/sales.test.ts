import { describe, expect, it } from "vitest";
import { paidRevenue, restaurantDay, salesReport, type SalesOrder } from "@/lib/sales";

const now = new Date("2026-11-13T20:17:00Z");
const order = (changes: Partial<SalesOrder> = {}): SalesOrder => ({
  payment_status: "paid", status: "completed", total: 1250,
  created_at: "2026-11-13T19:15:00Z", ...changes,
});

describe("Restaurant paid revenue", () => {
  it("sums real numeric and numeric-string totals", () => {
    expect(paidRevenue([order(), order({ total: "525.50" })])).toBe(1775.5);
  });
  it("counts only Paid, not Unpaid or Pending", () => {
    expect(paidRevenue([order({ payment_status: " Paid " }), order({ payment_status: "unpaid" }), order({ payment_status: "pending" })])).toBe(1250);
  });
  it("excludes cancelled paid orders", () => {
    expect(paidRevenue([order({ status: "Cancelled" }), order({ status: "canceled" })])).toBe(0);
  });
  it("uses the restaurant date instead of the browser or UTC date", () => {
    expect(restaurantDay("2026-11-13T19:15:00Z")).toBe("2026-11-14");
    expect(salesReport([order(), order({ created_at: "2026-11-13T18:59:00Z" })], 1, now).revenue).toBe(1250);
  });
  it("uses created_at, including only the last seven restaurant days", () => {
    expect(salesReport([order({ created_at: "2026-11-07T19:00:00Z" }), order({ created_at: "2026-11-07T18:59:59Z" })], 7, now).revenue).toBe(1250);
  });
  it("uses created_at, including only the last thirty restaurant days", () => {
    expect(salesReport([order({ created_at: "2026-10-15T19:00:00Z" }), order({ created_at: "2026-10-15T18:59:59Z" })], 30, now).revenue).toBe(1250);
  });
  it("updates revenue when an unpaid order becomes paid", () => {
    const rows = [order({ payment_status: "unpaid" })];
    expect(salesReport(rows, 1, now).revenue).toBe(0);
    rows[0] = order({ payment_status: "paid" });
    expect(salesReport(rows, 1, now).revenue).toBe(1250);
  });
  it("excludes future orders and reconciles daily and period totals", () => {
    const report = salesReport([order(), order({ created_at: "2026-11-13T21:00:00Z" }), order({ created_at: "2026-11-12T19:15:00Z", total: 500 })], 7, now);
    expect(report.revenue).toBe(1750);
    expect(report.daily.reduce((total, day) => total + day.revenue, 0)).toBe(1750);
  });
});