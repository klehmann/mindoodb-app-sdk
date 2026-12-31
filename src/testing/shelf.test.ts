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

describe("session.shelf.manage (Haven's shelf app)", () => {
  it("lists, adds, reads, pins, edits and removes items of every tenant (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    mock.shelf.setTenants([
      { tenantId: "acme", label: "Acme" },
      { tenantId: "private", label: "Private" },
    ]);
    let changes = 0;
    const stop = session.shelf.manage.onChange(() => {
      changes += 1;
    });
    mock.shelf.put([{ name: "offer.pdf", data: new Blob(["%PDF"], { type: "application/pdf" }) }]);
    const [file] = await session.shelf.manage.add([
      { kind: "file", file: new File(["png"], "photo.png", { type: "image/png" }) },
    ], { tenantId: "private" });
    const [text] = await session.shelf.manage.add([{ kind: "text", text: "Kind regards\nAnna", markdown: "Kind regards  \nAnna" }]);

    const state = await session.shelf.manage.state();
    expect(state.entries.map((entry) => [entry.name, entry.kind, entry.tenantLabel])).toEqual([
      ["Kind regards", "text", "Acme"],
      ["photo.png", "file", "Private"],
      ["offer.pdf", "file", "Acme"],
    ]);
    expect(state.tenants).toEqual([
      { tenantId: "acme", label: "Acme" },
      { tenantId: "private", label: "Private" },
    ]);
    expect(state.targetTenantId).toBe("acme");
    expect(state.limits).toEqual({ maxItems: 2000, maxBytes: 1024 ** 3, maxFileBytes: 200 * 1024 * 1024, trashDays: 30 });
    // Files carry where their shelf keeps attachments; texts do not.
    expect(state.entries.find((entry) => entry.id === file!.id)).toMatchObject({
      storage: "local",
      availability: { state: "local", pinned: false },
    });
    expect(state.entries.find((entry) => entry.id === text!.id)!.storage).toBeUndefined();

    expect(await (await session.shelf.manage.read(file!.id))!.file.text()).toBe("png");
    expect((await session.shelf.manage.read(text!.id))!.snippet).toMatchObject({ text: "Kind regards\nAnna", markdown: "Kind regards  \nAnna" });

    await expect(session.shelf.manage.setPinned(text!.id, true)).rejects.toMatchObject({ code: "unsupported" });
    await session.shelf.manage.updateText(text!.id, { title: "Signature", text: "Best\nAnna" });
    await session.shelf.manage.setTargetTenant("private");
    const after = await session.shelf.manage.state();
    expect(after.entries[0]).toMatchObject({ name: "Signature", pinned: false, preview: "Best\nAnna" });
    expect(after.targetTenantId).toBe("private");

    await session.shelf.manage.rename(file!.id, "  holiday.png ");
    expect((await session.shelf.manage.read(file!.id))!.file.name).toBe("holiday.png");
    expect((await session.shelf.manage.state()).entries.find((entry) => entry.id === file!.id)!.name).toBe("holiday.png");
    await expect(session.shelf.manage.rename(file!.id, "   ")).rejects.toMatchObject({ code: "invalid-name" });

    await session.shelf.manage.remove([file!.id]);
    expect(await session.shelf.manage.read(file!.id)).toBeNull();
    expect(mock.shelf.entries().map((entry) => entry.name)).toEqual(["Signature", "offer.pdf"]);
    expect(changes).toBeGreaterThanOrEqual(6);
    stop();
  });

  it("keeps files of an on-demand shelf on the device when pinned (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    mock.shelf.setAttachmentStorage("tenant-test", "onDemand");
    const [file] = await session.shelf.manage.add([{ kind: "file", file: new File(["pdf"], "offer.pdf", { type: "application/pdf" }) }]);
    expect(file).toMatchObject({ storage: "onDemand", pinned: false, availability: { state: "local" } });
    mock.shelf.setFileState(file!.id, "remote");
    const seen: string[] = [];
    session.shelf.manage.onAvailabilityChange((id, availability) => {
      if (id === file!.id) seen.push(`${availability.state}${availability.pinned ? "+pin" : ""}`);
    });
    await session.shelf.manage.setPinned(file!.id, true);
    await Promise.resolve();
    expect(seen).toEqual(["queued+pin", "local+pin"]);
    expect((await session.shelf.manage.state()).entries[0]).toMatchObject({ pinned: true, availability: { state: "local", pinned: true } });
    await session.shelf.manage.setPinned(file!.id, false);
    expect(seen.at(-1)).toBe("remote");
  });

  it("refuses other apps (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    mock.shelf.allowManage(false);
    await expect(session.shelf.manage.state()).rejects.toMatchObject({ code: "not-allowed" });
  });

  it("works over the bridge and pushes changes (Level 2)", async () => {
    const host = createFakeBridgeHost({ databases: databases() });
    host.install();
    try {
      const session = await createMindooDBAppBridge().connect();
      let changes = 0;
      session.shelf.manage.onChange(() => {
        changes += 1;
      });
      const [added] = await session.shelf.manage.add([
        { kind: "file", file: new File([new Uint8Array([137, 80])], "photo.png", { type: "image/png" }) },
        { kind: "url", text: "https://mindoodb.com" },
      ]);
      host.shelf.putSnippet({ text: "From another app" });
      await new Promise((resolve) => setTimeout(resolve, 0));
      const state = await session.shelf.manage.state();
      expect(state.entries.map((entry) => [entry.name, entry.kind])).toEqual([
        ["From another app", "text"],
        ["https://mindoodb.com", "url"],
        ["photo.png", "file"],
      ]);
      const content = await session.shelf.manage.read(added!.id);
      expect([content!.file.name, content!.file.type, content!.file.size]).toEqual(["photo.png", "image/png", 2]);
      host.shelf.setAttachmentStorage("tenant-test", "onDemand");
      host.shelf.setFileState(added!.id, "remote");
      const pushed: string[] = [];
      session.shelf.manage.onAvailabilityChange((id, availability) => pushed.push(`${id}:${availability.state}`));
      await session.shelf.manage.setPinned(added!.id, true);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(pushed).toContain(`${added!.id}:local`);
      expect((await session.shelf.manage.state()).entries.find((entry) => entry.id === added!.id)).toMatchObject({ storage: "onDemand", pinned: true });
      await session.shelf.manage.remove([added!.id]);
      expect((await session.shelf.manage.state()).entries).toHaveLength(2);
      expect(changes).toBeGreaterThanOrEqual(2);
    } finally {
      host.dispose();
    }
  });

  it("files items in folders, renames and removes folders (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    const manage = session.shelf.manage;
    const [offer, note] = await manage.add([
      { kind: "file", file: new File(["pdf"], "offer.pdf"), folders: [" Work \\ Offers "] },
      { kind: "text", text: "Call Anna" },
    ]);
    expect(offer!.folders).toEqual(["Work\\Offers"]);
    expect(note!.folders).toEqual([]);

    // Moving replaces one folder and keeps the others; an existing folder is found whatever its case.
    await manage.assignFolders([offer!.id, note!.id], { add: ["private"] });
    await manage.assignFolders([offer!.id], { add: ["WORK\\2027"], remove: ["Work\\Offers"] });
    const paths = async () => (await manage.state()).folders!.map((folder) => folder.path);
    const foldersOf = async (id: string) => (await manage.state()).entries.find((entry) => entry.id === id)!.folders;
    expect(await foldersOf(offer!.id)).toEqual(["private", "Work\\2027"]);
    expect(await foldersOf(note!.id)).toEqual(["private"]);
    expect(await paths()).toEqual(["private", "Work", "Work\\2027", "Work\\Offers"]);

    await expect(manage.renameFolder("Work\\2027", "offers")).rejects.toMatchObject({ code: "folder-exists" });
    await expect(manage.renameFolder("Work", "A\\B")).rejects.toMatchObject({ code: "invalid-name" });
    await manage.renameFolder("Work", "Job");
    expect(await foldersOf(offer!.id)).toEqual(["Job\\2027", "private"]);
    await manage.createFolder("Empty\\Sub");
    await manage.removeFolder("Job");
    expect(await paths()).toEqual(["Empty", "Empty\\Sub", "private"]);
    expect(await foldersOf(offer!.id)).toEqual(["private"]);
  });

  it("keeps removed items in the trash until they are purged (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    const manage = session.shelf.manage;
    const [first, second] = await manage.add([
      { kind: "text", text: "One", folders: ["Work"] },
      { kind: "text", text: "Two" },
    ]);
    await manage.trash([first!.id, second!.id]);
    let state = await manage.state();
    expect(state.entries).toEqual([]);
    expect(state.trash!.map((entry) => entry.name).sort()).toEqual(["One", "Two"]);
    expect(state.trash![0]!.expiresAt! - state.trash![0]!.trashedAt!).toBe(30 * 24 * 60 * 60 * 1000);
    await manage.restore([first!.id]);
    state = await manage.state();
    expect(state.entries).toMatchObject([{ name: "One", folders: ["Work"] }]);
    expect(state.entries[0]!.trashedAt).toBeUndefined();
    await manage.emptyTrash();
    expect((await manage.state()).trash).toEqual([]);
    expect(await manage.read(second!.id)).toBeNull();
  });

  it("folders, trash, search and availability work over the bridge (Level 2)", async () => {
    const host = createFakeBridgeHost({ databases: databases() });
    host.install();
    try {
      const { manage } = (await createMindooDBAppBridge().connect()).shelf;
      host.shelf.put([
        { name: "minutes.docx", kind: "file", data: "Budget for the trade fair", folders: ["Work"], addedAt: 1000 },
        { name: "budget.xlsx", kind: "file", data: "" },
        { name: "old budget", data: "gone" },
      ]);
      const byName = async (name: string) => (await manage.state()).entries.find((entry) => entry.name === name)!;
      const minutes = await byName("minutes.docx");
      expect(minutes).toMatchObject({ folders: ["Work"], addedAt: 1000 });
      const sheet = await byName("budget.xlsx");
      await manage.trash([(await byName("old budget")).id]);
      expect(await manage.search("budget")).toEqual({ ids: [sheet.id, minutes.id], complete: true });
      expect((await manage.search("  ")).ids).toEqual([]);

      await manage.assignFolders([sheet.id], { add: ["Work\\Numbers"] });
      await manage.createFolder("Later");
      await manage.renameFolder("Later", "Soon");
      await manage.removeFolder("Work\\Numbers");
      expect((await manage.state()).folders).toEqual([
        { tenantId: "tenant-test", path: "Soon" },
        { tenantId: "tenant-test", path: "Work" },
      ]);

      host.shelf.omitAvailability(true);
      expect((await byName("minutes.docx")).availability).toBeUndefined();
      expect(await manage.availability([minutes.id, "gone"])).toEqual({
        [minutes.id]: { state: "local", bytesLocal: minutes.size, pinned: false },
      });
      const [trashed] = (await manage.state()).trash!;
      await manage.restore([trashed!.id]);
      await manage.trash([trashed!.id]);
      await manage.emptyTrash({ tenantId: "other" });
      expect((await manage.state()).trash).toHaveLength(1);
      await manage.emptyTrash({ tenantId: "tenant-test" });
      expect((await manage.state()).trash).toEqual([]);
    } finally {
      host.dispose();
    }
  });

  it("plays a Haven without folders and trash", async () => {
    const mock = createMockMindooDBAppSession({ databases: databases() });
    const session = await mock.bridge.connect();
    mock.shelf.withoutFolders(true);
    const [note] = await session.shelf.manage.add([{ kind: "text", text: "Call Anna" }]);
    const state = await session.shelf.manage.state();
    expect(state.folders).toBeUndefined();
    expect(state.trash).toBeUndefined();
    expect(state.entries[0]!.folders).toBeUndefined();
    await expect(session.shelf.manage.trash([note!.id])).rejects.toMatchObject({ code: "method-not-found" });
  });
});
