const one = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

/** 428800 -> "428,8 rb", 2874269469 -> "2,9 M". */
export function compact(n: number): string {
  if (n >= 1e9) return `${one(n / 1e9)} M`;
  if (n >= 1e6) return `${one(n / 1e6)} jt`;
  if (n >= 1e3) return `${one(n / 1e3)} rb`;
  return String(n);
}

export function rupiah(n: number): string {
  return n >= 1e6 ? `Rp ${compact(n)}` : `Rp ${n.toLocaleString("id-ID")}`;
}
