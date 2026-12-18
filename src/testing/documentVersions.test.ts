/**
 * Document versions in the mock: pin a state, read it back, and see what came
 * after it — including an edit made offline in parallel that arrives late.
 */
import { describe, expect, it } from "vitest";

import { captureDocumentVersion, documentContentHash, verifyCapturedVersion } from "../documentVersions";
import {
  createMockMindooDBAppSession,
  syncMockReplicas,
  type MockMindooDBAppDatabaseDefinition,
} from "./index";

const definition = (automerge: boolean): MockMindooDBAppDatabaseDefinition => ({
  info: { id: "main", title: "Main", capabilities: ["read", "create", "update", "history"] },
  automerge,
  documents: [{ id: "article", data: { title: "Draft", body: "Teh text" } }],
});

async function device(actor: string, automerge = true) {
  const mock = createMockMindooDBAppSession({ databases: [definition(automerge)], automergeActor: actor });
  const db = await (await mock.bridge.connect()).openDatabase("main");
  return { mock, db };
}

const edit = (index: number, deleteCount: number, insert: string, baseHeads?: string[]) => ({
  text: [{ path: ["body"], ...(baseHeads ? { baseHeads } : {}), edits: [{ index, deleteCount, insert }] }],
});

describe("document versions", () => {
  it("keeps an approved state free of a parallel edit that arrives after the approval", async () => {
    const author = await device("a1a1a1a1a1a1a1a1a1a1a1a1a1a1a1a1");
    const editor = await device("b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2");

    // The author submits; both devices have it.
    const submitted = await author.db.documents.update("article", edit(8, 0, " for issue 12"));
    await syncMockReplicas(author.mock, editor.mock);

    // Offline, the author keeps writing ...
    const late = await author.db.documents.update("article", edit(21, 0, " LATE", submitted.heads));
    // ... while the editor fixes a typo and approves what is on their screen.
    const onScreen = await editor.db.documents.update("article", edit(0, 3, "The", submitted.heads));
    expect(onScreen.version).toBeTruthy();
    const captured = await captureDocumentVersion(onScreen);
    const approval = await editor.db.documents.create({
      set: { form: "approval", article: captured.docId, state: captured.version, copy: captured.data, hash: captured.contentHash },
    });
    expect(approval.id).toBeTruthy();

    await syncMockReplicas(author.mock, editor.mock);
    const merged = await editor.db.documents.get("article");
    expect(merged?.data.body).toBe("The text for issue 12 LATE");

    // The approved state is exactly what the editor saw.
    const approved = await editor.db.documents.getAtVersion("article", captured.version);
    expect(approved.state).toBe("exists");
    expect(approved.data?.body).toBe("The text for issue 12");
    expect(approved.version).toBe(captured.version);
    expect(await verifyCapturedVersion(editor.db.documents, captured)).toBe("match");
    expect(await verifyCapturedVersion(editor.db.documents, { ...captured, contentHash: "0" })).toBe("mismatch");

    // The current document builds on the approved state plus the late edit,
    // which shows up as a parallel change, on both devices.
    for (const db of [editor.db, author.db]) {
      expect(await db.documents.compareVersions("article", captured.version)).toBe("before");
      const since = await db.documents.changesSince("article", captured.version, { details: true });
      expect(since.relation).toBe("before");
      expect(since.currentVersion).toBe(merged?.version);
      expect(since.changes).toHaveLength(1);
      expect(since.changes[0]).toMatchObject({ concurrent: true, paths: ["body"] });
    }
    expect(await editor.db.documents.compareVersions("article", submitted.version!, captured.version)).toBe("before");
    expect(await editor.db.documents.compareVersions("article", captured.version, submitted.version!)).toBe("after");
    // The author's offline state and the approved state are parallel branches.
    expect(await editor.db.documents.compareVersions("article", late.version!, captured.version)).toBe("concurrent");
  });

  it("reports changes made on top of a version as not concurrent", async () => {
    const solo = await device("c3c3c3c3c3c3c3c3c3c3c3c3c3c3c3c3");
    const first = await solo.db.documents.update("article", edit(8, 0, "!"));
    expect(await solo.db.documents.compareVersions("article", first.version!)).toBe("equal");
    expect((await solo.db.documents.changesSince("article", first.version!)).changes).toEqual([]);

    await solo.db.documents.update("article", edit(0, 3, "The"));
    expect(await solo.db.documents.compareVersions("article", first.version!)).toBe("before");
    const since = await solo.db.documents.changesSince("article", first.version!);
    expect(since.changes.map((change) => change.concurrent)).toEqual([false]);
    expect(since.changes[0]?.paths).toBeUndefined();
  });

  it("answers unknown for a version this device cannot resolve", async () => {
    const solo = await device("d4d4d4d4d4d4d4d4d4d4d4d4d4d4d4d4");
    expect(await solo.db.documents.compareVersions("article", "v1.deadbeef")).toBe("unknown");
    expect((await solo.db.documents.getAtVersion("article", "v1.deadbeef")).state).toBe("missing");
    expect(await solo.db.documents.changesSince("article", "not-a-version")).toMatchObject({ relation: "unknown", changes: [] });
  });

  it("works on the linear mock too", async () => {
    const plain = await device("e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5e5", false);
    const first = await plain.db.documents.update("article", { set: { title: "One" } } as never);
    const second = await plain.db.documents.update("article", { set: { title: "Two" } } as never);
    expect(first.version).not.toBe(second.version);
    expect(await plain.db.documents.compareVersions("article", first.version!)).toBe("before");
    expect((await plain.db.documents.getAtVersion("article", first.version!)).data?.title).toBe("One");
    const since = await plain.db.documents.changesSince("article", first.version!, { details: true });
    expect(since.changes).toMatchObject([{ concurrent: false, paths: ["title"] }]);
  });

  it("hashes content independently of key order", async () => {
    expect(await documentContentHash({ a: 1, b: [1, { d: 2, c: 3 }] })).toBe(
      await documentContentHash({ b: [1, { c: 3, d: 2 }], a: 1, e: undefined }),
    );
  });
});
