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
export type MindooDBGuestUse = "read" | "deposit";
export const MINDOODB_GUEST_USES: readonly MindooDBGuestUse[] = ["read", "deposit"];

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
}

export type MindooDBGuestMethod =
  | "context"
  | "read.document"
  | "read.attachment"
  | "deposit.send"
  | "deposit.quota";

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
  event: "theme" | "locale" | "ended";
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
