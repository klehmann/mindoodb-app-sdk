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
  MindooDBAppSendInput,
  MindooDBAppSendResult,
  MindooDBAppSendTarget,
  MindooDBAppSendTargetQuery,
} from "../types";

/** A send the app made, with its files' bytes. */
export interface MockSentContent {
  offers: MindooDBAppContentOffer[];
  files: Array<{ name: string; type: string; size: number; data: Uint8Array }>;
  targetId?: string;
  source?: { databaseId: string; docId: string };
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
