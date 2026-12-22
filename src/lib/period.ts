/** The month `by` months after `period` (before it, when negative). */
export function shiftPeriod(period: string, by: number): string {
  const [year, month] = period.split("-").map(Number);
  return usagePeriod(new Date(Date.UTC(year, month - 1 + by, 1)));
}

/** Billing/usage month in UTC as `YYYY-MM`. */
export function usagePeriod(date: Date = new Date()): string {
  return date.toISOString().slice(0, 7);
}
