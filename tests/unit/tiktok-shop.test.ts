import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { missingEnv, seal, shopConfig, signRequest, unseal } from "@/lib/tiktok-shop";
import { addDays, buildRequest, columnsFor, dateFromError, formatValue, lastFullWeek, pick, reportQuery } from "@/lib/tiktok-shop-reports";

describe("signRequest", () => {
  it("wraps path and sorted parameters in the secret, leaving out sign and access_token", () => {
    const expected = createHmac("sha256", "s3cret").update("s3cret/pathapp_keyktimestamp1s3cret").digest("hex");
    expect(signRequest("/path", { timestamp: "1", sign: "x", access_token: "y", app_key: "k" }, "s3cret")).toBe(expected);
  });
});

describe("token sealing", () => {
  it("round-trips and rejects another secret", () => {
    const sealed = seal("token-value", "a");
    expect(sealed).not.toContain("token-value");
    expect(unseal(sealed, "a")).toBe("token-value");
    expect(() => unseal(sealed, "b")).toThrow();
  });
});

describe("config", () => {
  it("names the variables still missing", () => {
    expect(missingEnv({ TIKTOK_SHOP_APP_KEY: "k" })).toEqual(["TIKTOK_SHOP_APP_SECRET", "TIKTOK_SHOP_SERVICE_ID"]);
    expect(shopConfig({})).toBeNull();
    const creator = { TIKTOK_CREATOR_APP_KEY: "ck", TIKTOK_CREATOR_APP_SECRET: "cs" };
    expect(missingEnv(creator)).toEqual([]);
    expect(shopConfig(creator)).toEqual({ appKey: "ck", appSecret: "cs", serviceId: "7725141017649661748" });
    expect(shopConfig({ ...creator, TIKTOK_SHOP_APP_KEY: "k" })).toBeNull();
    expect(shopConfig({ TIKTOK_SHOP_APP_KEY: "k", TIKTOK_SHOP_APP_SECRET: "s", TIKTOK_SHOP_SERVICE_ID: "i" })).toEqual({ appKey: "k", appSecret: "s", serviceId: "i" });
  });
});

describe("report requests", () => {
  const request = (input: Record<string, string>) => buildRequest(reportQuery.parse(input), "2026-12-29");

  it("asks for the days before today", () => {
    expect(request({ report: "shop", days: "7" }).params).toMatchObject({ start_date_ge: "2026-12-22", end_date_lt: "2026-12-29" });
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("uses affiliate accounts for LIVE, which has no all-accounts option", () => {
    expect(request({ report: "lives" }).params.account_type).toBe("AFFILIATE_ACCOUNTS");
    expect(request({ report: "videos" }).params.account_type).toBe("ALL");
  });

  it("asks keyword rankings for whole weeks", () => {
    expect(lastFullWeek("2026-12-27")).toEqual({ start: "2026-12-21", end: "2026-12-28" });
    expect(lastFullWeek("2026-12-26")).toEqual({ start: "2026-12-14", end: "2026-12-21" });
    expect(request({ report: "keywords", ranking: "HIGH_POTENTIAL", granularity: "DAY", latest: "2026-12-27", category: "1" }).params).toMatchObject({ granularity: "WEEK", start_date: "2026-12-21", end_date: "2026-12-28" });
  });

  it("reads the newest date out of a refused ranking request", () => {
    expect(dateFromError("latest available date is 2026-12-26", "2026-12-28")).toBe("2026-12-26");
    expect(dateFromError("permission denied", "2026-12-28")).toBeNull();
  });
});

describe("table values", () => {
  it("picks nested fields and formats them", () => {
    expect(pick({ a: { b: ["c"] } }, "a.b.0")).toBe("c");
    expect(formatValue({ amount: "1500000", currency: "IDR" }, "money").replace(/\s/g, " ")).toBe("Rp 1.500.000");
    expect(formatValue("0.0525", "percent")).toBe("5,25%");
    expect(formatValue(undefined, "number")).toBe("–");
    expect(columnsFor("keywords", [{ keyword: "x", search_volume_score: 1 }]).map((column) => column.label)).toEqual(["keyword", "search volume score"]);
  });
});
