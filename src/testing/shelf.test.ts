/** @vitest-environment jsdom */
/** Haven's shelf (`session.shelf.pick`) and "Send to …" for attachments, in both mocks. */
import { describe, expect, it } from "vitest";

import { createMindooDBAppBridge } from "../client/createMindooDBAppBridge";
import { MINDOODB_APP_SHELF_TARGET_ID } from "../types";
import { createFakeBridgeHost, createMemoryAttachments, createMockMindooDBAppSession } from "./index";

const databases = () => [
  {
    info: { id: "docs", title: "Docs", capabilities: ["read" as const, "create" as const, "update" as const, "attachments" as const] },
    documents: [],
    methods: { attachments: createMemoryAttachments() },
  },
];

async function attach(session: Awaited<ReturnType<ReturnType<typeof createMindooDBAppBridge>["connect"]>>) {
  const db = await session.openDatabase("docs");
  const doc = await db.documents.create({ set: { title: "Offer" } });
  const writer = await db.attachments.openWriteStream(doc.id, "offer.pdf", "application/pdf");
  await writer.write(new TextEncoder().encode("%PDF-1.7"));
  await writer.close();
  return { db, docId: doc.id };
}

describe("session.shelf and attachments.sendToApp", () => {
  it("picks from the shelf by type and takes the items off it (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    expect(await session.shelf.pick()).toEqual([]);
    mock.shelf.put([
      { name: "offer.pdf", data: new Blob(["%PDF"], { type: "application/pdf" }), from: { appId: "mindoodb-app-teamedit", label: "TeamEdit" } },
      { name: "Notes", data: "Call Paul" },
    ]);
    const pdfs = await session.shelf.pick({ types: ["application/pdf"] });
    expect(pdfs.map((item) => [item.name, item.kind, item.from?.label])).toEqual([["offer.pdf", "file", "TeamEdit"]]);
    expect(await pdfs[0]!.file.text()).toBe("%PDF");
    expect(mock.shelf.items().map((item) => item.name)).toEqual(["Notes"]);
    mock.shelf.answerPick(null);
    expect(await session.shelf.pick()).toEqual([]);
    expect(mock.shelf.picks()).toEqual([
      { types: [], multiple: true },
      { types: ["application/pdf"], multiple: true },
      { types: [], multiple: true },
    ]);
  });

  it("sends an attachment from the database, recorded like a send (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    const { db, docId } = await attach(session);
    mock.apps.setTargets([
      { targetId: MINDOODB_APP_SHELF_TARGET_ID, appId: "haven", label: "Shelf", action: "Put on the shelf", acceptId: "shelf", sameTenant: true, running: true, self: false },
    ]);
    expect(await db.attachments.sendToApp(docId, "offer.pdf", { targetId: MINDOODB_APP_SHELF_TARGET_ID })).toEqual({ status: "accepted" });
    const [sent] = mock.apps.sent();
    expect(sent).toMatchObject({ targetId: "haven:shelf", source: { databaseId: "docs", docId }, files: [{ name: "offer.pdf", type: "application/pdf", size: 8 }] });
  });

  it("works over the bridge (Level 2)", async () => {
    const host = createFakeBridgeHost({ databases: databases() });
    host.install();
    try {
      const session = await createMindooDBAppBridge().connect();
      host.shelf.put([{ name: "photo.png", data: new Blob([new Uint8Array([137, 80])], { type: "image/png" }) }]);
      const picked = await session.shelf.pick({ types: ["image/*"], multiple: false });
      expect(picked.map((item) => [item.name, item.file.size])).toEqual([["photo.png", 2]]);
      const { db, docId } = await attach(session);
      expect(await db.attachments.sendToApp(docId, "offer.pdf")).toEqual({ status: "accepted" });
      expect(host.apps.sent()[0]).toMatchObject({ files: [{ name: "offer.pdf", size: 8 }], source: { databaseId: "docs", docId } });
    } finally {
      host.dispose();
    }
  });
});
