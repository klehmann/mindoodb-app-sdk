/**
 * `mindoodb-app-sdk/guest`: the entry point for an app's guest pages.
 *
 * A guest page is a page of the app that a person outside the tenant opens through a
 * guest link (a speaker's folder, a client's document list). The guest host
 * (haven-ext) asks for the PIN, signs in with the link's tickets and shows the page
 * in a frame under its own header; the page talks to the host through
 * {@link connectGuest}. The page never sees keys, the PIN or tokens: it reads the
 * one document the link opens and hands in new documents for the team.
 *
 * Declare the page in haven-app.json (`guest.entries`) and issue links with
 * `db.guestFolders.create({ guestEntry })`; see "Guest pages" in the README.
 */
import {
  MINDOODB_GUEST_HOST_ORIGINS,
  MINDOODB_GUEST_PROTOCOL,
  isLoopbackOrigin,
  isMindooDBGuestMessage,
  type MindooDBGuestAdmission,
  type MindooDBGuestCallChatLine,
  type MindooDBGuestCallMedia,
  type MindooDBGuestCallPerson,
  type MindooDBGuestChatMessage,
  type MindooDBGuestContext,
  type MindooDBGuestErrorCode,
  type MindooDBGuestEvent,
  type MindooDBGuestMethod,
  type MindooDBGuestResponse,
} from "./protocol";

export * from "./protocol";

export interface MindooDBGuestAttachmentInfo {
  name: string;
  type: string;
  size: number;
}

/** The document the link opens, decrypted by the host. */
export interface MindooDBGuestDocument {
  /** The app's own fields, as the team wrote them. */
  data: Record<string, unknown>;
  attachments: MindooDBGuestAttachmentInfo[];
  /** ISO date-time of the last change the host knows. */
  updatedAt?: string;
}

export interface MindooDBGuestFile {
  name: string;
  type: string;
  data: Uint8Array | ArrayBuffer | Blob;
}

/** A new document for the team, in the app's own format. */
export interface MindooDBGuestDepositInput {
  /** The app's document type (`speaker.slides`): letters, digits, `.`, `_`, `-`, at most 80. */
  type: string;
  /** Plain JSON, at most 256 KB. `type`, `delivery`, `receivedAt` and `_…` are set by MindooDB. */
  fields: Record<string, unknown>;
  attachments?: MindooDBGuestFile[];
}

/**
 * What this browser handed in with the link so far. The limits are known only when
 * the link carries them; the server refuses a hand-in over the limit with code `quota`.
 */
export interface MindooDBGuestQuota {
  docs: number;
  bytes: number;
  maxDocs?: number;
  maxBytes?: number;
}

export class MindooDBGuestError extends Error {
  constructor(readonly code: MindooDBGuestErrorCode, message: string) {
    super(message);
    this.name = "MindooDBGuestError";
  }
}

export interface MindooDBGuestConnection {
  /** What the host vouches for; also available as `connection.initialContext`. */
  context(): Promise<MindooDBGuestContext>;
  readonly initialContext: MindooDBGuestContext;
  read: {
    /** The document the link opens (needs `read`). */
    document(): Promise<MindooDBGuestDocument>;
    /** One file of that document, by name. */
    attachment(name: string): Promise<Uint8Array>;
  };
  deposit: {
    /** Hands in a new document, sealed for the team (needs `deposit`). Answers its id. */
    send(input: MindooDBGuestDepositInput): Promise<{ id: string }>;
    /** What this browser handed in so far, and the link's limits when known. */
    quota(): Promise<MindooDBGuestQuota>;
  };
  /**
   * Call and chat links (`live`): knock, then the chat and the call the guest was let
   * into. The host keeps the ticket, the guest's own keys and the encrypted channels;
   * for the call the page gets the media key, since it plays the media itself.
   */
  live: MindooDBGuestLive;
  onThemeChange(listener: (theme: MindooDBGuestContext["theme"]) => void): () => void;
  onLocaleChange(listener: (locale: string) => void): () => void;
  /** The host ended the session (signed out, link expired or revoked). */
  onEnded(listener: (reason: string) => void): () => void;
  close(): void;
}

