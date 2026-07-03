// Indian-locale formatting helpers for the dashboard.

export function inr(n: number, compact = true): string {
  if (compact) {
    if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
    if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
    if (Math.abs(n) >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`;
  }
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function num(n: number): string {
  return n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

export function pct(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`;
}
