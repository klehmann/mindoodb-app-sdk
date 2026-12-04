import { describe, expect, it } from "vitest";
import { createMockMindooDBAppSession } from "../testing";
import type { MindooDBAppActivityEvent } from "../types";

function event(id: string, to: number, overrides: Partial<MindooDBAppActivityEvent> = {}): MindooDBAppActivityEvent {
  return {
    id,
    subjectDocId: "doc1",
    kind: "word",
    verb: "edit",
    fields: { title: "Konzept X" },
    actor: { username: "CN=Anna/O=Acme", displayName: "Anna Muster", isMe: false },
    from: to - 60_000,
    to,
    trusted: true,
    changes: 3,
    docs: [{ docId: "doc1-c1", before: ["e1"], after: ["e4"], changes: 3 }],
    ...overrides,
  };
}

describe("database.activity", () => {
  it("pages the feed newest first, without own changes unless asked", async () => {
    const mock = createMockMindooDBAppSession({
      databases: [
        {
          info: { id: "docs", title: "Docs", capabilities: ["read"] },
          activity: [
            event("a", 1000),
            event("b", 3000),
            event("c", 2000, { actor: { isMe: true } }),
            event("d", 4000, { subjectDocId: "doc2" }),
          ],
        },
      ],
    });
    const db = await (await mock.bridge.connect()).openDatabase("docs");
    const first = await db.activity.list({ limit: 2 });
    expect(first.events.map((e) => e.id)).toEqual(["d", "b"]);
    const second = await db.activity.list({ limit: 2, cursor: first.nextCursor });
    expect(second).toMatchObject({ nextCursor: null });
    expect(second.events.map((e) => e.id)).toEqual(["a"]);
    expect((await db.activity.list({ includeOwn: true, subjectDocId: "doc1" })).events.map((e) => e.id)).toEqual(["b", "c", "a"]);
  });

  it("resolves a changes=<ref> link target to the event and its revisions", async () => {
    const mock = createMockMindooDBAppSession({
      databases: [{ info: { id: "docs", title: "Docs", capabilities: ["read"] }, activity: [event("t1/docs|e1", 1000)] }],
    });
    const db = await (await mock.bridge.connect()).openDatabase("docs");
    expect((await db.activity.getChange("t1/docs|e1"))?.docs[0]).toEqual({ docId: "doc1-c1", before: ["e1"], after: ["e4"], changes: 3 });
    expect(await db.activity.getChange("unknown")).toBeNull();
  });
});
