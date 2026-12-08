/**
 * The agency's price suggestion for a creator's TikTok video:
 * a production fee + a little for reach + a share of the creator's total sales of the last 30 days.
 * Calibrated on one real rate card (Rp3 juta at about Rp860 juta GMV); excludes the agency fee.
 */
export const BASE_FEE = 150_000;
export const PER_VIEW = 50;
export const GMV_SHARE = 0.0033;

const floorTo = (value: number, step: number) => Math.floor(value / step) * step;

export function ratePrice(medianViews: number, gmv: number) {
  const reach = medianViews * PER_VIEW;
  const sales = gmv * GMV_SHARE;
  const total = BASE_FEE + reach + sales;
  return { reach, sales, total, price: floorTo(total, total >= 1_000_000 ? 250_000 : 50_000) };
}

export function ratePackages(price: number) {
  const bundle = (factor: number) => floorTo(price * factor, price * factor >= 5_000_000 ? 250_000 : 50_000);
  return { two: bundle(1.85), four: bundle(2.85), revisions: floorTo(price * 0.2, 50_000) };
}