export interface MindooDBGuestLive {
  /**
   * Knock with this name and wait until a member answers (may take minutes).
   * `cancelKnock()` stops waiting; the call then rejects with code `ended`.
   * `for`: what to knock for; by default what the link invites to. A guest of a
   * chat invitation knocks with `for: "call"` to join a call running in that chat.
   */
  knock(input: { name: string; for?: "call" | "chat" }): Promise<MindooDBGuestAdmission>;
  cancelKnock(): Promise<void>;
  chat: {
    /** Opens the chat the guest was let into; then `onMessages` follows every change. */
    open(): Promise<{ messages: MindooDBGuestChatMessage[]; until?: number }>;
    send(input: { text: string; files?: MindooDBGuestFile[] }): Promise<void>;
    /** One file of a message. */
    file(messageId: string, fileId: string): Promise<Uint8Array>;
    close(): Promise<void>;
    onMessages(listener: (messages: MindooDBGuestChatMessage[]) => void): () => void;
    /** A moderator extended (or shortened) the guest's access. */
    onUntil(listener: (until: number) => void): () => void;
  };
  call: {
    /** The media server, token and media key, for the page to join the call itself. */
    join(): Promise<MindooDBGuestCallMedia>;
    /** After joining the media: the page's media identity, so the host can say on the call channel who it is. */
    here(identity: string): Promise<void>;
    /** A line in the call's short chat (not stored). */
    chat(text: string): Promise<void>;
    leave(): Promise<void>;
    onPeople(listener: (people: MindooDBGuestCallPerson[]) => void): () => void;
    onChat(listener: (line: MindooDBGuestCallChatLine) => void): () => void;
    /** Someone was put out: the call's new media key (set it on the media connection). */
    onRekey(listener: (mediaKey: string) => void): () => void;
    /** `removed`: a member put the guest out; `ended`: the call ended or the connection is gone. */
    onEnded(listener: (reason: "removed" | "ended") => void): () => void;
  };
}

export interface ConnectGuestOptions {
  /**
   * Further host origins to trust, e.g. a self-hosted haven-ext. The page trusts
   * haven-ext.mindoodb.com, and loopback hosts while it runs on loopback itself.
   */
  hostOrigins?: string[];
  /** How long to wait for the host, in ms (default 10000). */
  timeoutMs?: number;
  /**
   * Report the page's height to the host, so the frame grows with the content and
   * the guest scrolls the whole page (default true). Turn it off for a page that
   * fills the frame itself, e.g. with its own scrolling panes.
   */
  autoResize?: boolean;
  /** For tests: the window to talk to and listen on. */
  window?: Window;
}

/**
 * Connects the guest page to the guest host around it. Rejects with code `no-host`
 * when the page is not inside a trusted host (opened directly, or framed by another
 * site), so the page can show a hint instead of an empty view.
 */
export function connectGuest(options: ConnectGuestOptions = {}): Promise<MindooDBGuestConnection> {
  const win = options.window ?? window;
  const parent = win.parent;
  if (!parent || parent === win) {
    return Promise.reject(new MindooDBGuestError("no-host", "This page opens through a guest link."));
  }
  const trusted = new Set([...MINDOODB_GUEST_HOST_ORIGINS, ...(options.hostOrigins ?? [])]);
  const selfLoopback = isLoopbackOrigin(win.location.origin);
  const isTrusted = (origin: string) => trusted.has(origin) || (selfLoopback && isLoopbackOrigin(origin));

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      win.removeEventListener("message", onMessage);
      reject(new MindooDBGuestError("no-host", "No guest host answered."));
    }, options.timeoutMs ?? 10_000);
    function onMessage(event: MessageEvent) {
      if (event.source !== parent || !isMindooDBGuestMessage(event.data) || event.data.kind !== "connect") {
        return;
      }
      if (!isTrusted(event.origin)) {
        return;
      }
      const port = event.ports[0];
      const context = (event.data as { context?: MindooDBGuestContext }).context;
      if (!port || !context) {
        return;
      }
      clearTimeout(timer);
      win.removeEventListener("message", onMessage);
      const connection = createConnection(port, context);
      if (options.autoResize !== false) reportHeight(win, port, connection);
      resolve(connection);
    }
    win.addEventListener("message", onMessage);
    parent.postMessage({ mindoodbGuest: MINDOODB_GUEST_PROTOCOL, kind: "hello" }, "*");
  });
}

