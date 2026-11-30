import type { MindooDBAppBackgroundTaskKind } from "../appDefinition";
import type {
  MindooDBAppBackgroundTaskHandler,
  MindooDBAppBackgroundTaskRun,
  MindooDBAppBackgroundTasksApi,
  MindooDBAppBridgeBackgroundTaskRunMessage,
  MindooDBAppBridgePortMessage,
} from "../types";
import type { PortRpcClient } from "./portRpcClient";

function isRunMessage(message: MindooDBAppBridgePortMessage): message is MindooDBAppBridgeBackgroundTaskRunMessage {
  return message.kind === "background-task-run";
}

function errorText(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, 500);
}

/**
 * `session.backgroundTasks`. Haven sends a run only for kinds the app
 * subscribed to (`backgroundTasks.subscribe`), so a run that started the app
 * waits in Haven until the handler is registered. The handler's outcome goes
 * back with `backgroundTasks.done`.
 */
export class MindooDBAppBackgroundTasksApiImpl implements MindooDBAppBackgroundTasksApi {
  private readonly handlers = new Map<string, MindooDBAppBackgroundTaskHandler>();
  private readonly stopListening: () => void;

  constructor(private readonly rpc: PortRpcClient) {
    this.stopListening = this.rpc.addMessageListener((message) => {
      if (isRunMessage(message)) {
        void this.run(message.run);
      }
    });
  }

  onRun(kind: MindooDBAppBackgroundTaskKind, handler: MindooDBAppBackgroundTaskHandler): () => void {
    this.handlers.set(kind, handler);
    this.announce();
    return () => {
      if (this.handlers.get(kind) !== handler) {
        return;
      }
      this.handlers.delete(kind);
      this.announce();
    };
  }

  dispose() {
    this.stopListening();
    this.handlers.clear();
  }

  private announce() {
    void this.rpc.call("backgroundTasks.subscribe", { kinds: [...this.handlers.keys()] }).catch(() => {
      // Older Haven versions run no background tasks; nothing will be delivered.
    });
  }

  private async run(run: MindooDBAppBackgroundTaskRun) {
    const handler = this.handlers.get(run.kind);
    let error: string | undefined;
    if (!handler) {
      error = `No handler for background task "${run.kind}".`;
    } else {
      try {
        await handler(run);
      } catch (failure) {
        console.warn(`[mindoodb-app-sdk] Background task "${run.kind}" failed.`, failure);
        error = errorText(failure);
      }
    }
    await this.rpc
      .call("backgroundTasks.done", { runId: run.runId, ok: !error, ...(error ? { error } : {}) })
      .catch((failure) => console.warn("[mindoodb-app-sdk] Could not report a background task.", failure));
  }
}
