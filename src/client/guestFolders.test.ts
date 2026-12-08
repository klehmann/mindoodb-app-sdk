import { describe, expect, it } from "vitest";

import { createMockMindooDBAppSession } from "../testing";

describe("guest folders (mock host)", () => {
  it("creates a folder with hand-ins, updates, lists, revokes and resets the secret", async () => {
    const mock = createMockMindooDBAppSession({
      databases: [{ info: { id: "speakers", title: "Speakers", capabilities: ["read", "create", "update", "guestfolders"] } }],
      enforceCapabilities: true,
    });
    const db = await (await mock.bridge.connect()).openDatabase("speakers");
    expect(await db.guestFolders.policy()).toMatchObject({ enabled: true });
    const created = await db.guestFolders.create({
      folderId: "lena",
      displayName: "Mindoo Events: Dr. Lena Hoffmann",
      fields: { kind: "mindoo-events/speaker", name: "Dr. Lena Hoffmann" },
      upload: { maxDocs: 20 },
      expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      secret: { kind: "generated" },
    });
    expect(created.url).toContain("/folder#");
    expect(created.secret).toMatch(/^\w{6}$/);
    expect(created.folder.uploadPrefix).toMatch(/^memo_t/);
    await db.guestFolders.update("lena", { fields: { kind: "mindoo-events/speaker", name: "Lena" } });
    await expect(db.guestFolders.update("nobody", { fields: {} })).rejects.toThrow(/not found/);
    expect((await db.guestFolders.list()).map((folder) => folder.folderId)).toEqual(["lena"]);
    await db.guestFolders.revoke("lena");
    expect((await db.guestFolders.list())[0]?.revoked).toBe(true);
    expect(await db.guestFolders.setSecret("lena", { kind: "password", value: "neu1" })).toEqual({ secret: "neu1" });
  });

  it("needs the guestfolders capability", async () => {
    const mock = createMockMindooDBAppSession({
      databases: [{ info: { id: "speakers", title: "Speakers", capabilities: ["read", "create"] } }],
      enforceCapabilities: true,
    });
    const db = await (await mock.bridge.connect()).openDatabase("speakers");
    await expect(db.guestFolders.list()).rejects.toThrow(/guestfolders/);
  });
});
