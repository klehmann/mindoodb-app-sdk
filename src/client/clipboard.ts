import {
  MINDOODB_APP_CLIPBOARD_MAX_BYTES,
  MINDOODB_APP_CLIPBOARD_MAX_OFFERS,
  type MindooDBAppClipboardApi,
  type MindooDBAppClipboardContent,
  type MindooDBAppClipboardReadState,
  type MindooDBAppClipboardStatus,
  type MindooDBAppClipboardWriteResult,
  type MindooDBAppContentOffer,
} from "../types";
import type { PortRpcClient } from "./portRpcClient";

const READ_STATES: readonly MindooDBAppClipboardReadState[] = ["granted", "prompt", "denied", "unsupported"];
const OFFER_TYPE = /^[a-z0-9][\w.+-]*\/[\w.+-]+$/i;

function isUnknownMethod(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === "method-not-found" || code === "unsupported";
}

/** Offers within the limits: valid types, string data, at most 8 of 1 MB each. */
export function cleanClipboardOffers(value: unknown): MindooDBAppContentOffer[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const encoder = new TextEncoder();
  const offers = value
    .filter(
      (offer): offer is MindooDBAppContentOffer =>
        Boolean(offer) &&
        typeof (offer as MindooDBAppContentOffer).type === "string" &&
        OFFER_TYPE.test((offer as MindooDBAppContentOffer).type) &&
        typeof (offer as MindooDBAppContentOffer).data === "string" &&
        encoder.encode((offer as MindooDBAppContentOffer).data).byteLength <= MINDOODB_APP_CLIPBOARD_MAX_BYTES,
    )
    .slice(0, MINDOODB_APP_CLIPBOARD_MAX_OFFERS)
    .map((offer) => ({ type: offer.type.toLowerCase(), data: offer.data }));
  return offers.length ? offers : undefined;
}

/** Clipboard content as it crosses the bridge; `null` when it has no text. */
export function cleanClipboardContent(value: unknown): MindooDBAppClipboardContent | null {
  const raw = (value ?? {}) as Record<string, unknown>;
  if (typeof raw.text !== "string") return null;
  const offers = cleanClipboardOffers(raw.offers);
  return {
    text: raw.text,
    ...(typeof raw.html === "string" && raw.html ? { html: raw.html } : {}),
    ...(offers ? { offers } : {}),
  };
}

/** Writes text (and HTML) from the app's own frame; false where the frame may not. */
async function writeLocally(content: MindooDBAppClipboardContent): Promise<boolean> {
  const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
  if (!clipboard) return false;
  try {
    if (content.html && typeof ClipboardItem !== "undefined" && typeof clipboard.write === "function") {
      await clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([content.text], { type: "text/plain" }),
          "text/html": new Blob([content.html], { type: "text/html" }),
        }),
      ]);
      return true;
    }
    if (typeof clipboard.writeText !== "function") return false;
    await clipboard.writeText(content.text);
    return true;
  } catch {
    return false;
  }
}

/** `session.clipboard`: see {@link MindooDBAppClipboardApi}. */
export class MindooDBAppClipboardApiImpl implements MindooDBAppClipboardApi {
  constructor(private readonly rpc: PortRpcClient) {}

  async status(): Promise<MindooDBAppClipboardStatus> {
    try {
      const result = await this.rpc.call<{ write?: unknown; read?: unknown } | null>("clipboard.status", {});
      const read = READ_STATES.includes(result?.read as MindooDBAppClipboardReadState)
        ? (result!.read as MindooDBAppClipboardReadState)
        : "unsupported";
      return { write: result?.write === true, read };
    } catch (error) {
      if (!isUnknownMethod(error)) throw error;
      // An older Haven: only what the frame can do itself.
      const write = typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function";
      return { write, read: "unsupported" };
    }
  }

  async write(content: MindooDBAppClipboardContent): Promise<MindooDBAppClipboardWriteResult> {
    const clean = cleanClipboardContent(content);
    if (!clean) throw new TypeError("clipboard.write needs content with text.");
    // In a click in the app's own menu the frame holds the user action: write here first.
    const written = await writeLocally(clean);
    try {
      // Haven keeps the offers (and writes itself when the frame could not).
      const result = await this.rpc.call<{ status?: string; message?: string } | null>("clipboard.write", {
        content: clean,
        written,
      });
      if (result?.status === "written" || written) return { status: "written" };
      return { status: "failed", ...(typeof result?.message === "string" ? { message: result.message } : {}) };
    } catch (error) {
      if (isUnknownMethod(error)) return written ? { status: "written" } : { status: "failed" };
      throw error;
    }
  }

  async read(): Promise<MindooDBAppClipboardContent | null> {
    try {
      const result = await this.rpc.call<{ content?: unknown } | null>("clipboard.read", {});
      return cleanClipboardContent(result?.content);
    } catch (error) {
      if (!isUnknownMethod(error)) throw error;
      try {
        const text = await navigator.clipboard?.readText?.();
        return typeof text === "string" ? { text } : null;
      } catch {
        return null;
      }
    }
  }
}
