/**
 * Sending content between apps, as the mocks play Haven:
 *
 * - `session.apps` of the app under test: `targets()` answers the targets a test
 *   set, `send()` records the payload and answers what the test chose.
 * - Incoming content over the bridge (fake host, browser test host): content is
 *   pushed only after the app called `incoming.subscribe`, like Haven, and the
 *   app's answer (with `reply`) settles the promise of `emit`.
 *
 * @module mockSendApps
 */
import { replyOffers } from "../client/incomingContent";
import { cleanClipboardContent } from "../client/clipboard";
import { cleanShelfSnippet, toShelfSnippets, type MindooDBAppShelfAddPayloadItem } from "../client/shelf";
import { toSendPayload, type MindooDBAppSendPayload } from "../client/sendToApp";
import type {
  MindooDBAppBridgeIncomingContentMessage,
  MindooDBAppBridgePortMessage,
  MindooDBAppContentOffer,
  MindooDBAppIncomingContentInfo,
  MindooDBAppIncomingItemInfo,
  MindooDBAppIncomingResult,
  MindooDBAppIncomingSender,
  MindooDBAppIncomingSource,
  MindooDBAppOpenAppInput,
  MindooDBAppOpenAppResult,
  MindooDBAppSendApi,
  MindooDBAppShelfAddInput,
  MindooDBAppShelfContent,
  MindooDBAppShelfEntry,
  MindooDBAppShelfState,
  MindooDBAppSendHints,
  MindooDBAppSendInput,
  MindooDBAppSendResult,
  MindooDBAppSendTarget,
  MindooDBAppSendTargetQuery,
  MindooDBAppShelfApi,
  MindooDBAppClipboardApi,
  MindooDBAppClipboardContent,
  MindooDBAppClipboardOutcome,
  MindooDBAppClipboardStatus,
  MindooDBAppClipboardWriteResult,
  MindooDBAppShelfItem,
  MindooDBAppShelfSnippet,
  MindooDBAppShelfSnippetInput,
  MindooDBAppAttachmentStorage,
  MindooDBAppShelfFileAvailability,
} from "../types";

/** A send the app made, with its files' bytes. */
export interface MockSentContent {
  offers: MindooDBAppContentOffer[];
  files: Array<{ name: string; type: string; size: number; data: Uint8Array }>;
  targetId?: string;
  source?: { databaseId: string; docId: string };
  hints?: MindooDBAppSendHints;
}

export interface MockSendAppsController {
  /** What `session.apps.targets()` answers (default: none). */
  setTargets(targets: MindooDBAppSendTarget[]): void;
  /** Every `session.apps.send()`, oldest first. */
  sent(): MockSentContent[];
  /** What `send()` answers (default `{ status: "accepted" }`); a function sees the send. */
  answerSend(answer: MindooDBAppSendResult | ((sent: MockSentContent) => MindooDBAppSendResult | Promise<MindooDBAppSendResult>)): void;
  /** Every `session.apps.open()`, oldest first. */
  opened(): MindooDBAppOpenAppInput[];
  /** What `open()` answers (default `{ status: "opened" }`); a function sees the request. */
  answerOpen(answer: MindooDBAppOpenAppResult | ((input: MindooDBAppOpenAppInput) => MindooDBAppOpenAppResult | Promise<MindooDBAppOpenAppResult>)): void;
}

/** `session.apps` for tests: the targets are what the test sets. */
export function createMockSendApps() {
  let targets: MindooDBAppSendTarget[] = [];
  const sentLog: MockSentContent[] = [];
  let answer: Parameters<MockSendAppsController["answerSend"]>[0] = { status: "accepted" };
  const openLog: MindooDBAppOpenAppInput[] = [];
  let openAnswer: Parameters<MockSendAppsController["answerOpen"]>[0] = { status: "opened" };

  async function openApp(input: MindooDBAppOpenAppInput): Promise<MindooDBAppOpenAppResult> {
    const entry: MindooDBAppOpenAppInput = {
      appId: String(input?.appId ?? ""),
      ...(input?.databaseId ? { databaseId: String(input.databaseId) } : {}),
      ...(input?.databaseId && input.docId ? { docId: String(input.docId) } : {}),
      ...(input?.installUrl ? { installUrl: String(input.installUrl) } : {}),
    };
    openLog.push(entry);
    return typeof openAnswer === "function" ? await openAnswer({ ...entry }) : { ...openAnswer };
  }

  function record(payload: MindooDBAppSendPayload): MockSentContent {
    const entry: MockSentContent = {
      offers: payload.offers.map((offer) => ({ ...offer })),
      files: payload.files.map((file) => ({ name: file.name, type: file.type, size: file.data.byteLength, data: file.data })),
      ...(payload.targetId ? { targetId: payload.targetId } : {}),
      ...(payload.source ? { source: { ...payload.source } } : {}),
      ...(payload.hints ? { hints: payload.hints } : {}),
    };
    sentLog.push(entry);
    return entry;
  }

  async function answerFor(entry: MockSentContent): Promise<MindooDBAppSendResult> {
    if (entry.targetId && !targets.some((target) => target.targetId === entry.targetId)) {
      return { status: "unavailable", message: `Unknown target ${entry.targetId}.` };
    }
    return typeof answer === "function" ? await answer(entry) : { ...answer };
  }

  function listTargets(_query: MindooDBAppSendTargetQuery): MindooDBAppSendTarget[] {
    return targets.map((target) => ({ ...target }));
  }

  const api: MindooDBAppSendApi = {
    async targets(query) {
      return listTargets(query);
    },
    async send(input: MindooDBAppSendInput) {
      return await answerFor(record(await toSendPayload(input)));
    },
    async open(input: MindooDBAppOpenAppInput) {
      if (!input?.appId?.trim()) throw new TypeError("apps.open needs an appId.");
      return await openApp(input);
    },
  };

  async function dispatch(method: string, params: unknown) {
    switch (method) {
      case "apps.sendTargets":
        return { result: listTargets((params ?? {}) as MindooDBAppSendTargetQuery) };
      case "apps.send":
        return { result: await answerFor(record(params as MindooDBAppSendPayload)) };
      case "apps.open":
        return { result: await openApp((params ?? {}) as MindooDBAppOpenAppInput) };
      default:
        return undefined;
    }
  }

  const controller: MockSendAppsController = {
    setTargets(next) {
      targets = next.map((target) => ({ ...target }));
    },
    sent: () => sentLog.map((entry) => ({ ...entry, offers: entry.offers.map((offer) => ({ ...offer })), files: [...entry.files] })),
    answerSend(next) {
      answer = next;
    },
    opened: () => openLog.map((entry) => ({ ...entry })),
    answerOpen(next) {
      openAnswer = next;
    },
  };

  /** An attachment the app sent with `attachments.sendToApp`: recorded and answered like a send. */
  async function sendFile(
    file: { name: string; type: string; data: Uint8Array },
    options: { targetId?: string; source?: { databaseId: string; docId: string }; hints?: MindooDBAppSendHints } = {},
  ): Promise<MindooDBAppSendResult> {
    return await answerFor(
      record({
        offers: [],
        files: [file],
        ...(options.targetId ? { targetId: options.targetId } : {}),
        ...(options.source ? { source: options.source } : {}),
        ...(options.hints ? { hints: options.hints } : {}),
      } as MindooDBAppSendPayload),
    );
  }

  return { api, dispatch, controller, sendFile };
}

