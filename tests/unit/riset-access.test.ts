import { describe, expect, it } from "vitest";
import { bioHasLink, parseEmbedBio, parseProfileLink, parseTikTokHandle } from "@/lib/riset-access";

describe("parseTikTokHandle", () => {
  it("reads names and profile links", () => {
    expect(parseTikTokHandle("@Daniel.Wijaya")).toBe("daniel.wijaya");
    expect(parseTikTokHandle("  intronik ")).toBe("intronik");
    expect(parseTikTokHandle("https://www.tiktok.com/@picnicclub.id?lang=id")).toBe("picnicclub.id");
  });
  it("rejects what cannot be a username", () => {
    expect(parseTikTokHandle("")).toBeNull();
    expect(parseTikTokHandle("a")).toBeNull();
    expect(parseTikTokHandle("dua kata")).toBeNull();
    expect(parseTikTokHandle("a..b")).toBeNull();
    expect(parseTikTokHandle("x".repeat(30))).toBeNull();
  });
});

describe("bioHasLink", () => {
  it("accepts the address in the usual forms", () => {
    expect(bioHasLink("Link belanja: picnicclub.id/@bob", ["bob"])).toBe(true);
    expect(bioHasLink("picnicclub.id/bob", ["bob"])).toBe(true);
    expect(bioHasLink("cek https://www.picnicclub.id/@Bob.", ["bob"])).toBe(true);
    expect(bioHasLink("PICNICCLUB.ID/@bob\nIG: bob", ["bob"])).toBe(true);
  });
  it("matches the whole username only", () => {
    expect(bioHasLink("picnicclub.id/@bobby", ["bob"])).toBe(false);
    expect(bioHasLink("picnicclub.id/@bob.store", ["bob"])).toBe(false);
    expect(bioHasLink("picnicclub.id/@bob_2", ["bob"])).toBe(false);
    expect(bioHasLink("notpicnicclub.id/@bob", ["bob"])).toBe(false);
  });
  it("needs the member's own username and the Picnic Club address", () => {
    expect(bioHasLink("picnicclub.id/@alice", ["bob"])).toBe(false);
    expect(bioHasLink("linktr.ee/bob", ["bob"])).toBe(false);
    expect(bioHasLink("picnicclub.id/@alice", ["bob", "alice"])).toBe(true);
    expect(bioHasLink("picnicclub.id/@bob", [])).toBe(false);
  });
});

describe("parseEmbedBio", () => {
  const page = (state: unknown) => `<html><script id="__FRONTITY_CONNECT_STATE__" type="application/json">${JSON.stringify(state)}</script></html>`;
  it("returns the bio of the profile", () => {
    const html = page({ source: { data: { "/embed/@bob": { userInfo: { uniqueId: "bob", signature: "picnicclub.id/@bob" } } } } });
    expect(parseEmbedBio(html, "bob")).toBe("picnicclub.id/@bob");
  });
  it("gives an empty bio for a profile without one and null when there is no profile", () => {
    expect(parseEmbedBio(page({ source: { data: { "/embed/@bob": { userInfo: { uniqueId: "bob" } } } } }), "bob")).toBe("");
    expect(parseEmbedBio(page({ source: { data: {} } }), "bob")).toBeNull();
    expect(parseEmbedBio("<html></html>", "bob")).toBeNull();
    expect(parseEmbedBio('<script id="__FRONTITY_CONNECT_STATE__">{broken</script>', "bob")).toBeNull();
  });
});

describe("parseProfileLink", () => {
  const page = (user: unknown) => `<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify({ __DEFAULT_SCOPE__: { "webapp.user-detail": { userInfo: { user } } } })}</script></html>`;
  it("returns the Website field", () => {
    expect(parseProfileLink(page({ uniqueId: "bob", bioLink: { link: "Https://picnicclub.id/bob", risk: 3 } }))).toEqual({ link: "Https://picnicclub.id/bob" });
  });
  it("tells an empty field from a page that is not a profile", () => {
    expect(parseProfileLink(page({ uniqueId: "bob" }))).toEqual({ link: null });
    expect(parseProfileLink(page({ uniqueId: "bob", bioLink: { link: "  " } }))).toEqual({ link: null });
    expect(parseProfileLink(page({}))).toBeNull();
    expect(parseProfileLink("<html>challenge</html>")).toBeNull();
    expect(parseProfileLink('<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">{broken</script>')).toBeNull();
  });
  it("matches the member's own address in the field", () => {
    expect(bioHasLink("Https://picnicclub.id/bob", ["bob"])).toBe(true);
    expect(bioHasLink("Https://picnicclub.id", ["bob"])).toBe(false);
    expect(bioHasLink("https://linktr.ee/bob", ["bob"])).toBe(false);
  });
});
