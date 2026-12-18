/**
 * Helpers for pinning a document state, e.g. for an approval workflow.
 *
 * The SDK does not prescribe what an approval looks like: an app stores the
 * {@link MindooDBAppDocumentVersion} wherever its own data model wants it
 * (usually in a separate approval document) and checks it later with
 * `documents.compareVersions` / `documents.changesSince`. These helpers cover
 * the optional extra of keeping a copy of the approved state for quick access,
 * plus a hash to prove the copy still matches the version it claims to be.
 */
import type {
  MindooDBAppDocument,
  MindooDBAppDocumentVersion,
  MindooDBAppHistoricalDocument,
} from "./types";

/** What {@link captureDocumentVersion} returns. Store any part of it, under any field names. */
export interface MindooDBAppCapturedVersion {
  docId: string;
  version: MindooDBAppDocumentVersion;
  /** The document's fields at `version`. */
  data: Record<string, unknown>;
  /** {@link documentContentHash} of `data`. */
  contentHash: string;
  /**
   * Key the document is encrypted with. Encrypt a stored copy of `data` with
   * the same key, or readers of the copy could see content the original keeps
   * from them. Absent for person-encrypted documents and on older hosts.
   */
  decryptionKeyId?: string;
  /** Set instead of `decryptionKeyId` for documents encrypted with a group's key. */
  groupKeyDocId?: string;
}

/**
 * Pin the state of a document the user has on screen.
 *
 * Pass the document object your UI rendered (from `get`, `update` or a live
 * result), not one you load again when the user confirms: the version must be
 * the state they actually saw. Throws when the host reports no version
 * (hosts predating document versions).
 */
export async function captureDocumentVersion(
  document: Pick<MindooDBAppDocument, "id" | "data" | "version" | "decryptionKeyId" | "groupKeyDocId">,
): Promise<MindooDBAppCapturedVersion> {
  if (!document.version) {
    throw new Error(`Document ${document.id} has no version: this host does not support document versions.`);
  }
  const data = structuredClone(document.data);
  return {
    docId: document.id,
    version: document.version,
    data,
    contentHash: await documentContentHash(data),
    ...(document.decryptionKeyId ? { decryptionKeyId: document.decryptionKeyId } : {}),
    ...(document.groupKeyDocId ? { groupKeyDocId: document.groupKeyDocId } : {}),
  };
}

/**
 * SHA-256 (hex) over a canonical JSON form of document fields: object keys
 * sorted, `undefined` dropped, bytes as base64. Equal content gives an equal
 * hash on every device and host.
 */
export async function documentContentHash(data: Record<string, unknown> | null): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalJson(data));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Whether a stored copy still is the state its version names: reads the
 * version back with `documents.getAtVersion` and compares hashes. `unknown`
 * when this device cannot resolve the version (not synced yet, or purged).
 */
export async function verifyCapturedVersion(
  documents: {
    getAtVersion(docId: string, version: MindooDBAppDocumentVersion): Promise<MindooDBAppHistoricalDocument>;
  },
  captured: Pick<MindooDBAppCapturedVersion, "docId" | "version" | "contentHash">,
): Promise<"match" | "mismatch" | "unknown"> {
  const historical = await documents.getAtVersion(captured.docId, captured.version);
  if (historical.state === "missing") return "unknown";
  return (await documentContentHash(historical.data)) === captured.contentHash ? "match" : "mismatch";
}

function canonicalJson(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (value instanceof Uint8Array) return JSON.stringify({ $bytes: bytesToBase64(value) });
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(",")}}`;
  }
  if (typeof value === "number" && !Number.isFinite(value)) return "null";
  return JSON.stringify(value);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
