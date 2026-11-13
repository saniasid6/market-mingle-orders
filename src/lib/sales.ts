export const restaurantTimeZone = "Asia/Karachi";

export type SalesOrder = {
  payment_status: string;
  status: string;
  total: number | string;
  created_at: string;
};

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: restaurantTimeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function restaurantDay(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const parts = dayFormatter.formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function isPaidSale(order: SalesOrder): boolean {
  return order.payment_status.trim().toLowerCase() === "paid" &&
    !["cancelled", "canceled"].includes(order.status.trim().toLowerCase());
}

export function paidRevenue(orders: readonly SalesOrder[]): number {
  return orders.reduce((cents, order) => {
    const amount = Number(order.total);
    return cents + (isPaidSale(order) && Number.isFinite(amount) ? Math.round(amount * 100) : 0);
  }, 0) / 100;
}

export function salesReport<T extends SalesOrder>(orders: readonly T[], days: number, now = new Date()) {
  const today = restaurantDay(now);
  const first = new Date(`${today}T00:00:00Z`);
  first.setUTCDate(first.getUTCDate() - days + 1);
  const start = first.toISOString().slice(0, 10);
  const rows = orders.filter((order) => {
    const day = restaurantDay(order.created_at);
    return day >= start && day <= today && new Date(order.created_at).getTime() <= now.getTime();
  });
  const paid = rows.filter(isPaidSale);
  const daily = Array.from({ length: days }, (_, index) => {
    const date = new Date(first);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    const dayRows = rows.filter((order) => restaurantDay(order.created_at) === key);
    return {
      key,
      date: date.toLocaleDateString("en-PK", { month: "short", day: "numeric", timeZone: "UTC" }),
      orders: dayRows.length,
      revenue: paidRevenue(dayRows),
    };
  });
  return { orders: rows, paid, revenue: paidRevenue(rows), daily };
}