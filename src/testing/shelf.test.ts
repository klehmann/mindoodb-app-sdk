/** @vitest-environment jsdom */
/** Haven's shelf (`session.shelf.pick`) and "Send to …" for attachments, in both mocks. */
import { describe, expect, it } from "vitest";

import { createMindooDBAppBridge } from "../client/createMindooDBAppBridge";
import { MINDOODB_APP_SHELF_SNIPPET_MAX_BYTES, MINDOODB_APP_SHELF_TARGET_ID, mindooDBAppShelfMenuLabels } from "../types";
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

  it("puts text snippets on the shelf and picks them for pasting (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    expect(await session.shelf.pickText()).toEqual([]);
    expect(await session.shelf.put({ text: "Kind regards\nAnna", html: "<p>Kind regards<br>Anna</p>" })).toEqual({ status: "accepted" });
    mock.shelf.putSnippet({ text: "IBAN DE00 1234", title: "Bank details", pinned: true, from: { appId: "mindoodb-app-invoice", label: "Invoice" } });
    expect(mock.shelf.snippets().map((snippet) => [snippet.title, snippet.pinned])).toEqual([
      ["Bank details", true],
      ["Kind regards", false],
    ]);
    const [first] = await session.shelf.pickText();
    expect(first).toMatchObject({ title: "Bank details", text: "IBAN DE00 1234", pinned: true, from: { label: "Invoice" } });
    mock.shelf.answerPickText((all) => all.filter((snippet) => snippet.html));
    expect((await session.shelf.pickText({ multiple: true })).map((snippet) => snippet.html)).toEqual(["<p>Kind regards<br>Anna</p>"]);
    mock.shelf.answerPickText(null);
    expect(await session.shelf.pickText()).toEqual([]);
    expect(mock.shelf.textPicks()).toEqual([{ multiple: false }, { multiple: false }, { multiple: true }, { multiple: false }]);
    // Snippets stay on the shelf.
    expect(mock.shelf.snippets()).toHaveLength(2);
    await expect(session.shelf.put({ text: "x".repeat(MINDOODB_APP_SHELF_SNIPPET_MAX_BYTES + 1) })).rejects.toThrow(RangeError);
  });

  it("puts and picks snippets over the bridge (Level 2)", async () => {
    const host = createFakeBridgeHost({ databases: databases() });
    host.install();
    try {
      const session = await createMindooDBAppBridge().connect();
      expect(await session.shelf.put({ text: "Hello", markdown: "**Hello**", title: "  Greeting " })).toEqual({ status: "accepted" });
      expect(host.shelf.snippets()).toEqual([{ title: "Greeting", text: "Hello", markdown: "**Hello**", pinned: false }]);
      expect(await session.shelf.pickText()).toEqual([{ title: "Greeting", text: "Hello", markdown: "**Hello**", pinned: false }]);
    } finally {
      host.dispose();
    }
  });

  it("names the menu items in Haven's words", () => {
    expect(mindooDBAppShelfMenuLabels("de-DE")).toEqual({ put: "In die Ablage legen", paste: "Aus Ablage einfügen …" });
    expect(mindooDBAppShelfMenuLabels("pt")).toEqual({ put: "Put on shelf", paste: "Paste from shelf…" });
    expect(mindooDBAppShelfMenuLabels(undefined).put).toBe("Put on shelf");
    expect(mindooDBAppShelfMenuLabels("nn-NO").put).toBe("Legg på hyllen");
  });
});
