import {
  MINDOODB_APP_SHELF_SNIPPET_MAX_BYTES,
  type MindooDBAppIncomingSender,
  type MindooDBAppShelfApi,
  type MindooDBAppShelfItem,
  type MindooDBAppShelfPutResult,
  type MindooDBAppShelfSnippet,
  type MindooDBAppShelfSnippetInput,
} from "../types";
import { cleanClipboardOffers } from "./clipboard";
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

/** A snippet from Haven, checked: anything malformed is dropped. */
export function toShelfSnippets(value: unknown): MindooDBAppShelfSnippet[] {
  if (!Array.isArray(value)) return [];
  const text = (entry: unknown) => (typeof entry === "string" ? entry : undefined);
  return value.flatMap((raw): MindooDBAppShelfSnippet[] => {
    const entry = (raw ?? {}) as Record<string, unknown>;
    const body = text(entry.text);
    if (body === undefined) return [];
    const from = entry.from as MindooDBAppIncomingSender | undefined;
    return [
      {
        title: text(entry.title) ?? "",
        text: body,
        ...(text(entry.html) !== undefined ? { html: text(entry.html)! } : {}),
        ...(text(entry.markdown) !== undefined ? { markdown: text(entry.markdown)! } : {}),
        ...(cleanClipboardOffers(entry.offers) ? { offers: cleanClipboardOffers(entry.offers)! } : {}),
        pinned: entry.pinned === true,
        ...(from && typeof from.appId === "string" && typeof from.label === "string" ? { from: { ...from } } : {}),
      },
    ];
  });
}

/** The snippet as it goes to Haven; throws when it is not one. */
export function cleanShelfSnippet(snippet: MindooDBAppShelfSnippetInput): MindooDBAppShelfSnippetInput {
  if (!snippet || typeof snippet.text !== "string") {
    throw new TypeError("shelf.put needs a snippet with text.");
  }
  const clean: MindooDBAppShelfSnippetInput = {
    text: snippet.text,
    ...(typeof snippet.html === "string" && snippet.html ? { html: snippet.html } : {}),
    ...(typeof snippet.markdown === "string" && snippet.markdown ? { markdown: snippet.markdown } : {}),
    ...(cleanClipboardOffers(snippet.offers) ? { offers: cleanClipboardOffers(snippet.offers)! } : {}),
    ...(typeof snippet.title === "string" && snippet.title.trim() ? { title: snippet.title.trim().slice(0, 200) } : {}),
  };
  const encoder = new TextEncoder();
  const bytes = [clean.text, clean.html ?? "", clean.markdown ?? "", ...(clean.offers ?? []).map((offer) => offer.data)].reduce((total, part) => total + encoder.encode(part).byteLength, 0);
  if (bytes > MINDOODB_APP_SHELF_SNIPPET_MAX_BYTES) {
    throw new RangeError(`The snippet is larger than ${MINDOODB_APP_SHELF_SNIPPET_MAX_BYTES} bytes.`);
  }
  return clean;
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

  async put(snippet: MindooDBAppShelfSnippetInput): Promise<MindooDBAppShelfPutResult> {
    const clean = cleanShelfSnippet(snippet);
    try {
      const result = await this.rpc.call<{ status?: string; message?: string } | null>("shelf.put", { snippet: clean });
      if (result?.status === "accepted") return { status: "accepted" };
      return { status: "rejected", ...(typeof result?.message === "string" ? { message: result.message } : {}) };
    } catch (error) {
      if (isUnknownMethod(error)) return { status: "unavailable" };
      throw error;
    }
  }

  async pickText(options: { multiple?: boolean } = {}): Promise<MindooDBAppShelfSnippet[]> {
    try {
      const result = await this.rpc.call<{ snippets?: unknown } | null>("shelf.pickText", { multiple: options.multiple === true });
      return toShelfSnippets(result?.snippets);
    } catch (error) {
      if (isUnknownMethod(error)) return [];
      throw error;
    }
  }
}