/** An item a test puts on the mock shelf. */
export interface MockShelfInput {
  name: string;
  type?: string;
  kind?: "file" | "text" | "url";
  data: Blob | string;
  from?: MindooDBAppIncomingSender;
  /** Folder paths the item is in (`shelf.manage`). */
  folders?: string[];
  /** Epoch milliseconds (default: now). */
  addedAt?: number;
  /** The shelf it is on (default: the target tenant). */
  tenantId?: string;
}

export interface MockShelfController {
  /** Puts items on the shelf, as the user would from another app. */
  put(items: MockShelfInput[]): void;
  /** What is on the shelf. */
  items(): Array<{ name: string; type: string; kind: "file" | "text" | "url" }>;
  /** Every `shelf.pick` the app made, oldest first. */
  picks(): Array<{ types: string[]; multiple: boolean }>;
  /**
   * Which items the user picks (default: every item the app takes, or the first
   * one for `multiple: false`); `null` = the user cancels.
   */
  answerPick(answer: ((items: MindooDBAppShelfItem[]) => MindooDBAppShelfItem[] | null) | null): void;
  /** Whether picked items leave the shelf (default true, as Haven's checkbox). */
  removeAfterPick(remove: boolean): void;
  /** Text snippets on the shelf, newest first: the app's `shelf.put` and the test's {@link putSnippet}. */
  snippets(): MindooDBAppShelfSnippet[];
  /** Puts a snippet on the shelf, as the user would from another app. */
  putSnippet(snippet: MindooDBAppShelfSnippetInput & { pinned?: boolean; from?: MindooDBAppIncomingSender }): void;
  /** Every `shelf.pickText` the app made, oldest first. */
  textPicks(): Array<{ multiple: boolean }>;
  /**
   * Which snippets the user picks in `shelf.pickText` (default: the newest one,
   * or all for `multiple: true`); `null` = the user cancels.
   */
  answerPickText(answer: ((snippets: MindooDBAppShelfSnippet[]) => MindooDBAppShelfSnippet[] | null) | null): void;
  /** Every item as `shelf.manage` (the shelf app) sees it, newest first. */
  entries(): MindooDBAppShelfEntry[];
  /** The tenants with a shelf (default: one, "Test tenant"); the first is the target unless set. */
  setTenants(tenants: Array<{ tenantId: string; label: string }>): void;
  /** Whether `shelf.manage` answers (default true); false plays a Haven that keeps it from this app (`not-allowed`). */
  allowManage(allowed: boolean): void;
  /**
   * Where a tenant's shelf keeps attachment bytes (default `"local"`), as the user
   * sets it on Haven's Sync page. `"onDemand"` makes `shelf.manage` offer pinning.
   */
  setAttachmentStorage(tenantId: string, storage: MindooDBAppAttachmentStorage): void;
  /** Plays a file of an on-demand shelf that is only on the server (`"remote"`) or on the device. */
  setFileState(id: string, state: "local" | "remote"): void;
  /** Creates folders (with their parents) in a tenant's shelf, as made on another device. */
  addFolders(paths: string[], tenantId?: string): void;
  /**
   * The text of a file for `shelf.manage.search`. Files put as a string have it
   * already; others are found by their name only until a test sets it.
   */
  setFileText(id: string, text: string): void;
  /** Plays a large shelf, where `state()` leaves `availability` out (default false). */
  omitAvailability(omit: boolean): void;
  /** Plays a Haven without folders, trash and search (default false). */
  withoutFolders(legacy: boolean): void;
}

interface MockManagedItem {
  entry: MindooDBAppShelfEntry;
  file: File;
  snippet?: MindooDBAppShelfSnippet;
  /** Lower-case text for the search. */
  text?: string;
}

