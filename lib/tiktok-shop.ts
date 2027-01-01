// Server-only client for the TikTok Shop Open API: request signing, seller tokens and GET calls.
// Docs: partner.tiktokshop.com/docv2 ("Sign your API request", "Authorization overview").
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

export const API_HOST = "https://open-api.tiktokglobalshop.com";
export const TOKEN_URL = "https://auth.tiktok-shops.com/api/v2/token";
export const AUTHORIZE_URL = "https://services.tiktokshop.com/open/authorize";

const ENV_NAMES = ["TIKTOK_SHOP_APP_KEY", "TIKTOK_SHOP_APP_SECRET", "TIKTOK_SHOP_SERVICE_ID"] as const;

export type AppKeys = { appKey: string; appSecret: string };
export type ShopConfig = AppKeys & { serviceId: string };

/** Public id of the "PicnicClub Riset" app, which both creators and sellers can authorize. */
export const SHARED_SERVICE_ID = "7725141017649661748";

// Without keys of its own, the shop connection uses the creator app's.
function sharedConfig(env: Record<string, string | undefined>): ShopConfig | null {
  const appKey = env.TIKTOK_CREATOR_APP_KEY?.trim();
  const appSecret = env.TIKTOK_CREATOR_APP_SECRET?.trim();
  if (!appKey || !appSecret || ENV_NAMES.some((name) => env[name]?.trim())) return null;
  return { appKey, appSecret, serviceId: SHARED_SERVICE_ID };
}

/** An app has one Redirect URL, so the creator callback passes on answers whose state starts with this. */
export const SHOP_STATE_PREFIX = "toko-";

export function missingEnv(env: Record<string, string | undefined> = process.env): string[] {
  if (sharedConfig(env)) return [];
  return ENV_NAMES.filter((name) => !env[name]?.trim());
}

export function shopConfig(env: Record<string, string | undefined> = process.env): ShopConfig | null {
  const shared = sharedConfig(env);
  if (shared) return shared;
  if (missingEnv(env).length) return null;
  return { appKey: env.TIKTOK_SHOP_APP_KEY!.trim(), appSecret: env.TIKTOK_SHOP_APP_SECRET!.trim(), serviceId: env.TIKTOK_SHOP_SERVICE_ID!.trim() };
}

// secret + path + sorted key/value pairs + body + secret, signed with HMAC-SHA256.
export function signRequest(path: string, query: Record<string, string>, secret: string, body = "") {
  const pairs = Object.keys(query).filter((key) => key !== "sign" && key !== "access_token").sort().map((key) => key + query[key]).join("");
  return createHmac("sha256", secret).update(`${secret}${path}${pairs}${body}${secret}`).digest("hex");
}

const sealingKey = (secret: string) => createHash("sha256").update(`tiktok-shop-tokens:${secret}`).digest();

export function seal(value: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sealingKey(secret), iv);
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

export function unseal(sealed: string, secret: string) {
  const raw = Buffer.from(sealed, "base64");
  const decipher = createDecipheriv("aes-256-gcm", sealingKey(secret), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

export class ShopApiError extends Error {
  constructor(public code: number, message: string) {
    super(message);
  }
}

type Envelope = { code?: number; message?: string; data?: unknown };

async function envelope(url: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(30_000) });
  const body = (await response.json().catch(() => null)) as Envelope | null;
  if (!body || typeof body.code !== "number") throw new ShopApiError(response.status, `TikTok menjawab HTTP ${response.status} tanpa data.`);
  if (body.code !== 0) throw new ShopApiError(body.code, body.message || "TikTok menolak permintaan.");
  return body.data;
}

export type TokenData = {
  access_token: string;
  access_token_expire_in: number;
  refresh_token: string;
  refresh_token_expire_in: number;
  seller_name?: string;
  seller_base_region?: string;
  user_type?: number;
  granted_scopes?: string[];
};

// The token endpoints take the app secret in the URL, so never log these URLs.
export async function fetchToken(config: AppKeys, grant: { authCode: string } | { refreshToken: string }) {
  const refresh = "refreshToken" in grant;
  const query = new URLSearchParams({
    app_key: config.appKey,
    app_secret: config.appSecret,
    ...(refresh ? { refresh_token: grant.refreshToken, grant_type: "refresh_token" } : { auth_code: grant.authCode, grant_type: "authorized_code" }),
  });
  return (await envelope(`${TOKEN_URL}/${refresh ? "refresh" : "get"}?${query}`)) as TokenData;
}

// A signed POST: the body is part of the signature, so the signed text and the sent text must be the same.
export async function shopPost(config: AppKeys, accessToken: string, path: string, params: Record<string, string>, payload: unknown) {
  const body = JSON.stringify(payload);
  const query: Record<string, string> = { ...params, app_key: config.appKey, timestamp: String(Math.floor(Date.now() / 1000)) };
  query.sign = signRequest(path, query, config.appSecret, body);
  return envelope(`${API_HOST}${path}?${new URLSearchParams(query)}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-tts-access-token": accessToken },
    body,
  });
}

export async function shopGet(config: ShopConfig, accessToken: string, path: string, params: Record<string, string> = {}) {
  const query: Record<string, string> = { ...params, app_key: config.appKey, timestamp: String(Math.floor(Date.now() / 1000)) };
  query.sign = signRequest(path, query, config.appSecret);
  return envelope(`${API_HOST}${path}?${new URLSearchParams(query)}`, {
    headers: { "content-type": "application/json", "x-tts-access-token": accessToken },
  });
}
