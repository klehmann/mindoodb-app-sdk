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
import { cleanShelfSnippet, toShelfSnippets } from "../client/shelf";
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
}

/** Haven's shelf as the mocks play it (`session.shelf.pick`). */
export function createMockShelf() {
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

  async function dispatch(method: string, params: unknown) {
    if (method === "shelf.put") {
      putSnippet(((params ?? {}) as { snippet: MindooDBAppShelfSnippetInput }).snippet);
      return { result: { status: "accepted" } };
    }
    if (method === "shelf.pickText") {
      return { result: { snippets: pickText((params ?? {}) as { multiple?: boolean }) } };
    }
    if (method !== "shelf.pick") return undefined;
    const input = (params ?? {}) as { types?: string[]; multiple?: boolean };
    const items = pick(input);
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
  };

  return { api, dispatch, controller };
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