/** Folder paths as Haven keeps them: levels trimmed, empty ones dropped. */
function cleanFolderPath(path: string): string {
  return path
    .split("\\")
    .map((level) => level.trim())
    .filter(Boolean)
    .join("\\");
}

/** `"A\\B\\C"` → `["A", "A\\B", "A\\B\\C"]`. */
function withParents(path: string): string[] {
  const levels = path.split("\\");
  return levels.map((_, index) => levels.slice(0, index + 1).join("\\"));
}

const SHELF_TRASH_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

function shelfError(code: string, message: string) {
  return Object.assign(new Error(message), { code });
}

function notAllowedError() {
  return Object.assign(new Error("Only Haven's shelf app manages the shelf."), { code: "not-allowed" });
}

/** Haven's shelf as the mocks play it (`session.shelf.pick`, and `shelf.manage` for the shelf app). */
export function createMockShelf() {
  // --- shelf.manage: every item with its tenant, as the shelf app sees them ---
  let tenants: Array<{ tenantId: string; label: string }> = [{ tenantId: "tenant-test", label: "Test tenant" }];
  let targetTenantId: string | null = null;
  let manageAllowed = true;
  let managed: MockManagedItem[] = [];
  let nextId = 0;
  const changeListeners = new Set<() => void>();
  const changed = () => changeListeners.forEach((listener) => listener());
  const storageByTenant = new Map<string, MindooDBAppAttachmentStorage>();
  const storageOf = (tenantId: string) => storageByTenant.get(tenantId) ?? "local";
  const foldersByTenant = new Map<string, Set<string>>();
  let availabilityOmitted = false;
  let legacy = false;
  const availabilityListeners = new Set<(id: string, availability: MindooDBAppShelfFileAvailability) => void>();
  function setAvailability(item: MockManagedItem, availability: MindooDBAppShelfFileAvailability) {
    item.entry = { ...item.entry, availability, pinned: availability.pinned };
    availabilityListeners.forEach((listener) => listener(item.entry.id, { ...availability }));
  }
  /** The entry as `shelf.manage` reports it: files carry their tenant's storage. */
  const reported = (item: MockManagedItem): MindooDBAppShelfEntry => {
    const entry: MindooDBAppShelfEntry = {
      ...item.entry,
      tenantLabel: tenantLabel(item.entry.tenantId),
      ...(item.entry.kind === "file" ? { storage: storageOf(item.entry.tenantId) } : {}),
    };
    if (legacy) {
      delete entry.folders;
      delete entry.trashedAt;
      delete entry.expiresAt;
    } else {
      entry.folders = [...(entry.folders ?? [])].sort((a, b) => a.localeCompare(b));
    }
    if (availabilityOmitted) delete entry.availability;
    return entry;
  };
  const target = () => (targetTenantId && tenants.some((t) => t.tenantId === targetTenantId) ? targetTenantId : tenants[0]?.tenantId ?? "tenant-test");
  const tenantLabel = (tenantId: string) => tenants.find((t) => t.tenantId === tenantId)?.label ?? "";

  /** The path as the tenant's folder is spelled; created with its parents when missing. */
  function ensureFolder(tenantId: string, input: string): string | null {
    const path = cleanFolderPath(input);
    if (!path) return null;
    const known = foldersByTenant.get(tenantId) ?? new Set<string>();
    foldersByTenant.set(tenantId, known);
    let spelled = "";
    for (const level of path.split("\\")) {
      const next = spelled ? `${spelled}\\${level}` : level;
      spelled = [...known].find((folder) => folder.toLowerCase() === next.toLowerCase()) ?? next;
      known.add(spelled);
    }
    return spelled;
  }

  const sameFolder = (left: string, right: string) => left.toLowerCase() === cleanFolderPath(right).toLowerCase();
  const isInside = (path: string, folder: string) => path === folder || path.startsWith(`${folder}\\`);

  /** The folder as spelled in each tenant that has it. */
  function foldersNamed(path: string, tenantId?: string) {
    return [...foldersByTenant].flatMap(([tenant, known]) => {
      if (tenantId && tenant !== tenantId) return [];
      const folder = [...known].find((entry) => sameFolder(entry, path));
      return folder ? [{ tenant, known, folder }] : [];
    });
  }

  function addManaged(
    input: Omit<MindooDBAppShelfAddInput, "file"> & { file?: Blob },
    tenantId = target(),
    now = Date.now(),
  ): MindooDBAppShelfEntry {
    const text = input.kind === "file" ? undefined : input.text ?? "";
    const name =
      input.name?.trim() ||
      (input.file instanceof File ? input.file.name : "") ||
      (text !== undefined ? text.split("\n")[0]!.trim().slice(0, 80) : "") ||
      (input.kind === "file" ? "file" : "Text");
    const type = input.kind === "file" ? input.type || input.file?.type || "application/octet-stream" : input.kind === "url" ? "text/uri-list" : "text/plain";
    const file =
      input.kind === "file" ? new File([input.file ?? new Blob()], name, { type }) : new File([text ?? ""], name, { type });
    const formats = (["html", "markdown"] as const).filter((format) => typeof input[format] === "string" && input[format]);
    const entry: MindooDBAppShelfEntry = {
      id: `mock-shelf-${++nextId}`,
      tenantId,
      tenantLabel: tenantLabel(tenantId),
      name,
      type,
      kind: input.kind,
      size: file.size,
      addedAt: now,
      pinned: false,
      // The user's own uploads stay on the device, also in an on-demand shelf.
      ...(input.kind === "file" ? { availability: { state: "local" as const, bytesLocal: file.size, pinned: false } } : {}),
      ...(text !== undefined ? { preview: text.slice(0, 280) } : {}),
      ...(formats.length ? { formats: [...formats] } : {}),
      ...(input.from ? { from: { ...input.from } } : {}),
      folders: legacy ? [] : [...new Set((input.folders ?? []).flatMap((path) => ensureFolder(tenantId, path) ?? []))],
    };
    const snippet: MindooDBAppShelfSnippet | undefined =
      text !== undefined
        ? {
            title: name,
            text,
            ...(input.html ? { html: input.html } : {}),
            ...(input.markdown ? { markdown: input.markdown } : {}),
            ...(input.offers?.length ? { offers: input.offers.map((offer) => ({ ...offer })) } : {}),
            pinned: false,
            ...(input.from ? { from: { ...input.from } } : {}),
          }
        : undefined;
    const item: MockManagedItem = { entry, file, ...(snippet ? { snippet } : {}) };
    if (text !== undefined) item.text = text.toLowerCase();
    managed = [item, ...managed];
    return reported(item);
  }

  function findManaged(id: string) {
    return managed.find((item) => item.entry.id === id) ?? null;
  }

  const manageState = (): MindooDBAppShelfState => ({
    entries: managed.filter((item) => legacy || !item.entry.trashedAt).map(reported),
    tenants: tenants.map((t) => ({ ...t })),
    targetTenantId: target(),
    ...(legacy
      ? { limits: { maxItems: 100, maxBytes: 200 * 1024 * 1024 } }
      : {
          limits: { maxItems: 2000, maxBytes: 1024 ** 3, maxFileBytes: 200 * 1024 * 1024, trashDays: SHELF_TRASH_DAYS },
          folders: tenants.flatMap(({ tenantId }) =>
            [...(foldersByTenant.get(tenantId) ?? [])].sort((a, b) => a.localeCompare(b)).map((path) => ({ tenantId, path })),
          ),
          trash: managed
            .filter((item) => item.entry.trashedAt)
            .sort((a, b) => b.entry.trashedAt! - a.entry.trashedAt!)
            .map(reported),
        }),
  });

  /** For the calls a Haven without folders does not know. */
  function requireFolders() {
    if (!manageAllowed) throw notAllowedError();
    if (legacy) throw shelfError("method-not-found", "This Haven has no folders on the shelf.");
  }

  const manage = {
    async state() {
      if (!manageAllowed) throw notAllowedError();
      return manageState();
    },
    async read(id: string): Promise<MindooDBAppShelfContent | null> {
      if (!manageAllowed) throw notAllowedError();
      const item = findManaged(id);
      return item ? { entry: reported(item), file: item.file, ...(item.snippet ? { snippet: { ...item.snippet } } : {}) } : null;
    },
    async add(inputs: MindooDBAppShelfAddInput[], options: { tenantId?: string } = {}) {
      if (!manageAllowed) throw notAllowedError();
      const added = inputs.map((input) => addManaged(input, options.tenantId ?? target()));
      changed();
      return added;
    },
    async remove(ids: string[]) {
      if (!manageAllowed) throw notAllowedError();
      managed = managed.filter((item) => !ids.includes(item.entry.id));
      changed();
    },
    async trash(ids: string[]) {
      requireFolders();
      const now = Date.now();
      for (const item of managed) {
        if (ids.includes(item.entry.id) && !item.entry.trashedAt) {
          item.entry = { ...item.entry, trashedAt: now, expiresAt: now + SHELF_TRASH_DAYS * DAY_MS };
        }
      }
      changed();
    },
    async restore(ids: string[]) {
      requireFolders();
      for (const item of managed) {
        if (ids.includes(item.entry.id)) {
          const { trashedAt: _trashedAt, expiresAt: _expiresAt, ...entry } = item.entry;
          item.entry = entry;
        }
      }
      changed();
    },
    async emptyTrash(options: { tenantId?: string } = {}) {
      requireFolders();
      managed = managed.filter(
        (item) => !item.entry.trashedAt || (options.tenantId !== undefined && item.entry.tenantId !== options.tenantId),
      );
      changed();
    },
    async assignFolders(ids: string[], change: { add?: string[]; remove?: string[] }) {
      requireFolders();
      for (const item of managed) {
        if (!ids.includes(item.entry.id)) continue;
        const kept = (item.entry.folders ?? []).filter((path) => !(change.remove ?? []).some((gone) => sameFolder(path, gone)));
        const added = (change.add ?? []).flatMap((path) => ensureFolder(item.entry.tenantId, path) ?? []);
        item.entry = { ...item.entry, folders: [...new Set([...kept, ...added])] };
      }
      changed();
    },
    async createFolder(path: string, options: { tenantId?: string } = {}) {
      requireFolders();
      if (!ensureFolder(options.tenantId ?? target(), path)) throw shelfError("invalid-name", "The folder needs a name.");
      changed();
    },
    async renameFolder(path: string, name: string, options: { tenantId?: string } = {}) {
      requireFolders();
      const clean = name.trim();
      if (!clean || clean.includes("\\")) throw shelfError("invalid-name", "The folder needs a name without a backslash.");
      const targets = foldersNamed(path, options.tenantId).map((entry) => {
        const parent = entry.folder.includes("\\") ? entry.folder.slice(0, entry.folder.lastIndexOf("\\") + 1) : "";
        return { ...entry, renamed: `${parent}${clean}` };
      });
      if (targets.some(({ known, folder, renamed }) => [...known].some((other) => other !== folder && sameFolder(other, renamed)))) {
        throw shelfError("folder-exists", "There is already a folder of that name.");
      }
      for (const { tenant, known, folder, renamed } of targets) {
        const moved = (entry: string) => (isInside(entry, folder) ? `${renamed}${entry.slice(folder.length)}` : entry);
        foldersByTenant.set(tenant, new Set([...known].map(moved)));
        for (const item of managed) {
          if (item.entry.tenantId === tenant) item.entry = { ...item.entry, folders: (item.entry.folders ?? []).map(moved) };
        }
      }
      changed();
    },
    async removeFolder(path: string, options: { tenantId?: string } = {}) {
      requireFolders();
      for (const { tenant, known, folder } of foldersNamed(path, options.tenantId)) {
        foldersByTenant.set(tenant, new Set([...known].filter((entry) => !isInside(entry, folder))));
        for (const item of managed) {
          if (item.entry.tenantId === tenant) {
            item.entry = { ...item.entry, folders: (item.entry.folders ?? []).filter((entry) => !isInside(entry, folder)) };
          }
        }
      }
      changed();
    },
    async search(query: string) {
      requireFolders();
      const words = query.toLowerCase().split(/\s+/).filter(Boolean);
      const inName = (item: MockManagedItem) => words.every((word) => item.entry.name.toLowerCase().includes(word));
      const found = managed.filter(
        (item) =>
          words.length > 0 &&
          !item.entry.trashedAt &&
          words.every((word) => `${item.entry.name.toLowerCase()}\n${item.text ?? ""}`.includes(word)),
      );
      // A match in the name is the better one, as in Haven.
      found.sort((a, b) => Number(inName(b)) - Number(inName(a)));
      return { ids: found.map((item) => item.entry.id), complete: true };
    },
    async availability(ids: string[]) {
      requireFolders();
      return Object.fromEntries(
        managed.flatMap((item) =>
          ids.includes(item.entry.id) && item.entry.availability ? [[item.entry.id, { ...item.entry.availability }]] : [],
        ),
      );
    },
    async setPinned(id: string, pinned: boolean) {
      if (!manageAllowed) throw notAllowedError();
      const item = findManaged(id);
      if (!item) return;
      if (item.entry.kind !== "file") {
        throw Object.assign(new Error("Only files can be kept on the device."), { code: "unsupported" });
      }
      const size = item.entry.size;
      const current = item.entry.availability ?? { state: "local" as const, bytesLocal: size, pinned: false };
      if (pinned) {
        if (current.state === "local") {
          setAvailability(item, { ...current, pinned: true });
        } else {
          // As Haven: queued at once, the download finishes in the background.
          setAvailability(item, { state: "queued", bytesLocal: 0, pinned: true });
          queueMicrotask(() => setAvailability(item, { state: "local", bytesLocal: size, pinned: true }));
        }
      } else {
        // Freed only where files load on demand (and the server has them).
        const onDemand = storageOf(item.entry.tenantId) === "onDemand";
        setAvailability(item, onDemand ? { state: "remote", bytesLocal: 0, pinned: false } : { ...current, pinned: false });
      }
    },
    async updateText(id: string, input: { title?: string; text: string; markdown?: string }) {
      if (!manageAllowed) throw notAllowedError();
      const item = findManaged(id);
      if (item && item.snippet) {
        const title = input.title?.trim() || input.text.split("\n")[0]!.trim().slice(0, 80) || item.entry.name;
        item.snippet = {
          ...item.snippet,
          title,
          text: input.text,
          ...(input.markdown !== undefined ? { markdown: input.markdown } : {}),
        };
        item.text = input.text.toLowerCase();
        item.file = new File([input.text], title, { type: item.entry.type });
        item.entry = { ...item.entry, name: title, preview: input.text.slice(0, 280), size: item.file.size };
      }
      changed();
    },
    async rename(id: string, name: string) {
      if (!manageAllowed) throw notAllowedError();
      const clean = name.trim().slice(0, 255);
      if (!clean) throw Object.assign(new Error("The name is empty."), { code: "invalid-name" });
      const item = findManaged(id);
      if (!item) return;
      item.entry = { ...item.entry, name: clean };
      item.file = new File([item.file], clean, { type: item.file.type });
      if (item.snippet) item.snippet = { ...item.snippet, title: clean };
      changed();
    },
    async setTargetTenant(tenantId: string) {
      if (!manageAllowed) throw notAllowedError();
      targetTenantId = tenantId;
      changed();
    },
    onChange(listener: () => void) {
      changeListeners.add(listener);
      return () => {
        changeListeners.delete(listener);
      };
    },
    onAvailabilityChange(listener: (id: string, availability: MindooDBAppShelfFileAvailability) => void) {
      availabilityListeners.add(listener);
      return () => {
        availabilityListeners.delete(listener);
      };
    },
  };

  let shelf: MindooDBAppShelfItem[] = [];
  const pickLog: Array<{ types: string[]; multiple: boolean }> = [];
  let answer: ((items: MindooDBAppShelfItem[]) => MindooDBAppShelfItem[] | null) | null | undefined;
  let removeAfter = true;

  function matches(type: string, patterns: readonly string[]) {
    return (
      patterns.length === 0 ||
      patterns.some((pattern) => {
        const [pMain, pSub] = pattern.toLowerCase().split("/");
        const [main, sub] = type.toLowerCase().split("/");
        return (pMain === "*" || pMain === main) && (pSub === "*" || pSub === sub);
      })
    );
  }

  function pick(options: { types?: string[]; multiple?: boolean } = {}): MindooDBAppShelfItem[] {
    const request = { types: (options.types ?? []).map((type) => type.toLowerCase()), multiple: options.multiple !== false };
    pickLog.push(request);
    const takeable = shelf.filter((item) => matches(item.type, request.types));
    const chosen =
      answer === null ? null : answer ? answer(takeable) : request.multiple ? takeable : takeable.slice(0, 1);
    if (!chosen || chosen.length === 0) return [];
    if (removeAfter) shelf = shelf.filter((item) => !chosen.includes(item));
    return chosen;
  }

  let snippets: MindooDBAppShelfSnippet[] = [];
  const textPickLog: Array<{ multiple: boolean }> = [];
  let textAnswer: ((snippets: MindooDBAppShelfSnippet[]) => MindooDBAppShelfSnippet[] | null) | null | undefined;

  function putSnippet(input: MindooDBAppShelfSnippetInput & { pinned?: boolean; from?: MindooDBAppIncomingSender }) {
    const clean = cleanShelfSnippet(input);
    addManaged({ kind: "text", name: clean.title, text: clean.text, html: clean.html, markdown: clean.markdown, offers: clean.offers, from: input.from });
    changed();
    const [snippet] = toShelfSnippets([
      { ...clean, title: clean.title ?? clean.text.split("\n")[0]!.trim().slice(0, 80), pinned: input.pinned === true, from: input.from },
    ]);
    snippets = [snippet!, ...snippets];
  }

  function pickText(options: { multiple?: boolean } = {}): MindooDBAppShelfSnippet[] {
    const multiple = options.multiple === true;
    textPickLog.push({ multiple });
    const chosen = textAnswer === null ? null : textAnswer ? textAnswer(snippets) : multiple ? snippets : snippets.slice(0, 1);
    return (chosen ?? []).map((snippet) => ({ ...snippet }));
  }

  const api: MindooDBAppShelfApi = {
    manage,
    async pick(options) {
      return pick(options);
    },
    async put(snippet) {
      putSnippet(snippet);
      return { status: "accepted" };
    },
    async pickText(options) {
      return pickText(options);
    },
  };

  const stringList = (value: unknown) => (Array.isArray(value) ? value.map(String) : []);
  const tenantOption = (input: Record<string, unknown>) => (typeof input.tenantId === "string" ? { tenantId: input.tenantId } : {});

  async function dispatch(method: string, params: unknown) {
    const input = (params ?? {}) as Record<string, unknown>;
    switch (method) {
      case "shelf.state":
        return { result: await manage.state() };
      case "shelf.read": {
        const content = await manage.read(String(input.id));
        if (!content) return { result: null };
        return {
          result: {
            entry: content.entry,
            data: new Uint8Array(await content.file.arrayBuffer()),
            ...(content.snippet ? { snippet: content.snippet } : {}),
          },
        };
      }
      case "shelf.add": {
        const items = (Array.isArray(input.items) ? input.items : []) as MindooDBAppShelfAddPayloadItem[];
        const entries = await manage.add(
          items.map(({ data, ...rest }) => ({
            ...rest,
            ...(data !== undefined ? { file: new Blob([data], { type: rest.type ?? "" }) } : {}),
          })),
          typeof input.tenantId === "string" ? { tenantId: input.tenantId } : {},
        );
        return { result: { entries } };
      }
      case "shelf.remove":
        await manage.remove(Array.isArray(input.ids) ? input.ids.map(String) : []);
        return { result: { ok: true } };
      case "shelf.trash":
        await manage.trash(stringList(input.ids));
        return { result: { ok: true } };
      case "shelf.restore":
        await manage.restore(stringList(input.ids));
        return { result: { ok: true } };
      case "shelf.emptyTrash":
        await manage.emptyTrash(tenantOption(input));
        return { result: { ok: true } };
      case "shelf.assignFolders":
        await manage.assignFolders(stringList(input.ids), { add: stringList(input.add), remove: stringList(input.remove) });
        return { result: { ok: true } };
      case "shelf.createFolder":
        await manage.createFolder(String(input.path), tenantOption(input));
        return { result: { ok: true } };
      case "shelf.renameFolder":
        await manage.renameFolder(String(input.path), String(input.name), tenantOption(input));
        return { result: { ok: true } };
      case "shelf.removeFolder":
        await manage.removeFolder(String(input.path), tenantOption(input));
        return { result: { ok: true } };
      case "shelf.search":
        return { result: await manage.search(String(input.query)) };
      case "shelf.availability":
        return { result: { availability: await manage.availability(stringList(input.ids)) } };
      case "shelf.setPinned":
        await manage.setPinned(String(input.id), input.pinned === true);
        return { result: { ok: true } };
      case "shelf.updateText":
        await manage.updateText(String(input.id), {
          text: String(input.text ?? ""),
          ...(typeof input.title === "string" ? { title: input.title } : {}),
          ...(typeof input.markdown === "string" ? { markdown: input.markdown } : {}),
        });
        return { result: { ok: true } };
      case "shelf.rename":
        await manage.rename(String(input.id), String(input.name ?? ""));
        return { result: { ok: true } };
      case "shelf.setTargetTenant":
        await manage.setTargetTenant(String(input.tenantId));
        return { result: { ok: true } };
    }
    if (method === "shelf.put") {
      putSnippet(((params ?? {}) as { snippet: MindooDBAppShelfSnippetInput }).snippet);
      return { result: { status: "accepted" } };
    }
    if (method === "shelf.pickText") {
      return { result: { snippets: pickText((params ?? {}) as { multiple?: boolean }) } };
    }
    if (method !== "shelf.pick") return undefined;
    const items = pick((params ?? {}) as { types?: string[]; multiple?: boolean });
    return {
      result: {
        items: await Promise.all(
          items.map(async (item) => ({
            name: item.name,
            type: item.type,
            kind: item.kind,
            data: new Uint8Array(await item.file.arrayBuffer()),
            ...(item.from ? { from: item.from } : {}),
          })),
        ),
      },
    };
  }

  const controller: MockShelfController = {
    put(items) {
      shelf = [
        ...items.map((input) => {
          const type = input.type ?? (typeof input.data === "string" ? "text/plain" : input.data.type) ?? "application/octet-stream";
          return {
            name: input.name,
            type: type || "application/octet-stream",
            kind: input.kind ?? (typeof input.data === "string" ? "text" : "file"),
            file: new File([input.data], input.name, { type }),
            ...(input.from ? { from: { ...input.from } } : {}),
          } satisfies MindooDBAppShelfItem;
        }),
        ...shelf,
      ];
      // The shelf app sees them as well.
      for (const input of items) {
        const kind = input.kind ?? (typeof input.data === "string" ? "text" : "file");
        const shared = { kind, name: input.name, from: input.from, folders: input.folders };
        const entry = addManaged(
          kind === "file"
            ? { ...shared, type: input.type, file: typeof input.data === "string" ? new Blob([input.data]) : input.data }
            : { ...shared, text: typeof input.data === "string" ? input.data : "" },
          input.tenantId ?? target(),
          input.addedAt ?? Date.now(),
        );
        if (kind === "file" && typeof input.data === "string") findManaged(entry.id)!.text = input.data.toLowerCase();
      }
      changed();
    },
    items: () => shelf.map((item) => ({ name: item.name, type: item.type, kind: item.kind })),
    picks: () => pickLog.map((entry) => ({ ...entry, types: [...entry.types] })),
    answerPick(next) {
      answer = next;
    },
    removeAfterPick(remove) {
      removeAfter = remove;
    },
    snippets: () => snippets.map((snippet) => ({ ...snippet })),
    putSnippet,
    textPicks: () => textPickLog.map((entry) => ({ ...entry })),
    answerPickText(next) {
      textAnswer = next;
    },
    entries: () => manageState().entries,
    setTenants(next) {
      tenants = next.map((t) => ({ ...t }));
      changed();
    },
    allowManage(allowed) {
      manageAllowed = allowed;
    },
    setAttachmentStorage(tenantId, storage) {
      storageByTenant.set(tenantId, storage);
      changed();
    },
    setFileState(id, state) {
      const item = findManaged(id);
      if (!item || item.entry.kind !== "file") return;
      const pinnedNow = item.entry.availability?.pinned === true;
      setAvailability(item, { state, bytesLocal: state === "local" ? item.entry.size : 0, pinned: pinnedNow });
    },
    addFolders(paths, tenantId = target()) {
      paths.forEach((path) => ensureFolder(tenantId, path));
      changed();
    },
    setFileText(id, text) {
      const item = findManaged(id);
      if (item) item.text = text.toLowerCase();
    },
    omitAvailability(omit) {
      availabilityOmitted = omit;
      changed();
    },
    withoutFolders(value) {
      legacy = value;
      changed();
    },
  };

  /** For the fake host: push `shelf-changed` to the app's ports. */
  const onChange = (listener: () => void) => manage.onChange(listener);

  return { api, dispatch, controller, onChange: manage.onChange, onAvailabilityChange: manage.onAvailabilityChange };
}

