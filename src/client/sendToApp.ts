import {
  MINDOODB_APP_SEND_MAX_FILES,
  MINDOODB_APP_SEND_MAX_OFFER_BYTES,
  MINDOODB_APP_SEND_MAX_OFFERS,
  MINDOODB_APP_SEND_MAX_TOTAL_BYTES,
  type MindooDBAppContentOffer,
  type MindooDBAppDocumentReference,
  type MindooDBAppOpenAppInput,
  type MindooDBAppOpenAppResult,
  type MindooDBAppSendApi,
  type MindooDBAppSendInput,
  type MindooDBAppSendHints,
  type MindooDBAppSendResult,
  type MindooDBAppSendTarget,
  type MindooDBAppSendTargetQuery,
} from "../types";
import type { PortRpcClient } from "./portRpcClient";

/** A file of a send as it travels to Haven. */
export interface MindooDBAppSendFilePayload {
  name: string;
  type: string;
  data: Uint8Array;
}

/** What `apps.send` carries over the bridge. */
export interface MindooDBAppSendPayload {
  offers: MindooDBAppContentOffer[];
  files: MindooDBAppSendFilePayload[];
  targetId?: string;
  background?: boolean;
  source?: { databaseId: string; docId: string };
  hints?: MindooDBAppSendHints;
}

/** The hints within their limits; `undefined` when nothing is left. */
export function cleanSendHints(hints: MindooDBAppSendHints | undefined): MindooDBAppSendHints | undefined {
  if (!hints || typeof hints !== "object") return undefined;
  const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined);
  const roles = new Set(["from", "to", "cc", "author"]);
  const people = (Array.isArray(hints.people) ? hints.people : [])
    .slice(0, 20)
    .map((person) => ({
      ...(text(person?.email, 320) ? { email: text(person?.email, 320)! } : {}),
      ...(text(person?.name, 200) ? { name: text(person?.name, 200)! } : {}),
      ...(person?.role && roles.has(person.role) ? { role: person.role } : {}),
    }))
    .filter((person) => person.email || person.name);
  const subject = text(hints.subject, 200);
  const date = text(hints.date, 40);
  const cleaned: MindooDBAppSendHints = {
    ...(people.length ? { people } : {}),
    ...(subject ? { subject } : {}),
    ...(date ? { date } : {}),
  };
  return Object.keys(cleaned).length ? cleaned : undefined;
}

function isUnknownMethod(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === "method-not-found" || code === "unsupported";
}

async function bytesOf(source: unknown): Promise<Uint8Array> {
  if (ArrayBuffer.isView(source)) {
    return new Uint8Array(source.buffer, source.byteOffset, source.byteLength).slice();
  }
  if (Object.prototype.toString.call(source) === "[object ArrayBuffer]") {
    return new Uint8Array(source as ArrayBuffer).slice();
  }
  const blob = source as Blob;
  if (typeof blob?.arrayBuffer === "function") {
    return new Uint8Array(await blob.arrayBuffer());
  }
  if (typeof FileReader !== "undefined" && typeof blob?.size === "number") {
    return await new Promise<Uint8Array>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
  }
  throw new Error("read() of a file must give a Blob, an ArrayBuffer or a Uint8Array.");
}

/** Checks a send and reads its files; throws a message when a limit is broken. */
export async function toSendPayload(input: MindooDBAppSendInput): Promise<MindooDBAppSendPayload> {
  const offers = (input.offers ?? []).map((offer) => ({ type: String(offer?.type ?? "").trim().toLowerCase(), data: String(offer?.data ?? "") }));
  const files = input.files ?? [];
  if (offers.length === 0 && files.length === 0) {
    throw new Error("Nothing to send: give offers or files.");
  }
  if (offers.length > MINDOODB_APP_SEND_MAX_OFFERS) {
    throw new Error(`A send carries at most ${MINDOODB_APP_SEND_MAX_OFFERS} offers.`);
  }
  const encoder = new TextEncoder();
  for (const offer of offers) {
    if (!/^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/.test(offer.type)) {
      throw new Error(`"${offer.type}" is not a MIME type.`);
    }
    if (encoder.encode(offer.data).byteLength > MINDOODB_APP_SEND_MAX_OFFER_BYTES) {
      throw new Error(`The ${offer.type} offer is larger than 1 MB.`);
    }
  }
  if (new Set(offers.map((offer) => offer.type)).size !== offers.length) {
    throw new Error("Each offer type may appear once: offers are alternatives of the same content.");
  }
  if (files.length > MINDOODB_APP_SEND_MAX_FILES) {
    throw new Error(`A send carries at most ${MINDOODB_APP_SEND_MAX_FILES} files.`);
  }
  const payloads: MindooDBAppSendFilePayload[] = [];
  let total = 0;
  for (const file of files) {
    const name = String(file?.name ?? "").trim();
    if (!name || /[\\/]/.test(name)) {
      throw new Error("Every file needs a name without / or \\.");
    }
    const data = await bytesOf(await file.read());
    total += data.byteLength;
    if (total > MINDOODB_APP_SEND_MAX_TOTAL_BYTES) {
      throw new Error("The files are larger than 200 MB together.");
    }
    payloads.push({ name, type: String(file.type || "application/octet-stream").toLowerCase(), data });
  }
  return {
    offers,
    files: payloads,
    ...(input.targetId ? { targetId: input.targetId } : {}),
    ...(input.background === true ? { background: true } : {}),
    ...(input.source?.databaseId && input.source.docId
      ? { source: { databaseId: input.source.databaseId, docId: input.source.docId } }
      : {}),
    ...(cleanSendHints(input.hints) ? { hints: cleanSendHints(input.hints)! } : {}),
  };
}

