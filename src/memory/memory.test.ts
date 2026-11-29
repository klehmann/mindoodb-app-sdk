import { describe, expect, it } from "vitest";

import { createMemoryDatabase } from "./index";

describe("createMemoryDatabase", () => {
  it("keeps documents, text edits and attachments in memory", async () => {
    const database = createMemoryDatabase({ title: "Draft" });
    expect(await database.info()).toMatchObject({ title: "Draft", capabilities: expect.arrayContaining(["create", "update"]) });
    const created = await database.documents.create({ set: { subject: "Brief", body: "Hallo Welt" } });
    await database.documents.update(created.id, {
      text: [{ path: ["body"], edits: [{ index: 5, deleteCount: 0, insert: " schöne" }] }],
    });
    expect((await database.documents.get(created.id))?.data.body).toBe("Hallo schöne Welt");
    expect((await database.documents.list()).items.map((document) => document.id)).toEqual([created.id]);

    const writer = await database.attachments.openWriteStream(created.id, "logo.png", "image/png");
    await writer.write(new Uint8Array([1, 2, 3]));
    await writer.close();
    expect((await database.attachments.list(created.id)).map((attachment) => attachment.fileName)).toEqual(["logo.png"]);

    // Two databases share nothing.
    const other = createMemoryDatabase();
    expect((await other.info()).id).not.toBe((await database.info()).id);
    expect((await other.documents.list()).items).toEqual([]);
  });
});