/** Content a test hands to the app under test over the bridge. */
export interface MockBridgedIncomingInput {
  acceptId?: string;
  source?: MindooDBAppIncomingSource;
  items?: Array<{ file: Blob; path?: string; name?: string } | { text: string; path?: string; type?: string } | { url: string; path?: string }>;
  /** Content another app sent: its offers by type. */
  offers?: Record<string, string>;
  from?: MindooDBAppIncomingSender;
  hints?: MindooDBAppSendHints;
}

export interface MockIncomingBridgeController {
  /**
   * Hands content to the app (`session.onIncomingContent`), once it subscribed;
   * resolves with its answer, `reply` included.
   */
  emit(input: MockBridgedIncomingInput): Promise<MindooDBAppIncomingResult>;
  /** The app registered its handler (it is ready to receive). */
  subscribed(): boolean;
}

/** `incoming.*` requests of the fake host. */
export function createMockIncomingBridge() {
  let post: ((message: MindooDBAppBridgePortMessage) => boolean) | null = null;
  let counter = 0;
  const deliveries = new Map<
    string,
    { info: MindooDBAppIncomingContentInfo; blobs: Map<string, Blob>; sent: boolean; settle: (result: MindooDBAppIncomingResult) => void }
  >();

  function push(id: string) {
    const delivery = deliveries.get(id);
    if (!delivery || delivery.sent || !post) return;
    const message: MindooDBAppBridgeIncomingContentMessage = { protocol: "mindoodb-app-bridge", kind: "incoming-content", content: delivery.info };
    if (post(message)) delivery.sent = true;
  }

  function emit(input: MockBridgedIncomingInput): Promise<MindooDBAppIncomingResult> {
    counter += 1;
    const deliveryId = `mock-delivery-${counter}`;
    const blobs = new Map<string, Blob>();
    const items: MindooDBAppIncomingItemInfo[] = (input.items ?? []).map((entry, index) => {
      const itemId = String(index + 1);
      if ("file" in entry) {
        blobs.set(itemId, entry.file);
        return {
          itemId,
          path: entry.path ?? entry.name ?? ((entry.file as File).name || `file-${index + 1}`),
          kind: "file",
          type: entry.file.type || "application/octet-stream",
          size: entry.file.size,
        };
      }
      const isUrl = "url" in entry;
      const text = isUrl ? entry.url : entry.text;
      return {
        itemId,
        path: entry.path ?? (isUrl ? "link.url" : "text.txt"),
        kind: isUrl ? "url" : "text",
        type: isUrl ? "text/uri-list" : ("type" in entry && entry.type) || "text/plain",
        size: new Blob([text]).size,
        text,
      };
    });
    const info: MindooDBAppIncomingContentInfo = {
      deliveryId,
      acceptId: input.acceptId ?? "default",
      source: input.source ?? (input.from ? "app" : "picker"),
      items,
      ...(input.offers ? { offers: { ...input.offers } } : {}),
      ...(input.from ? { from: { ...input.from } } : {}),
      ...(input.hints ? { hints: { ...input.hints } } : {}),
    };
    return new Promise((resolve) => {
      deliveries.set(deliveryId, { info, blobs, sent: false, settle: resolve });
      push(deliveryId);
    });
  }

  async function dispatch(method: string, params: unknown, send: (message: MindooDBAppBridgePortMessage) => boolean) {
    const input = (params ?? {}) as Record<string, unknown>;
    switch (method) {
      case "incoming.subscribe":
        post = send;
        for (const id of deliveries.keys()) push(id);
        return { result: { ok: true } };
      case "incoming.unsubscribe":
        post = null;
        return { result: { ok: true } };
      case "incoming.read": {
        const delivery = deliveries.get(String(input.deliveryId));
        const blob = delivery?.blobs.get(String(input.itemId));
        if (!blob) throw Object.assign(new Error("Unknown incoming content item."), { name: "item-not-found" });
        const offset = Number(input.offset) || 0;
        const length = Number(input.length) || 0;
        return { result: new Uint8Array(await blob.slice(offset, offset + length).arrayBuffer()) };
      }
      case "incoming.complete": {
        const delivery = deliveries.get(String(input.deliveryId));
        if (!delivery) throw Object.assign(new Error("Unknown incoming content delivery."), { name: "delivery-not-found" });
        deliveries.delete(String(input.deliveryId));
        const status = input.status === "partial" || input.status === "rejected" ? input.status : "accepted";
        delivery.settle({
          status,
          ...(typeof input.message === "string" && input.message ? { message: input.message } : {}),
          ...(Array.isArray(input.reply) ? { reply: replyOffers(input.reply as MindooDBAppContentOffer[]) } : {}),
        });
        return { result: { ok: true } };
      }
      default:
        return undefined;
    }
  }

  const controller: MockIncomingBridgeController = {
    emit,
    subscribed: () => post !== null,
  };

  return { dispatch, controller };
}

