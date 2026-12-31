import {
  MINDOODB_APP_SHELF_SNIPPET_MAX_BYTES,
  type MindooDBAppIncomingSender,
  type MindooDBAppShelfAddInput,
  type MindooDBAppShelfApi,
  type MindooDBAppShelfContent,
  type MindooDBAppShelfEntry,
  type MindooDBAppShelfFileAvailability,
  type MindooDBAppShelfFolder,
  type MindooDBAppShelfItem,
  type MindooDBAppShelfManageApi,
  type MindooDBAppShelfState,
  type MindooDBAppShelfPutResult,
  type MindooDBAppShelfSearchResult,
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

const AVAILABILITY_STATES = new Set(["local", "remote", "queued", "downloading", "error"]);

/** A file's availability from Haven, checked; `null` when it is not one. */
export function toShelfAvailability(value: unknown): MindooDBAppShelfFileAvailability | null {
  const raw = (value ?? null) as Record<string, unknown> | null;
  if (!raw || typeof raw.state !== "string" || !AVAILABILITY_STATES.has(raw.state)) return null;
  return {
    state: raw.state as MindooDBAppShelfFileAvailability["state"],
    bytesLocal: Number(raw.bytesLocal) || 0,
    pinned: raw.pinned === true,
    ...(typeof raw.error === "string" ? { error: raw.error } : {}),
  };
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

/** An entry from Haven, checked; `null` when it is not one. */
export function toShelfEntry(value: unknown): MindooDBAppShelfEntry | null {
  const raw = (value ?? {}) as Record<string, unknown>;
  if (typeof raw.id !== "string" || typeof raw.name !== "string" || typeof raw.tenantId !== "string") {
    return null;
  }
  const from = raw.from as MindooDBAppIncomingSender | undefined;
  const formats = Array.isArray(raw.formats)
    ? raw.formats.filter((format): format is "html" | "markdown" => format === "html" || format === "markdown")
    : [];
  return {
    id: raw.id,
    tenantId: raw.tenantId,
    tenantLabel: typeof raw.tenantLabel === "string" ? raw.tenantLabel : "",
    name: raw.name,
    type: typeof raw.type === "string" ? raw.type : "application/octet-stream",
    kind: raw.kind === "text" || raw.kind === "url" ? raw.kind : "file",
    size: Number(raw.size) || 0,
    addedAt: Number(raw.addedAt) || 0,
    pinned: raw.pinned === true,
    ...(raw.storage === "local" || raw.storage === "onDemand" || raw.storage === "remote" ? { storage: raw.storage } : {}),
    ...(toShelfAvailability(raw.availability) ? { availability: toShelfAvailability(raw.availability)! } : {}),
    ...(typeof raw.preview === "string" ? { preview: raw.preview } : {}),
    ...(formats.length ? { formats } : {}),
    ...(from && typeof from.appId === "string" && typeof from.label === "string" ? { from: { ...from } } : {}),
    ...(Array.isArray(raw.folders) ? { folders: strings(raw.folders) } : {}),
    ...(Number(raw.trashedAt) > 0 ? { trashedAt: Number(raw.trashedAt) } : {}),
    ...(Number(raw.expiresAt) > 0 ? { expiresAt: Number(raw.expiresAt) } : {}),
  };
}

function toShelfEntries(value: unknown): MindooDBAppShelfEntry[] {
  return Array.isArray(value)
    ? value.map(toShelfEntry).filter((entry): entry is MindooDBAppShelfEntry => entry !== null)
    : [];
}

/** The shelf's state from Haven, checked. */
export function toShelfState(value: unknown): MindooDBAppShelfState {
  const raw = (value ?? {}) as Record<string, unknown>;
  const limits = (raw.limits ?? {}) as Record<string, unknown>;
  return {
    entries: toShelfEntries(raw.entries),
    tenants: Array.isArray(raw.tenants)
      ? raw.tenants.flatMap((tenant) => {
          const entry = (tenant ?? {}) as Record<string, unknown>;
          return typeof entry.tenantId === "string"
            ? [{ tenantId: entry.tenantId, label: typeof entry.label === "string" ? entry.label : "" }]
            : [];
        })
      : [],
    targetTenantId: typeof raw.targetTenantId === "string" ? raw.targetTenantId : null,
    limits: {
      maxItems: Number(limits.maxItems) || 0,
      maxBytes: Number(limits.maxBytes) || 0,
      ...(Number(limits.maxFileBytes) > 0 ? { maxFileBytes: Number(limits.maxFileBytes) } : {}),
      ...(Number(limits.trashDays) > 0 ? { trashDays: Number(limits.trashDays) } : {}),
    },
    // Left out by a Haven that has neither: the app keeps to `remove` there.
    ...(Array.isArray(raw.folders)
      ? {
          folders: raw.folders.flatMap((folder): MindooDBAppShelfFolder[] => {
            const entry = (folder ?? {}) as Record<string, unknown>;
            return typeof entry.tenantId === "string" && typeof entry.path === "string" && entry.path
              ? [{ tenantId: entry.tenantId, path: entry.path }]
              : [];
          }),
        }
      : {}),
    ...(Array.isArray(raw.trash) ? { trash: toShelfEntries(raw.trash) } : {}),
  };
}

/** An item to add as it crosses the bridge: bytes instead of a Blob. */
export interface MindooDBAppShelfAddPayloadItem extends Omit<MindooDBAppShelfAddInput, "file"> {
  data?: ArrayBuffer;
}

export async function toShelfAddPayload(inputs: readonly MindooDBAppShelfAddInput[]): Promise<MindooDBAppShelfAddPayloadItem[]> {
  return Promise.all(
    inputs.map(async (input) => {
      if (!input || (input.kind !== "file" && input.kind !== "text" && input.kind !== "url")) {
        throw new TypeError("shelf.manage.add needs items of kind file, text or url.");
      }
      if (input.kind === "file" && !(input.file instanceof Blob)) {
        throw new TypeError("A file for the shelf needs its bytes in `file`.");
      }
      if (input.kind !== "file" && typeof input.text !== "string") {
        throw new TypeError("A text or link for the shelf needs `text`.");
      }
      const { file, ...rest } = input;
      const fileName = file instanceof File ? file.name : undefined;
      return {
        ...rest,
        offers: cleanClipboardOffers(rest.offers),
        ...(file ? { data: await file.arrayBuffer(), type: input.type || file.type || "application/octet-stream" } : {}),
        ...(rest.name ? {} : fileName ? { name: fileName } : {}),
      };
    }),
  );
}

function tenantParam(options: { tenantId?: string } | undefined): { tenantId?: string } {
  return options?.tenantId ? { tenantId: String(options.tenantId) } : {};
}

/** `session.shelf.manage`: Haven's own shelf app lists and changes the shelf. */
export class MindooDBAppShelfManageApiImpl implements MindooDBAppShelfManageApi {
  constructor(private readonly rpc: PortRpcClient) {}

  async state(): Promise<MindooDBAppShelfState> {
    return toShelfState(await this.rpc.call<unknown>("shelf.state", {}));
  }

  async read(id: string): Promise<MindooDBAppShelfContent | null> {
    const result = await this.rpc.call<{ entry?: unknown; data?: unknown; snippet?: unknown } | null>("shelf.read", { id: String(id) });
    const entry = toShelfEntry(result?.entry);
    if (!entry || result?.data === undefined) return null;
    const [snippet] = result.snippet ? toShelfSnippets([result.snippet]) : [];
    return {
      entry,
      file: new File([toBlobPart(result.data)], entry.name, { type: entry.type }),
      ...(snippet ? { snippet } : {}),
    };
  }

  async add(inputs: MindooDBAppShelfAddInput[], options: { tenantId?: string } = {}): Promise<MindooDBAppShelfEntry[]> {
    const items = await toShelfAddPayload(inputs);
    const result = await this.rpc.call<{ entries?: unknown[] } | null>("shelf.add", {
      items,
      ...(options.tenantId ? { tenantId: String(options.tenantId) } : {}),
    });
    return toShelfEntries(result?.entries);
  }

  async remove(ids: string[]): Promise<void> {
    await this.rpc.call("shelf.remove", { ids: ids.map(String) });
  }

  async trash(ids: string[]): Promise<void> {
    await this.rpc.call("shelf.trash", { ids: ids.map(String) });
  }

  async restore(ids: string[]): Promise<void> {
    await this.rpc.call("shelf.restore", { ids: ids.map(String) });
  }

  async emptyTrash(options: { tenantId?: string } = {}): Promise<void> {
    await this.rpc.call("shelf.emptyTrash", tenantParam(options));
  }

  async assignFolders(ids: string[], change: { add?: string[]; remove?: string[] }): Promise<void> {
    await this.rpc.call("shelf.assignFolders", {
      ids: ids.map(String),
      add: strings(change?.add),
      remove: strings(change?.remove),
    });
  }

  async createFolder(path: string, options: { tenantId?: string } = {}): Promise<void> {
    await this.rpc.call("shelf.createFolder", { path: String(path), ...tenantParam(options) });
  }

  async renameFolder(path: string, name: string, options: { tenantId?: string } = {}): Promise<void> {
    await this.rpc.call("shelf.renameFolder", { path: String(path), name: String(name), ...tenantParam(options) });
  }

  async removeFolder(path: string, options: { tenantId?: string } = {}): Promise<void> {
    await this.rpc.call("shelf.removeFolder", { path: String(path), ...tenantParam(options) });
  }

  async search(query: string): Promise<MindooDBAppShelfSearchResult> {
    const result = await this.rpc.call<{ ids?: unknown; complete?: unknown } | null>("shelf.search", { query: String(query) });
    return { ids: strings(result?.ids), complete: result?.complete === true };
  }

  async availability(ids: string[]): Promise<Record<string, MindooDBAppShelfFileAvailability>> {
    const result = await this.rpc.call<{ availability?: Record<string, unknown> } | null>("shelf.availability", { ids: ids.map(String) });
    return Object.fromEntries(
      Object.entries(result?.availability ?? {}).flatMap(([id, value]) => {
        const availability = toShelfAvailability(value);
        return availability ? [[id, availability] as const] : [];
      }),
    );
  }

  async setPinned(id: string, pinned: boolean): Promise<void> {
    await this.rpc.call("shelf.setPinned", { id: String(id), pinned: pinned === true });
  }

  async updateText(id: string, input: { title?: string; text: string; markdown?: string }): Promise<void> {
    if (!input || typeof input.text !== "string") {
      throw new TypeError("shelf.manage.updateText needs text.");
    }
    await this.rpc.call("shelf.updateText", {
      id: String(id),
      text: input.text,
      ...(typeof input.title === "string" ? { title: input.title } : {}),
      ...(typeof input.markdown === "string" ? { markdown: input.markdown } : {}),
    });
  }

  async rename(id: string, name: string): Promise<void> {
    const clean = typeof name === "string" ? name.trim() : "";
    if (!clean) {
      throw Object.assign(new Error("shelf.manage.rename needs a name."), { code: "invalid-name" });
    }
    await this.rpc.call("shelf.rename", { id: String(id), name: clean });
  }

  async setTargetTenant(tenantId: string): Promise<void> {
    await this.rpc.call("shelf.setTargetTenant", { tenantId: String(tenantId) });
  }

  onChange(listener: () => void): () => void {
    return this.rpc.addMessageListener((message) => {
      if (message.kind === "shelf-changed") {
        listener();
      }
    });
  }

  onAvailabilityChange(listener: (id: string, availability: MindooDBAppShelfFileAvailability) => void): () => void {
    return this.rpc.addMessageListener((message) => {
      if (message.kind !== "shelf-availability" || typeof message.id !== "string") return;
      const availability = toShelfAvailability(message.availability);
      if (availability) listener(message.id, availability);
    });
  }
}

/** `session.shelf`: the user picks items from Haven's shelf for this app. */
export class MindooDBAppShelfApiImpl implements MindooDBAppShelfApi {
  public readonly manage: MindooDBAppShelfManageApiImpl;

  constructor(private readonly rpc: PortRpcClient) {
    this.manage = new MindooDBAppShelfManageApiImpl(rpc);
  }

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