/** `session.apps`: discovery of target apps and sending content to one. */
export class MindooDBAppSendApiImpl implements MindooDBAppSendApi {
  constructor(private readonly rpc: PortRpcClient) {}

  async targets(query: MindooDBAppSendTargetQuery): Promise<MindooDBAppSendTarget[]> {
    try {
      return await this.rpc.call<MindooDBAppSendTarget[]>("apps.sendTargets", {
        types: (query?.types ?? []).map((type) => String(type).toLowerCase()),
        files: (query?.files ?? []).map((file) => ({
          type: String(file.type || "application/octet-stream").toLowerCase(),
          ...(file.name ? { name: String(file.name) } : {}),
          ...(typeof file.size === "number" ? { size: file.size } : {}),
        })),
      });
    } catch (error) {
      if (isUnknownMethod(error)) {
        // An older Haven: no app can be offered.
        return [];
      }
      throw error;
    }
  }

  async open(input: MindooDBAppOpenAppInput): Promise<MindooDBAppOpenAppResult> {
    const appId = typeof input?.appId === "string" ? input.appId.trim() : "";
    if (!appId) throw new TypeError("apps.open needs an appId.");
    const params = {
      appId,
      ...(input.databaseId ? { databaseId: String(input.databaseId) } : {}),
      ...(input.databaseId && input.docId ? { docId: String(input.docId) } : {}),
      ...(input.installUrl ? { installUrl: String(input.installUrl).trim() } : {}),
    };
    try {
      return await this.rpc.call<MindooDBAppOpenAppResult>("apps.open", params);
    } catch (error) {
      if (isUnknownMethod(error)) {
        return { status: "unavailable", message: "This Haven cannot open other apps yet." };
      }
      throw error;
    }
  }

  async send(input: MindooDBAppSendInput): Promise<MindooDBAppSendResult> {
    const payload = await toSendPayload(input);
    try {
      return await this.rpc.call<MindooDBAppSendResult>("apps.send", payload);
    } catch (error) {
      if (isUnknownMethod(error)) {
        return { status: "unavailable", message: "This Haven cannot send content to other apps yet." };
      }
      throw error;
    }
  }
}

/** MIME type of {@link MindooDBAppDocumentReference} in drags and sends. */
export const MINDOODB_APP_DOCUMENT_TYPE = "application/x-mindoo-document";

/** The document reference in `application/x-mindoo-document` data, or `null` when it is not one. */
export function parseMindooDBAppDocumentReference(data: string | undefined | null): MindooDBAppDocumentReference | null {
  if (typeof data !== "string" || !data.trim()) {
    return null;
  }
  try {
    const value = JSON.parse(data) as Partial<MindooDBAppDocumentReference> | null;
    if (
      !value ||
      typeof value.url !== "string" ||
      !/^https?:\/\//i.test(value.url) ||
      typeof value.appId !== "string" ||
      typeof value.databaseId !== "string" ||
      typeof value.docId !== "string"
    ) {
      return null;
    }
    return {
      url: value.url,
      appId: value.appId,
      databaseId: value.databaseId,
      docId: value.docId,
      ...(typeof value.title === "string" && value.title.trim() ? { title: value.title.trim() } : {}),
      ...(typeof value.type === "string" && value.type ? { type: value.type } : {}),
    };
  } catch {
    return null;
  }
}