export interface MockClipboardController {
  /** What `clipboard.status()` answers (default: write true, read "granted"). */
  setStatus(status: Partial<MindooDBAppClipboardStatus>): void;
  /** The clipboard's content, as the app last wrote it or the test set it. */
  contents(): MindooDBAppClipboardContent | null;
  /** Sets the clipboard, as if the user copied in another program. */
  setContents(content: MindooDBAppClipboardContent | null): void;
  /** Every write the app made (`clipboard.write` and Copy/Cut menu items), oldest first. */
  writes(): MindooDBAppClipboardContent[];
}

/** The clipboard as the mocks play it (`session.clipboard`, menu items with `clipboard`). */
export function createMockClipboard() {
  let status: MindooDBAppClipboardStatus = { write: true, read: "granted" };
  let current: MindooDBAppClipboardContent | null = null;
  const writeLog: MindooDBAppClipboardContent[] = [];

  function write(content: MindooDBAppClipboardContent): MindooDBAppClipboardWriteResult {
    if (!status.write) return { status: "failed", message: "The clipboard cannot be written here." };
    const clean = cleanClipboardContent(content);
    if (!clean) return { status: "failed", message: "Nothing to write." };
    current = clean;
    writeLog.push(clean);
    return { status: "written" };
  }

  function read(): MindooDBAppClipboardContent | null {
    if (status.read === "denied" || status.read === "unsupported") return null;
    return current ? { ...current, ...(current.offers ? { offers: current.offers.map((offer) => ({ ...offer })) } : {}) } : null;
  }

  /** What Haven does for a menu item with `clipboard` in the click. */
  function menuOutcome(kind: "copy" | "cut" | "paste", content: MindooDBAppClipboardContent | undefined): MindooDBAppClipboardOutcome {
    if (kind === "paste") {
      const read_ = read();
      return read_ ? { status: "read", content: read_ } : { status: "failed", message: "The clipboard is empty or cannot be read." };
    }
    if (!content) return { status: "failed", message: "Nothing is selected." };
    const result = write(content);
    return result.status === "written" ? { status: "written" } : { status: "failed", ...(result.message ? { message: result.message } : {}) };
  }

  const api: MindooDBAppClipboardApi = {
    async status() {
      return { ...status };
    },
    async write(content) {
      if (!cleanClipboardContent(content)) throw new TypeError("clipboard.write needs content with text.");
      return write(content);
    },
    async read() {
      return read();
    },
  };

  async function dispatch(method: string, params: unknown) {
    if (method === "clipboard.status") return { result: { ...status } };
    if (method === "clipboard.write") {
      return { result: write(((params ?? {}) as { content: MindooDBAppClipboardContent }).content) };
    }
    if (method === "clipboard.read") return { result: { content: read() } };
    return undefined;
  }

  const controller: MockClipboardController = {
    setStatus(next) {
      status = { ...status, ...next };
    },
    contents: () => (current ? { ...current } : null),
    setContents(content) {
      current = content ? cleanClipboardContent(content) : null;
    },
    writes: () => writeLog.map((entry) => ({ ...entry })),
  };

  return { api, dispatch, controller, menuOutcome };
}