/** Posts the document's height whenever it changes (ResizeObserver), until the connection closes. */
function reportHeight(win: Window, port: MessagePort, connection: MindooDBGuestConnection) {
  const doc = win.document;
  const Observer = (win as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
  if (!doc?.documentElement || !Observer) return;
  let last = 0;
  let frame = 0;
  const send = () => {
    frame = 0;
    // The body's content, not the root's scrollHeight: that is never less than the frame
    // itself, so a frame could grow but never shrink again.
    const body = doc.body;
    const style = body && win.getComputedStyle ? win.getComputedStyle(body) : null;
    const margins = style ? (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0) : 0;
    const height = Math.ceil(body ? Math.max(body.scrollHeight, body.getBoundingClientRect?.().height ?? 0) + margins : doc.documentElement.scrollHeight);
    if (height > 0 && Math.abs(height - last) > 1) {
      last = height;
      port.postMessage({ notify: "resize", data: { height } });
    }
  };
  const schedule = () => {
    if (!frame) frame = (win.requestAnimationFrame ?? ((callback: FrameRequestCallback) => win.setTimeout(callback, 16)))(send);
  };
  const observer = new Observer(schedule);
  observer.observe(doc.documentElement);
  if (doc.body) observer.observe(doc.body);
  send();
  const close = connection.close;
  connection.close = () => {
    observer.disconnect();
    close();
  };
}

async function fileBytes(data: MindooDBGuestFile["data"]): Promise<Uint8Array> {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  return new Uint8Array(await data.arrayBuffer());
}

function createConnection(port: MessagePort, initialContext: MindooDBGuestContext): MindooDBGuestConnection {
  let nextId = 1;
  let ended: string | null = null;
  const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
  const listeners = new Map<string, Set<(value: never) => void>>();
  let context = initialContext;

  port.onmessage = (event: MessageEvent) => {
    const message = event.data as MindooDBGuestResponse & Partial<MindooDBGuestEvent>;
    if (typeof message?.event === "string") {
      if (message.event === "theme" && (message.data === "light" || message.data === "dark")) {
        context = { ...context, theme: message.data };
      } else if (message.event === "locale" && typeof message.data === "string") {
        context = { ...context, locale: message.data };
      } else if (message.event === "ended") {
        ended = typeof message.data === "string" ? message.data : "ended";
        for (const entry of pending.values()) entry.reject(new MindooDBGuestError("ended", ended));
        pending.clear();
      }
      for (const listener of listeners.get(message.event) ?? []) {
        (listener as (value: unknown) => void)(message.data);
      }
      return;
    }
    const entry = pending.get(message?.id);
    if (!entry) return;
    pending.delete(message.id);
    if (message.error) entry.reject(new MindooDBGuestError(message.error.code, message.error.message));
    else entry.resolve(message.result);
  };
  port.start?.();

  function call<T>(method: MindooDBGuestMethod, params?: unknown, transfer: Transferable[] = []): Promise<T> {
    if (ended) return Promise.reject(new MindooDBGuestError("ended", ended));
    const id = nextId++;
    return new Promise<T>((resolve, reject) => {
      pending.set(id, { resolve: resolve as (value: unknown) => void, reject });
      port.postMessage({ id, method, params }, transfer);
    });
  }

  function subscribe(kind: MindooDBGuestEvent["event"], listener: (value: never) => void) {
    let set = listeners.get(kind);
    if (!set) listeners.set(kind, (set = new Set()));
    set.add(listener);
    return () => void set!.delete(listener);
  }

  return {
    initialContext,
    async context() {
      context = await call<MindooDBGuestContext>("context");
      return context;
    },
    read: {
      document: () => call<MindooDBGuestDocument>("read.document"),
      attachment: async (name: string) => new Uint8Array(await call<ArrayBuffer | Uint8Array>("read.attachment", { name })),
    },
    deposit: {
      async send(input: MindooDBGuestDepositInput) {
        if (!input || typeof input.type !== "string" || !input.fields || typeof input.fields !== "object") {
          throw new MindooDBGuestError("invalid", "deposit.send needs a type and fields.");
        }
        const attachments = await Promise.all((input.attachments ?? []).map(async (file) => {
          const bytes = await fileBytes(file.data);
          // A copy, so the page keeps its own buffer.
          return { name: file.name, type: file.type || "application/octet-stream", data: bytes.slice().buffer };
        }));
        return call<{ id: string }>(
          "deposit.send",
          { type: input.type, fields: input.fields, attachments },
          attachments.map((attachment) => attachment.data),
        );
      },
      quota: () => call<MindooDBGuestQuota>("deposit.quota"),
    },
    live: {
      knock: (input) =>
        call<MindooDBGuestAdmission>("knock.start", {
          name: String(input?.name ?? "").trim().slice(0, 80),
          ...(input?.for === "call" || input?.for === "chat" ? { want: input.for } : {}),
        }),
      cancelKnock: () => call<void>("knock.cancel"),
      chat: {
        open: () => call<{ messages: MindooDBGuestChatMessage[]; until?: number }>("chat.open"),
        async send(input) {
          const files = await Promise.all((input.files ?? []).map(async (file) => {
            const bytes = await fileBytes(file.data);
            return { name: file.name, type: file.type || "application/octet-stream", data: bytes.slice().buffer };
          }));
          await call<void>("chat.send", { text: String(input.text ?? ""), files }, files.map((file) => file.data));
        },
        file: async (messageId, fileId) => new Uint8Array(await call<ArrayBuffer | Uint8Array>("chat.file", { messageId, fileId })),
        close: () => call<void>("chat.close"),
        onMessages: (listener) => subscribe("chat.messages", listener as (value: never) => void),
        onUntil: (listener) => subscribe("chat.until", listener as (value: never) => void),
      },
      call: {
        join: () => call<MindooDBGuestCallMedia>("call.join"),
        here: (identity) => call<void>("call.here", { identity }),
        chat: (text) => call<void>("call.chat", { text }),
        leave: () => call<void>("call.leave"),
        onPeople: (listener) => subscribe("call.people", listener as (value: never) => void),
        onChat: (listener) => subscribe("call.chat", listener as (value: never) => void),
        onRekey: (listener) => subscribe("call.rekey", listener as (value: never) => void),
        onEnded: (listener) => subscribe("call.ended", listener as (value: never) => void),
      },
    },
    onThemeChange: (listener) => subscribe("theme", listener as (value: never) => void),
    onLocaleChange: (listener) => subscribe("locale", listener as (value: never) => void),
    onEnded: (listener) => subscribe("ended", listener as (value: never) => void),
    close() {
      for (const entry of pending.values()) entry.reject(new MindooDBGuestError("ended", "closed"));
      pending.clear();
      port.close();
    },
  };
}
