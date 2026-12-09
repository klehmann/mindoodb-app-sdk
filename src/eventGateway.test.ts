import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { eventSiteHostLabel, eventSiteOrigin, parseEventSiteUrl, sha256Hex } from "./eventGateway";

describe("sha256Hex", () => {
  it("matches known vectors and node:crypto", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    for (const text of ["acme_team", "ü€😀", "x".repeat(55), "y".repeat(56), "z".repeat(64), "w".repeat(119), "q".repeat(1000)]) {
      expect(sha256Hex(text)).toBe(createHash("sha256").update(text, "utf8").digest("hex"));
    }
  });
});

describe("eventSiteHostLabel", () => {
  const hashed = (prefix: string, id: string) => `${prefix}-t${createHash("sha256").update(id, "utf8").digest("hex").slice(0, 12)}`;

  it("uses the tenant id as it is when it fits a DNS label", () => {
    expect(eventSiteHostLabel("events", "hundefreunde")).toBe("e-hundefreunde");
    expect(eventSiteHostLabel("booking", "acme-2026")).toBe("b-acme-2026");
    expect(eventSiteHostLabel("events", "a".repeat(61))).toBe(`e-${"a".repeat(61)}`);
  });

  it("hashes ids with _, longer than 61 characters or ending with -", () => {
    expect(eventSiteHostLabel("events", "acme_team")).toBe(hashed("e", "acme_team"));
    expect(eventSiteHostLabel("booking", "acme_team")).toBe(hashed("b", "acme_team"));
    expect(eventSiteHostLabel("events", "a".repeat(62))).toBe(hashed("e", "a".repeat(62)));
    expect(eventSiteHostLabel("events", "acme-")).toBe(hashed("e", "acme-"));
    expect(eventSiteHostLabel("events", "acme_team")).toMatch(/^e-t[0-9a-f]{12}$/);
  });
});

describe("eventSiteOrigin", () => {
  it("builds https origins under the base host, http on loopback, and keeps a port", () => {
    expect(eventSiteOrigin("events", "acme", "eventgw1.example.com")).toBe("https://e-acme.eventgw1.example.com");
    expect(eventSiteOrigin("booking", "acme", "EventGW1.example.com.")).toBe("https://b-acme.eventgw1.example.com");
    expect(eventSiteOrigin("events", "acme", "https://eventgw1.example.com/")).toBe("https://e-acme.eventgw1.example.com");
    expect(eventSiteOrigin("events", "acme", "localhost:4780")).toBe("http://e-acme.localhost:4780");
    expect(eventSiteOrigin("booking", "acme", "gw.example.com:8443")).toBe("https://b-acme.gw.example.com:8443");
  });

  it("is null without a usable base host or tenant id", () => {
    expect(eventSiteOrigin("events", "acme", undefined)).toBeNull();
    expect(eventSiteOrigin("events", "acme", "")).toBeNull();
    expect(eventSiteOrigin("events", "acme", "bad host")).toBeNull();
    expect(eventSiteOrigin("events", "acme", "*.example.com")).toBeNull();
    expect(eventSiteOrigin("events", "", "eventgw1.example.com")).toBeNull();
  });
});

describe("parseEventSiteUrl", () => {
  it("accepts https origins and http on loopback", () => {
    expect(parseEventSiteUrl(" https://Events.Acme.org/ ")).toBe("https://events.acme.org");
    expect(parseEventSiteUrl("https://events.acme.org:8443")).toBe("https://events.acme.org:8443");
    expect(parseEventSiteUrl("http://e-acme.localhost:4780")).toBe("http://e-acme.localhost:4780");
    expect(parseEventSiteUrl("http://127.0.0.1:4780")).toBe("http://127.0.0.1:4780");
  });

  it("refuses paths, queries, credentials, plain http and non-URLs", () => {
    for (const value of ["https://acme.org/events", "https://acme.org?x=1", "https://acme.org#x", "https://u:p@acme.org", "http://acme.org", "acme.org", "", 5, null]) {
      expect(parseEventSiteUrl(value)).toBeNull();
    }
  });
});
