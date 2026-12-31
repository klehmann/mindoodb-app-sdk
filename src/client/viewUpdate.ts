import type {
  MindooDBAppBridgePortMessage,
  MindooDBAppBridgeViewUpdateProgressMessage,
  MindooDBAppViewUpdate,
  MindooDBAppViewUpdateOptions,
} from "../types";
import type { PortRpcClient } from "./portRpcClient";

let counter = 0;

function isProgressOf(
  updateId: string,
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeViewUpdateProgressMessage {
  return message.kind === "view-update-progress" && message.updateId === updateId;
}

const stopped = () => new DOMException("The update of the view was stopped.", "AbortError");

/**
 * Calls a method during which Haven brings a view up to date. Functions and
 * signals do not cross the bridge: an id does, Haven's progress carries it,
 * and stopping names it.
 *
 * After a stop the promise rejects at once. What still arrives for it goes to
 * `discard`. An older Haven ignores the id: no progress, and it finishes.
 */
export async function callWithViewUpdate<TResult>(
  rpc: PortRpcClient,
  method: string,
  params: Record<string, unknown>,
  { onProgress, signal }: MindooDBAppViewUpdateOptions = {},
  discard: (result: TResult) => void = () => {},
): Promise<TResult> {
  if (signal?.aborted) throw stopped();
  if (!onProgress && !signal) return await rpc.call<TResult>(method, params);
  const updateId = `view-update-${Date.now()}-${(counter += 1)}`;
  const stopListening = onProgress
    ? rpc.addMessageListener((message) => {
        if (!isProgressOf(updateId, message)) return;
        try {
          onProgress({ ...message.progress } satisfies MindooDBAppViewUpdate);
        } catch (error) {
          console.warn("[mindoodb-app-sdk] A progress handler of a view failed.", error);
        }
      })
    : () => {};
  let onAbort = () => {};
  try {
    const answer = rpc.call<TResult>(method, { ...params, updateId });
    if (!signal) return await answer;
    return await new Promise<TResult>((resolve, reject) => {
      let isStopped = false;
      onAbort = () => {
        isStopped = true;
        reject(stopped());
        // An older Haven does not know it.
        rpc.call("viewNavigators.cancelUpdate", { updateId }).catch(() => undefined);
      };
      signal.addEventListener("abort", onAbort);
      answer.then((result) => (isStopped ? discard(result) : resolve(result)), reject);
    });
  } finally {
    stopListening();
    signal?.removeEventListener("abort", onAbort);
  }
}
