/**
 * Wire format between a guest page of an app and the guest host (haven-ext).
 *
 * 1. The guest page posts {@link MindooDBGuestHello} to `window.parent` (no secrets in it).
 * 2. The host checks that the message comes from its own iframe and from the origin
 *    the link names, then posts {@link MindooDBGuestConnect} with a `MessagePort` to
 *    exactly that origin.
 * 3. Everything else runs over that port: requests with an `id`, answers with the same
 *    `id`, and events from the host.
 *
 * Keys, the PIN and server tokens never cross this channel; the page only sees the
 * plain content the link's tickets allow.
 */

export const MINDOODB_GUEST_PROTOCOL = 1;

/** What a guest page may ask for; an entry's `uses` in haven-app.json limits it. */
/**
 * `read` and `deposit`: a folder link. `live`: a call or chat link (knock tickets,
 * mindoodb docs/accesscontrol.md §6.15/§6.16): knock, then the chat and the call
 * the guest was let into.
 */
export type MindooDBGuestUse = "read" | "deposit" | "live";
export const MINDOODB_GUEST_USES: readonly MindooDBGuestUse[] = ["read", "deposit", "live"];

export interface MindooDBGuestHello {
  mindoodbGuest: typeof MINDOODB_GUEST_PROTOCOL;
  kind: "hello";
}

export interface MindooDBGuestConnect {
  mindoodbGuest: typeof MINDOODB_GUEST_PROTOCOL;
  kind: "connect";
  context: MindooDBGuestContext;
}

/** What the host vouches for, shown in its frame above the page as well. */
export interface MindooDBGuestContext {
  /** App id from the link (the app that issued it). */
  appId: string;
  /** Guest entry id from haven-app.json (`guest.entries[].id`). */
  entry: string;
  /** Who invites: the name the team gave the link ("Mindoo Events: Dr. Lena Hoffmann"). */
  displayName: string;
  /** Host name of the sync server. */
  server: string;
  /** What the page can do with this link: the entry's `uses` and the link's tickets. */
  uses: MindooDBGuestUse[];
  /** BCP 47 language the guest chose in the host (`de`, `en`, …). */
  locale: string;
  theme: "light" | "dark";
  /** ISO date-time the link ends, if known. */
  expiresAt?: string;
  /** `live` links: what the guest was invited to. */
  invite?: MindooDBGuestInvite;
}

/** A call or chat invitation (`live`), as the host knows it from the link and this browser. */
export interface MindooDBGuestInvite {
  /** `call`: knock into a running call or meeting; `chat`: an invitation into one chat. */
  kind: "call" | "chat";
  /** Title of the call, meeting or chat. */
  title?: string;
  /** Longest call the guest may stay in (ms), when limited. */
  maxCallMs?: number;
  /**
   * This browser was let in before and still may: the name it gave, and whether it
   * can go straight to the chat. The page then skips the name and the waiting room.
   */
  returning?: { name: string; chat: boolean };
}

/** The answer to a knock. */
export interface MindooDBGuestAdmission {
  admitted: boolean;
  /** Who answered (a member's name). */
  by?: string;
  /** Let into a call: join it with `call.join()`. */
  call?: boolean;
  /** Let into a chat (chat invitation, or a meeting's "chat from admission"): `chat.open()`. */
  chat?: boolean;
  /** ms epoch the chat access ends, when known. */
  chatUntil?: number;
}

export interface MindooDBGuestChatFile {
  id: string;
  name: string;
  size?: number;
}

export interface MindooDBGuestChatMessage {
  id: string;
  /** Display name of the author. */
  author: string;
  /** Written by a member (not a guest). */
  member: boolean;
  /** Written by this guest. */
  mine: boolean;
  text: string;
  files: MindooDBGuestChatFile[];
  /** ms epoch. */
  at: number;
}

/** What a page needs to join the call's media itself (LiveKit, end-to-end encrypted). */
export interface MindooDBGuestCallMedia {
  /** Media server URL and access token from the tenant's media gateway. */
  url: string;
  token: string;
  /** The call's media key (base64): what the guest was let into, nothing more. */
  mediaKey: string;
  callId: string;
}

/** Someone in the call, as the call channel tells. */
export interface MindooDBGuestCallPerson {
  /** Media identity (matches the media server's participant). */
  identity: string;
  name: string;
  kind: "member" | "guest";
  /** A trusted key vouched for this name. */
  confirmed: boolean;
}

export interface MindooDBGuestCallChatLine {
  id: string;
  name: string;
  guest: boolean;
  mine: boolean;
  text: string;
  at: number;
}

export type MindooDBGuestMethod =
  | "context"
  | "read.document"
  | "read.attachment"
  | "deposit.send"
  | "deposit.quota"
  | "knock.start"
  | "knock.cancel"
  | "chat.open"
  | "chat.send"
  | "chat.file"
  | "chat.close"
  | "call.join"
  | "call.here"
  | "call.chat"
  | "call.leave";

export interface MindooDBGuestRequest {
  id: number;
  method: MindooDBGuestMethod;
  params?: unknown;
}

export interface MindooDBGuestResponse {
  id: number;
  result?: unknown;
  error?: { code: MindooDBGuestErrorCode; message: string };
}

/**
 * A notice from the page to the host, without an answer: `resize` tells the host the
 * page's content height in CSS pixels, so the frame grows with it instead of
 * scrolling inside (hosts that do not know it keep a fixed frame).
 */
export interface MindooDBGuestNotice {
  notify: "resize";
  data: { height: number };
}

export interface MindooDBGuestEvent {
  /**
   * `chat.messages`: the chat's messages (all, oldest first); `call.people`,
   * `call.chat`, `call.rekey` (a new media key after someone was put out),
   * `call.ended` (`removed` or `ended`).
   */
  event: "theme" | "locale" | "ended" | "chat.messages" | "chat.until" | "call.people" | "call.chat" | "call.rekey" | "call.ended";
  data?: unknown;
}

export type MindooDBGuestErrorCode =
  /** The page is not shown by a guest host it trusts. */
  | "no-host"
  /** The link or the entry does not allow this. */
  | "not-allowed"
  /** The link expired, was revoked or used up; the host shows that in its frame. */
  | "ended"
  /** Too many documents or bytes for the link. */
  | "quota"
  | "invalid"
  | "not-found"
  | "failed";

/** Host origins a guest page trusts without being told. */
export const MINDOODB_GUEST_HOST_ORIGINS: readonly string[] = ["https://haven-ext.mindoodb.com"];

export function isMindooDBGuestMessage(value: unknown): value is { mindoodbGuest: number; kind: string } {
  return !!value
    && typeof value === "object"
    && (value as { mindoodbGuest?: unknown }).mindoodbGuest === MINDOODB_GUEST_PROTOCOL
    && typeof (value as { kind?: unknown }).kind === "string";
}

export function isLoopbackOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    return url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}
