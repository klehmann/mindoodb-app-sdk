import { describe, expect, it, vi } from "vitest";

import { validateMindooDBAppBackgroundTasks, validateMindooDBAppDefinition } from "../appDefinition";
import type { MindooDBAppBridgePortMessage } from "../types";
import { MindooDBAppBackgroundTasksApiImpl } from "./backgroundTasks";
import type { PortRpcClient } from "./portRpcClient";

function fakeRpc() {
  const listeners: Array<(message: MindooDBAppBridgePortMessage) => void> = [];
  const calls: Array<{ method: string; params: unknown }> = [];
  const rpc = {
    call: vi.fn(async (method: string, params: unknown) => {
      calls.push({ method, params });
      return { ok: true };
    }),
    addMessageListener: (listener: (message: MindooDBAppBridgePortMessage) => void) => {
      listeners.push(listener);
      return () => {};
    },
  } as unknown as PortRpcClient;
  const push = (message: unknown) => listeners.forEach((listener) => listener(message as MindooDBAppBridgePortMessage));
  return { rpc, calls, push };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("session.backgroundTasks", () => {
  it("subscribes the kinds with handlers and reports each run", async () => {
    const { rpc, calls, push } = fakeRpc();
    const api = new MindooDBAppBackgroundTasksApiImpl(rpc);
    const seen: string[] = [];
    const stop = api.onRun("calendar", async (run) => {
      seen.push(run.runId);
    });
    expect(calls[0]).toEqual({ method: "backgroundTasks.subscribe", params: { kinds: ["calendar"] } });
    push({ protocol: "mindoodb-app-bridge", kind: "background-task-run", run: { runId: "r1", kind: "calendar", deadline: 1 } });
    await flush();
    expect(seen).toEqual(["r1"]);
    expect(calls.at(-1)).toEqual({ method: "backgroundTasks.done", params: { runId: "r1", ok: true } });
    stop();
    expect(calls.at(-1)).toEqual({ method: "backgroundTasks.subscribe", params: { kinds: [] } });
  });

  it("reports a failing handler and a kind without handler as failed runs", async () => {
    const { rpc, calls, push } = fakeRpc();
    const api = new MindooDBAppBackgroundTasksApiImpl(rpc);
    api.onRun("calendar", () => {
      throw new Error("server down");
    });
    push({ protocol: "mindoodb-app-bridge", kind: "background-task-run", run: { runId: "r1", kind: "calendar", deadline: 1 } });
    push({ protocol: "mindoodb-app-bridge", kind: "background-task-run", run: { runId: "r2", kind: "mail", deadline: 1 } });
    await flush();
    const done = calls.filter((call) => call.method === "backgroundTasks.done").map((call) => call.params);
    expect(done).toEqual([
      { runId: "r1", ok: false, error: "server down" },
      { runId: "r2", ok: false, error: 'No handler for background task "mail".' },
    ]);
  });
});

describe("backgroundTasks in the app definition", () => {
  it("keeps known and unknown kinds once each", () => {
    expect(validateMindooDBAppBackgroundTasks(["calendar", "calendar", "future-kind"])).toEqual({
      backgroundTasks: ["calendar", "future-kind"],
      errors: [],
    });
  });

  it("rejects malformed entries", () => {
    expect(validateMindooDBAppBackgroundTasks("calendar").errors).toHaveLength(1);
    expect(validateMindooDBAppBackgroundTasks(["Calendar"]).errors).toHaveLength(1);
    expect(validateMindooDBAppBackgroundTasks([1]).errors).toHaveLength(1);
  });

  it("is part of the parsed definition", () => {
    const result = validateMindooDBAppDefinition({
      format: "mindoodb.haven.app",
      formatVersion: 1,
      appId: "mindoomail",
      label: "MindooMail",
      backgroundTasks: ["calendar"],
    });
    expect(result.errors).toEqual([]);
    expect(result.definition?.backgroundTasks).toEqual(["calendar"]);
  });
});

describe("mock session background tasks", () => {
  it("waits for the handler, runs it and reports the outcome", async () => {
    const { createMockMindooDBAppSession } = await import("../testing");
    const mock = createMockMindooDBAppSession({ launchContext: { backgroundTask: "calendar" } });
    expect((await mock.session.getLaunchContext()).backgroundTask).toBe("calendar");
    const pending = mock.runBackgroundTask("calendar");
    let ran = 0;
    mock.session.backgroundTasks.onRun("calendar", async () => {
      ran += 1;
    });
    expect(await pending).toEqual({ ok: true });
    expect(ran).toBe(1);
    expect(await mock.runBackgroundTask("mail", 10)).toEqual({ ok: false, error: 'No handler for background task "mail".' });
  });
});
