import { afterEach, describe, expect, it, vi } from "vitest";

import { createMindooDBAppBridge } from "../client/createMindooDBAppBridge";
import type { MindooDBAppSession, MindooDBAppViewDefinition, MindooDBAppViewUpdate } from "../types";
import { createFakeBridgeHost, createMockMindooDBAppSession } from "./index";

const definition = {
  id: "tasks",
  title: "Tasks",
  columns: [{ name: "n", title: "N", role: "sort", expression: { kind: "field", path: "n" }, sorting: "ascending" }],
} as unknown as MindooDBAppViewDefinition;
const databases = [
  {
    info: { id: "main", title: "Main", capabilities: ["read", "views"] },
    documents: Array.from({ length: 250 }, (_, n) => ({ id: `t${n}`, data: { n } })),
  },
] as never;

let release = () => {};
afterEach(() => {
  release();
  release = () => {};
});

/** The same over the bridge and without it. */
const sessions: [string, () => Promise<MindooDBAppSession>][] = [
  ["mock session", async () => createMockMindooDBAppSession({ databases }).session],
  [
    "test host",
    async () => {
      const host = createFakeBridgeHost({ databases });
      host.install();
      release = () => host.dispose();
      return await createMindooDBAppBridge().connect();
    },
  ],
];

describe.each(sessions)("views in steps: %s", (_name, open) => {
  const rows = async (navigator: { entriesForward(o: object): Promise<{ entries: unknown[] }> }) =>
    (await navigator.entriesForward({ limit: 1000 })).entries.length;

  it("opens the complete view and tells how far it is", async () => {
    const session = await open();
    const told: MindooDBAppViewUpdate[] = [];
    const navigator = await session.createViewNavigator({
      databaseIds: ["main"],
      definition,
      options: { onProgress: (update) => told.push(update) },
    });
    expect(told.map(({ processed, total, done }) => [processed, total, done])).toEqual([
      [100, 250, false],
      [200, 250, false],
      [250, 250, true],
    ]);
    expect(navigator.isComplete()).toBe(true);
    expect(await rows(navigator)).toBe(250);
    expect((await navigator.updateView()).done).toBe(true);
  });

  it("shows a view as it is and fills it in steps", async () => {
    const session = await open();
    const navigator = await session.createViewNavigator({ databaseIds: ["main"], definition, options: { asIs: true } });
    let changes = 0;
    navigator.onDidUpdate(() => void changes++);
    expect(navigator.isComplete()).toBe(false);
    expect(await rows(navigator)).toBe(0);
    expect(await navigator.updateView(20)).toMatchObject({ phase: "view", processed: 100, total: 250, done: false });
    expect(await rows(navigator)).toBe(100);
    expect(navigator.isComplete()).toBe(false);
    const told: MindooDBAppViewUpdate[] = [];
    await navigator.refresh({ onProgress: (update) => told.push(update) });
    expect(told.map((update) => update.processed)).toEqual([200, 250]);
    expect(navigator.isComplete()).toBe(true);
    expect(await rows(navigator)).toBe(250);
    await vi.waitFor(() => expect(changes).toBeGreaterThanOrEqual(3));
  });

  it("stops, and keeps what is there", async () => {
    const session = await open();
    const stop = new AbortController();
    await expect(
      session.createViewNavigator({
        databaseIds: ["main"],
        definition,
        options: { signal: stop.signal, onProgress: () => stop.abort() },
      }),
    ).rejects.toMatchObject({ name: "AbortError" });

    const navigator = await session.createViewNavigator({ databaseIds: ["main"], definition, options: { asIs: true } });
    const second = new AbortController();
    await expect(
      navigator.refresh({ signal: second.signal, onProgress: () => second.abort() }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(navigator.isComplete()).toBe(false);
    expect(await rows(navigator)).toBeGreaterThanOrEqual(100);
    await navigator.refresh();
    expect(await rows(navigator)).toBe(250);
  });
});

describe("an older Haven", () => {
  it("opens the complete view, without progress", async () => {
    const host = createFakeBridgeHost({ databases });
    host.install();
    release = () => host.dispose();
    const session = await createMindooDBAppBridge().connect();
    const { rpc } = session as unknown as { rpc: { call(method: string, params: object): Promise<never> } };
    const call = rpc.call.bind(rpc);
    vi.spyOn(rpc, "call").mockImplementation(async (method, params) => {
      if (method === "viewNavigators.updateView" || method === "viewNavigators.cancelUpdate") {
        throw Object.assign(new Error("Unknown bridge method."), { name: "method-not-found" });
      }
      const { updateId: _, options, ...rest } = params as { updateId?: string; options?: { asIs?: boolean } };
      const result = await call(method, { ...rest, ...(options ? { options: { ...options, asIs: false } } : {}) });
      delete (result as { complete?: boolean }).complete;
      return result;
    });
    const told: MindooDBAppViewUpdate[] = [];
    const navigator = await session.createViewNavigator({
      databaseIds: ["main"],
      definition,
      options: { asIs: true, onProgress: (update) => told.push(update) },
    });
    expect(navigator.isComplete()).toBe(true);
    expect((await navigator.entriesForward({ limit: 1000 })).entries).toHaveLength(250);
    expect((await navigator.updateView()).done).toBe(true);
    expect(told).toEqual([]);
  });
});
