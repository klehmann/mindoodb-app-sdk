import type { MindooDBAppIncomingSender, MindooDBAppShelfApi, MindooDBAppShelfItem } from "../types";
import type { PortRpcClient } from "./portRpcClient";

/** An item of `shelf.pick` as it crosses the bridge. */
export interface MindooDBAppShelfPickPayloadItem {
  name: string;
  type: string;
  kind: "file" | "text" | "url";
  data: ArrayBuffer | Uint8Array;
  from?: MindooDBAppIncomingSender;
}

function isUnknownMethod(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === "method-not-found" || code === "unsupported";
}

/** Bytes from another realm (Haven's frame) are not this realm's ArrayBuffer: check structurally. */
function toBlobPart(data: unknown): BlobPart {
  if (ArrayBuffer.isView(data)) {
    const view = data as ArrayBufferView;
    return new Uint8Array(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength)) as unknown as BlobPart;
  }
  if (Object.prototype.toString.call(data) === "[object ArrayBuffer]") {
    return (data as ArrayBuffer).slice(0);
  }
  throw new Error("Haven answered shelf.pick without bytes.");
}

export function toShelfItems(items: readonly MindooDBAppShelfPickPayloadItem[]): MindooDBAppShelfItem[] {
  return items.map((item) => ({
    name: item.name,
    type: item.type,
    kind: item.kind === "text" || item.kind === "url" ? item.kind : "file",
    file: new File([toBlobPart(item.data)], item.name, { type: item.type }),
    ...(item.from ? { from: { ...item.from } } : {}),
  }));
}

/** `session.shelf`: the user picks items from Haven's shelf for this app. */
export class MindooDBAppShelfApiImpl implements MindooDBAppShelfApi {
  constructor(private readonly rpc: PortRpcClient) {}

  async pick(options: { types?: string[]; multiple?: boolean } = {}): Promise<MindooDBAppShelfItem[]> {
    try {
      const result = await this.rpc.call<{ items?: MindooDBAppShelfPickPayloadItem[] } | null>("shelf.pick", {
        types: (options.types ?? []).map((type) => String(type).toLowerCase()),
        multiple: options.multiple !== false,
      });
      return toShelfItems(result?.items ?? []);
    } catch (error) {
      if (isUnknownMethod(error)) {
        // An older Haven has no shelf.
        return [];
      }
      throw error;
    }
  }
}
