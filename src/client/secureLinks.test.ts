import { describe, expect, it } from "vitest";

import { createMockMindooDBAppSession } from "../testing";

describe("secured links (mock host)", () => {
  it("creates message and file links, lists, revokes and resets the secret", async () => {
    const mock = createMockMindooDBAppSession({
      databases: [{ info: { id: "pimdb", title: "Mail", capabilities: ["read", "create", "update", "securelinks"] } }],
      enforceCapabilities: true,
    });
    const db = await (await mock.bridge.connect()).openDatabase("pimdb");
    expect(await db.mail.secureLinkPolicy()).toMatchObject({ enabled: true });
    const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    const message = await db.mail.createSecureMessage({
      accountId: "mindoomail",
      draft: { subject: "Ihr Befund", textBody: "Anbei." },
      attachments: [{ name: "befund.pdf", type: "application/pdf", data: new Uint8Array([1, 2, 3]) }],
      expiresAt,
      uses: "once",
      secret: { kind: "generated" },
    });
    expect(message.url).toContain("/read#");
    expect(message.secret).toMatch(/^\w{6}$/);
    const files = await db.mail.requestFiles({
      accountId: "mindoomail",
      subject: "Belege 2026",
      expiresAt,
      uses: "multi",
      secret: { kind: "shared", value: "1980-02-01", hint: "Ihr Geburtsdatum" },
    });
    expect(files.secret).toBe("1980-02-01");
    expect((await db.mail.secureLinks()).map((l) => [l.kind, l.subject])).toEqual([
      ["files", "Belege 2026"],
      ["message", "Ihr Befund"],
    ]);
    await db.mail.revokeSecureLink(message.link.id);
    expect((await db.mail.secureLinks()).find((l) => l.id === message.link.id)?.revoked).toBe(true);
    expect(await db.mail.setSecureLinkSecret(files.link.id, { kind: "password", value: "neu" })).toEqual({ secret: "neu" });
  });

  it("needs the securelinks capability", async () => {
    const mock = createMockMindooDBAppSession({
      databases: [{ info: { id: "pimdb", title: "Mail", capabilities: ["read", "maildelegation"] } }],
      enforceCapabilities: true,
    });
    const db = await (await mock.bridge.connect()).openDatabase("pimdb");
    await expect(db.mail.secureLinks()).rejects.toThrow(/securelinks/);
    expect(await db.mail.teams()).toEqual([]);
  });
});
