import { afterEach, describe, expect, it } from "vitest";

import { createMindooDBAppBridge } from "../client/createMindooDBAppBridge";
import { createFakeBridgeHost } from "./index";

describe("documents.requestPurge over the bridge", () => {
  let host: ReturnType<typeof createFakeBridgeHost> | null = null;
  afterEach(() => {
    host?.dispose();
    host = null;
  });

  function install() {
    host = createFakeBridgeHost({
      databases: [
        {
          info: { id: "busy", title: "Busy times", capabilities: ["read", "create", "update", "delete"] },
          personal: true,
          documents: [
            { id: "week1", data: { week: "2026-W50" } },
            { id: "week2", data: { week: "2026-W51" } },
          ],
        },
        {
          info: { id: "main", title: "Main", capabilities: ["read", "create", "update", "delete"] },
          documents: [{ id: "note", data: { text: "hi" } }],
        },
      ],
    });
    host.install();
  }

  it("purges deleted documents of a personal database", async () => {
    install();
    const session = await createMindooDBAppBridge().connect();
    const db = await session.openDatabase("busy");

    await expect(db.documents.requestPurge(["week1"])).rejects.toMatchObject({ name: "not-deleted" });

    await db.documents.delete("week1");
    const result = await db.documents.requestPurge(["week1"]);
    expect(result).toEqual({ ok: true, requestId: expect.stringMatching(/^purgereq_/) });
    expect(await db.documents.get("week1")).toBeNull();
    expect((await db.documents.get("week2"))?.data.week).toBe("2026-W51");
  });

  it("fails in a database that is not personal", async () => {
    install();
    const session = await createMindooDBAppBridge().connect();
    const db = await session.openDatabase("main");
    await db.documents.delete("note");
    await expect(db.documents.requestPurge(["note"])).rejects.toMatchObject({ name: "not-personal-database" });
  });
});
