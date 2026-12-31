import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { creatorAuthorizeUrl, creatorConfig, creatorTokenProblem, CREATOR_SEARCH_SCOPE, missingCreatorEnv } from "@/lib/tiktok-creator";
import { GET as callback } from "@/app/api/superadmin/tiktok-creator/callback/route";
import { unseal, type TokenData } from "@/lib/tiktok-shop";

const upsert = vi.fn(async (_row: Record<string, unknown>) => ({ error: null }));
const fetchToken = vi.fn();

vi.mock("@/lib/tiktok-shop", async (load) => ({ ...(await load<object>()), fetchToken: (...args: unknown[]) => fetchToken(...args) }));
vi.mock("@/lib/tiktok-shop-server", async (load) => ({ ...(await load<object>()), requireAdmin: async () => ({ supabase: { from: () => ({ upsert }) } }) }));

const token: TokenData = { access_token: "akses", access_token_expire_in: 2_000_000_000, refresh_token: "segar", refresh_token_expire_in: 2_100_000_000, user_type: 1, seller_name: "Kreator Uji", granted_scopes: [CREATOR_SEARCH_SCOPE] };

async function open(query: string, cookie = "tts_creator_state=abc") {
  const response = await callback(new NextRequest(`https://picnicclub.id/api/superadmin/tiktok-creator/callback?${query}`, { headers: { cookie } }));
  return new URL(response.headers.get("location")!).searchParams.get("kreator");
}

beforeEach(() => {
  vi.stubEnv("TIKTOK_CREATOR_APP_KEY", "kunci");
  vi.stubEnv("TIKTOK_CREATOR_APP_SECRET", "rahasia");
  upsert.mockClear();
  fetchToken.mockReset().mockResolvedValue(token);
});

describe("creator authorization", () => {
  it("needs both keys", () => {
    expect(missingCreatorEnv({ TIKTOK_CREATOR_APP_KEY: "a" })).toEqual(["TIKTOK_CREATOR_APP_SECRET"]);
    expect(creatorConfig({})).toBeNull();
  });

  it("builds the consent page address", () => {
    expect(creatorAuthorizeUrl("kunci", "abc")).toBe("https://shop.tiktok.com/alliance/creator/auth?app_key=kunci&state=abc");
  });

  it("accepts only a creator who allowed the product search", () => {
    expect(creatorTokenProblem(token)).toBeNull();
    expect(creatorTokenProblem({ ...token, user_type: 0 })).toBe("bukan-kreator");
    expect(creatorTokenProblem({ ...token, granted_scopes: [] })).toBe("izin-kurang");
  });
});

describe("creator callback", () => {
  it("saves the encrypted tokens", async () => {
    expect(await open("code=kode&state=abc")).toBe("tersambung");
    const row = upsert.mock.calls[0][0];
    expect(row).toMatchObject({ id: true, account_name: "Kreator Uji" });
    expect(row.tokens).not.toContain("akses");
    expect(JSON.parse(unseal(row.tokens as string, "rahasia"))).toEqual({ access: "akses", refresh: "segar" });
  });

  it("does not spend a code when the state does not match", async () => {
    expect(await open("code=kode&state=lain")).toBe("kedaluwarsa");
    expect(await open("code=kode&state=abc", "")).toBe("kedaluwarsa");
    expect(fetchToken).not.toHaveBeenCalled();
  });

  it("saves nothing for a seller account or a refused consent", async () => {
    fetchToken.mockResolvedValue({ ...token, user_type: 0 });
    expect(await open("code=kode&state=abc")).toBe("bukan-kreator");
    expect(await open("state=abc")).toBe("ditolak");
    expect(upsert).not.toHaveBeenCalled();
  });
});
