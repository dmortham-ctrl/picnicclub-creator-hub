// Safe to use in the browser: no server code here.

export type SalesPoint = { day: string; sold: number };

/** Units added per recorded day. A gap in the record spreads nothing: the point covers the days since the last one. */
export function additions(history: SalesPoint[] | null): number[] {
  const points = history ?? [];
  return points.slice(1).map((point, index) => Math.max(0, point.sold - points[index].sold));
}

/** SVG polyline points for a small chart; empty when there is no line to draw yet. */
export function sparkline(values: number[], width: number, height: number): string {
  if (values.length < 2) return "";
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  return values
    .map((value, index) => `${((index / (values.length - 1)) * width).toFixed(1)},${(height - 2 - ((value - min) / range) * (height - 4)).toFixed(1)}`)
    .join(" ");
}
