/**
 * Client-side implementation of the MindooDB App Bridge.
 *
 * This module is the SDK's main entry point: apps call
 * `createMindooDBAppBridge().connect()` to establish a connection with the
 * Haven host, and then interact with databases, documents, views, and
 * attachments through the returned `MindooDBAppSession`.
 *
 * ## Connection lifecycle
 *
 * 1. `createMindooDBAppBridge()` returns a lightweight factory (no side
 *    effects).
 * 2. `bridge.connect(options?)` resolves the `launchId` (from options or the
 *    URL query string), locates the Haven host window (`window.parent` for
 *    iframes, `window.opener` for pop-outs), creates a `MessageChannel`,
 *    posts a `mindoodb-app:connect` handshake, and waits for the host to
 *    reply with `mindoodb-app:connected` on the dedicated port.
 * 3. All subsequent communication flows through the `MessagePort` via a
 *    `PortRpcClient`.  RPC requests are serialised JSON; binary attachment
 *    traffic uses a separate stream protocol with explicit ack/error flow
 *    control.
 *
 * ## Key classes
 *
 * - {@link MindooDBAppSessionImpl} -- top-level session facade exposing
 *   database opening, navigator creation, and host-event subscriptions.
 * - {@link MindooDBAppDatabaseImpl} -- per-database facade wiring
 *   `documents.*` and `attachments.*` RPC methods.
 * - {@link MindooDBAppViewNavigatorImpl} -- stateful view navigator proxy
 *   mapping every `MindooDBAppViewNavigator` method to a
 *   `viewNavigators.*` RPC call, including traversal, expansion, selection,
 *   and child/key/range lookups.
 * - {@link MindooDBAppReadableAttachmentStreamImpl} /
 *   {@link MindooDBAppWritableAttachmentStreamImpl} -- pull-based and
 *   push-based attachment stream adapters built on the port's stream
 *   protocol.
 *
 * @module createMindooDBAppBridge
 */
import { parseMindooDBFormulaBooleanExpression } from "mindoodb-view-language";
import { MindooDBAppAgentApiImpl } from "./agentTools";
import { MindooDBAppEmbedsClient } from "./embeds";
import { MindooDBAppIncomingApiImpl } from "./incomingContent";
import { cleanSendHints, MindooDBAppSendApiImpl } from "./sendToApp";
import { MindooDBAppClipboardApiImpl } from "./clipboard";
import { MindooDBAppShelfApiImpl } from "./shelf";
import { MindooDBAppFilesApiImpl } from "./files";
import { MindooDBAppPdfApiImpl } from "./pdf";
import { MindooDBAppAccountsApiImpl } from "./accounts";
import { MindooDBAppDatabaseFamiliesApiImpl } from "./families";
import { MindooDBAppLocalFilesApiImpl } from "./localFiles";
import { MindooDBAppLinksApiImpl } from "./links";
import { MindooDBAppLiveApiImpl } from "./live";
import { MindooDBAppGuestsApiImpl } from "./guests";
import { MindooDBAppTransferApiImpl } from "./transfer";
import { MindooDBAppRemindersApiImpl } from "./reminders";
import { MindooDBAppInkApiImpl } from "./ink";
import { MindooDBAppForeignContentClient } from "./foreignContent";
import { MindooDBAppActionsApiImpl } from "./actions";
import { MindooDBAppBackgroundTasksApiImpl } from "./backgroundTasks";
import { callWithViewUpdate } from "./viewUpdate";
import { PortRpcClient } from "./portRpcClient";
import type {
  MindooDBAppComponentsApi,
  MindooDBAppEmbeddingApi,
  MindooDBAppEmbedsApi,
  MindooDBAppIncomingContentHandler,
  MindooDBAppAutomergePatchResult,
  MindooDBAppAttachmentApi,
  MindooDBAppAttachmentAvailability,
  MindooDBAppAttachmentPin,
  MindooDBAppAttachmentPinResult,
  MindooDBAppAttachmentChunk,
  MindooDBAppBridge,
  MindooDBAppBridgeConnectMessage,
  MindooDBAppBridgeConnectOptions,
  MindooDBAppBridgeConnectedMessage,
  MindooDBAppBridgeHandshakeErrorMessage,
  MindooDBAppBridgeLocaleChangedMessage,
  MindooDBAppBridgePortMessage,
  MindooDBAppBridgeQueryResultMessage,
  MindooDBAppBridgeAttachmentAvailabilityMessage,
  MindooDBAppBridgeThemeChangedMessage,
  MindooDBAppBridgeUiPreferencesChangedMessage,
  MindooDBAppBridgeViewChangedMessage,
  MindooDBAppBridgeViewportChangedMessage,
  MindooDBAppBridgeStreamAck,
  MindooDBAppBridgeStreamError,
  MindooDBAppBridgeStreamOpenResult,
  MindooDBAppCreateViewNavigatorInput,
  MindooDBAppDatabase,
  MindooDBAppDatabaseInfo,
  MindooDBAppOpenDatabaseOptions,
  MindooDBAppFulltextSetup,
  MindooDBAppExtractionSetup,
  MindooDBAppSummarySetup,
  MindooDBAppDirectoryApi,
  MindooDBAppListUsersOptions,
  MindooDBAppListUsersPage,
  MindooDBAppDirectoryPerson,
  MindooDBAppMailAddresses,
  MindooDBAppMailGateway,
  MindooDBAppCalendarApi,
  MindooDBAppMailApi,
  MindooDBAppMailboxGroups,
  MindooDBAppMailDelegation,
  MindooDBAppMailSharedWithMe,
  MindooDBAppTeamMailbox,
  MindooDBAppSecureLink,
  MindooDBAppSecureLinkCreated,
  MindooDBAppSecureLinkPolicy,
  MindooDBAppGuestFolder,
  MindooDBAppGuestFolderApi,
  MindooDBAppGuestFolderCreated,
  MindooDBAppFreeBusyResult,
  MindooDBAppColleagueCalendar,
  MindooDBAppSharedCalendar,
  MindooDBAppBooleanExpression,
  MindooDBAppDocumentApi,
  MindooDBAppAggregateRequest,
  MindooDBAppAggregateResult,
  MindooDBAppQueryAcrossSource,
  MindooDBAppDocumentQuery,
  MindooDBAppQueryInclude,
  MindooDBAppQueryRelated,
  MindooDBAppQueryIncludeSlots,
  MindooDBAppIdentityApi,
  MindooDBAppTimestampApi,
  MindooDBAppLaunchContext,
  MindooDBAppUpdateManyResult,
  MindooDBAppViewport,
  MindooDBAppLiveQuerySubscription,
  MindooDBAppDragApi,
  MindooDBAppDragBindSourceOptions,
  MindooDBAppDragFileOffer,
  MindooDBAppDragProfile,
  MindooDBAppDragStartInput,
  MindooDBAppDragStartResult,
  MindooDBAppMenuApi,
  MindooDBAppProposeAppInput,
  MindooDBAppProposeAppResult,
  MindooDBAppOpenSettingsInput,
  MindooDBAppKeysApi,
  MindooDBAppKeyStatusResult,
  MindooDBAppKeyCreateResult,
  MindooDBAppOpenSettingsResult,
  MindooDBAppRequestDatabasesInput,
  MindooDBAppRequestDatabasesResult,
  MindooDBAppQueryResult,
  MindooDBAppReadableAttachmentStream,
  MindooDBAppSealedChannelOpenInput,
  MindooDBAppSealedChannelOpenResult,
  MindooDBAppSealedChannelRequestInput,
  MindooDBAppSession,
  MindooDBAppShowMenuInput,
  MindooDBAppShowMenuResult,
  MindooDBAppSendResult,
  MindooDBAppStorageApi,
  MindooDBAppScopedDocId,
  MindooDBAppViewCursorDocumentListResult,
  MindooDBAppViewDefinition,
  MindooDBAppViewEntry,
  MindooDBAppViewNavigator,
  MindooDBAppViewNavigatorExpansionState,
  MindooDBAppViewNavigatorOpenOptions,
  MindooDBAppViewNavigatorPageOptions,
  MindooDBAppViewNavigatorPageResult,
  MindooDBAppViewNavigatorRangeQuery,
  MindooDBAppViewNavigatorSelectionState,
  MindooDBAppViewUpdate,
  MindooDBAppViewUpdateOptions,
  MindooDBAppViewUpdateStats,
  MindooDBAppScanAttachmentResult,
  MindooDBAppWritableAttachmentStream,
  MindooDBAppHostShortcutBinding,
  MindooDBAppDocumentsRevertedEvent,
  MindooDBAppFloatingInput,
  MindooDBAppNotifyInput,
  MindooDBAppNotifyResult,
  MindooDBAppDeviceInfo,
  MindooDBAppMediaGateway,
  MindooDBAppEventGateway,
  MindooDBAppHavenView,
  MindooDBAppFilingApi,
  MindooDBAppActivityApi,
  MindooDBAppActivityEvent,
  MindooDBAppActivityPage,
  MindooDBAppFilingRef,
} from "../types";
import { pageUsers } from "../directoryPaging";
import { searchDirectoryPeople, SEARCH_USERS_DEFAULT_LIMIT, SEARCH_USERS_MAX_LIMIT } from "../directorySearch";
import { COLLEAGUE_EVENTS_MAX_USERS, normalizeFreeBusyRequest, unknownFreeBusy, unsharedCalendars } from "../freeBusy";
import { installDownloadCapture } from "../downloadCapture";
import { installHostFocusCapture } from "../hostFocus";
import { applySafeAreaVariables } from "../safeArea";
import {
  applyHostedDocumentOverscrollContain,
  DEFAULT_HAVEN_HOST_SHORTCUTS,
  installHostShortcutCapture,
  sanitizeHostShortcutBindings,
} from "../hostShortcuts";
import {
  bindDragSource,
  MINDOODB_APP_DRAG_FILE_TTL_MS,
  MINDOODB_APP_MAX_DRAG_FILE_BYTES,
  normalizeDragAccepts,
  normalizeDragFileAccepts,
  normalizeDragPointerInput,
  normalizeDragStartInput,
} from "../drag";

/** Wire protocol identifier shared with the Haven host. */
const PROTOCOL = "mindoodb-app-bridge";

/** Default maximum wait (ms) for the host to acknowledge the handshake. */
const DEFAULT_CONNECT_TIMEOUT_MS = 10000;

/**
 * Detects the host's "unknown bridge method" error so bulk APIs can fall back
 * to per-document calls on older Haven versions that predate the bulk RPCs.
 */
function isMethodNotFoundError(error: unknown): boolean {
  return error instanceof Error && error.name === "method-not-found";
}

/** Copies a `Uint8Array` into a transferable `ArrayBuffer` for stream writes. */
function toTransferableArrayBuffer(chunk: Uint8Array) {
  return chunk.buffer.slice(
    chunk.byteOffset,
    chunk.byteOffset + chunk.byteLength,
  ) as ArrayBuffer;
}

/** Narrows a port message to a chunk event for one specific stream id. */
function isStreamChunkFor(
  streamId: string,
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppAttachmentChunk {
  return message.kind === "stream-chunk" && message.streamId === streamId;
}

/** Narrows a port message to an acknowledgement for one specific stream id. */
function isStreamAckFor(
  streamId: string,
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeStreamAck {
  return message.kind === "stream-ack" && message.streamId === streamId;
}

/** Narrows a port message to an error event for one specific stream id. */
function isStreamErrorFor(
  streamId: string,
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeStreamError {
  return message.kind === "stream-error" && message.streamId === streamId;
}

/** Narrows a port message to an attachment-availability push for one subscription. */
function isAttachmentAvailabilityFor(
  subscriptionId: string,
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeAttachmentAvailabilityMessage {
  return (
    message.kind === "attachment-availability" &&
    message.subscriptionId === subscriptionId
  );
}

/** A host that predates pins answers `unsupported`, so callers see one error for both cases. */
function asUnsupportedPinError(error: unknown): unknown {
  if (!isMethodNotFoundError(error)) {
    return error;
  }
  const unsupported = new Error("This Haven version cannot keep attachments on the device.");
  unsupported.name = "unsupported";
  return unsupported;
}

/** Narrows a port message to a live-query result push for one subscription. */
function isQueryResultFor(
  subscriptionId: string,
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeQueryResultMessage {
  return (
    message.kind === "query-result" &&
    message.subscriptionId === subscriptionId
  );
}

/** Narrows a port message to a view-changed push for one navigator. */
function isViewChangedFor(
  navigatorId: string,
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeViewChangedMessage {
  return message.kind === "view-changed" && message.navigatorId === navigatorId;
}

/**
 * Prepares a document query for the wire: formula-string filters are parsed
 * locally into the expression AST, so only JSON crosses the bridge.
 *
 * Include slots are walked at every level — a join condition is as likely
 * to be written as formula text as a top-level filter is.
 */
function normalizeDocumentQuery(
  query?: MindooDBAppDocumentQuery,
): Record<string, unknown> {
  if (!query) {
    return {};
  }
  const { filter, include, related, ...rest } = query;
  return {
    ...rest,
    ...(filter !== undefined ? { filter: normalizeQueryFilter(filter) } : {}),
    ...(include !== undefined ? { include: normalizeQueryIncludes(include) } : {}),
    ...(related !== undefined ? { related: normalizeQueryRelated(related) } : {}),
  };
}

/** Parses the formula-string filter and having of every related entry. */
function normalizeQueryRelated(
  related: Record<string, MindooDBAppQueryRelated>,
): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};
  for (const [name, entry] of Object.entries(related)) {
    const { filter, having, ...rest } = entry;
    normalized[name] = {
      ...rest,
      ...(filter !== undefined ? { filter: normalizeQueryFilter(filter) } : {}),
      ...(having !== undefined ? { having: normalizeQueryFilter(having) } : {}),
    };
  }
  return normalized;
}

function normalizeQueryFilter(
  filter: MindooDBAppBooleanExpression | string,
): MindooDBAppBooleanExpression {
  return typeof filter === "string"
    ? parseMindooDBFormulaBooleanExpression(filter)
    : filter;
}

/** Recursively parses the formula-string filters of an include tree. */
function normalizeQueryIncludes(
  includes: Record<string, MindooDBAppQueryInclude>,
): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};
  for (const [slot, include] of Object.entries(includes)) {
    const { filter, include: nested, ...rest } = include;
    normalized[slot] = {
      ...rest,
      ...(filter !== undefined ? { filter: normalizeQueryFilter(filter) } : {}),
      ...(nested !== undefined ? { include: normalizeQueryIncludes(nested) } : {}),
    };
  }
  return normalized;
}

/** Narrows a port message to a host theme change event. */
function isThemeChangedMessage(
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeThemeChangedMessage {
  return message.kind === "theme-changed";
}

/** Narrows a port message to a host viewport change event. */
function isViewportChangedMessage(
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeViewportChangedMessage {
  return message.kind === "viewport-changed";
}

/** Narrows a port message to a host UI preferences change event. */
function isUiPreferencesChangedMessage(
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeUiPreferencesChangedMessage {
  return message.kind === "ui-preferences-changed";
}

/** Narrows a port message to a host locale change event. */
function isLocaleChangedMessage(
  message: MindooDBAppBridgePortMessage,
): message is MindooDBAppBridgeLocaleChangedMessage {
  return message.kind === "locale-changed";
}

function isDragOverMessage(
  message: MindooDBAppBridgePortMessage,
): message is Extract<MindooDBAppBridgePortMessage, { kind: "drag-over" }> {
  return message.kind === "drag-over";
}

function isDragLeaveMessage(
  message: MindooDBAppBridgePortMessage,
): message is Extract<MindooDBAppBridgePortMessage, { kind: "drag-leave" }> {
  return message.kind === "drag-leave";
}

function isDragDropMessage(
  message: MindooDBAppBridgePortMessage,
): message is Extract<MindooDBAppBridgePortMessage, { kind: "drag-drop" }> {
  return message.kind === "drag-drop";
}

/** Converts a stream error payload into a normal `Error`. */
function toStreamError(message: MindooDBAppBridgeStreamError) {
  const error = new Error(message.error.message);
  error.name = message.error.code || "MindooDBAppBridgeStreamError";
  return error;
}

/** Resolves the launch id either from explicit options or the current browser URL. */
function resolveLaunchId(options: MindooDBAppBridgeConnectOptions | undefined) {
  if (options?.launchId) {
    return options.launchId;
  }
  if (typeof window === "undefined") {
    throw new Error(
      "A launchId must be provided when connecting outside the browser.",
    );
  }
  const search = new URLSearchParams(window.location.search);
  const launchId = search.get("mindoodbAppLaunchId");
  if (!launchId) {
    throw new Error("Missing mindoodbAppLaunchId in the current URL.");
  }
  return launchId;
}

function shouldUseWindowedHostTab() {
  if (typeof window === "undefined") {
    return false;
  }
  return window.parent === window && Boolean(window.opener);
}

/** Finds the Haven window hosting the current app runtime. */
function resolveTargetWindow() {
  if (typeof window === "undefined") {
    throw new Error(
      "The MindooDB app bridge is only available in the browser.",
    );
  }
  if (window.parent && window.parent !== window) {
    return window.parent;
  }
  if (window.opener) {
    return window.opener;
  }
  throw new Error("Could not find a MindooDB Haven host window.");
}

/**
 * Perform the initial `postMessage` handshake with the Haven host.
 *
 * Creates a `MessageChannel`, sends port2 to the host via the connect
 * message, and listens on port1 for either `mindoodb-app:connected` or a
 * host-side handshake error. Rejects if the host does not respond within
 * `connectTimeoutMs`.
 */
function waitForConnectedPort(
  options: MindooDBAppBridgeConnectOptions | undefined,
  launchId: string,
) {
  const targetWindow = resolveTargetWindow();
  const targetOrigin = options?.targetOrigin ?? "*";
  const channel = new MessageChannel();
  const timeoutMs = options?.connectTimeoutMs ?? DEFAULT_CONNECT_TIMEOUT_MS;

  return new Promise<MessagePort>((resolve, reject) => {
    let timeoutId: number | null = null;

    const cleanup = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      channel.port1.removeEventListener(
        "message",
        handleMessage as EventListener,
      );
    };

    const handleMessage = (event: MessageEvent<unknown>) => {
      const payload = event.data as
        | Partial<
            | MindooDBAppBridgeConnectedMessage
            | MindooDBAppBridgeHandshakeErrorMessage
          >
        | undefined;
      if (!payload || payload.protocol !== PROTOCOL) {
        return;
      }
      if (payload.type === "mindoodb-app:connected") {
        cleanup();
        resolve(channel.port1);
        return;
      }
      if (payload.type === "mindoodb-app:error") {
        cleanup();
        channel.port1.close();
        const message =
          typeof payload.error === "string" && payload.error.trim()
            ? payload.error
            : "MindooDB Haven bridge connection failed.";
        reject(new Error(message));
      }
    };

    timeoutId = window.setTimeout(() => {
      cleanup();
      channel.port1.close();
      reject(
        new Error(
          `Timed out while connecting to the MindooDB Haven bridge for launch ${launchId}.`,
        ),
      );
    }, timeoutMs);

    channel.port1.addEventListener("message", handleMessage as EventListener);
    channel.port1.start();

    const message: MindooDBAppBridgeConnectMessage = {
      protocol: PROTOCOL,
      type: "mindoodb-app:connect",
      launchId,
    };
    targetWindow.postMessage(message, targetOrigin, [channel.port2]);
  });
}

/**
 * Client-side proxy for a single host-side `VirtualViewNavigator`.
 *
 * Every public method maps 1:1 to a `viewNavigators.*` RPC call, passing
 * the `navigatorId` allocated by the host during `createViewNavigator` or
 * `openViewNavigator`.  The host retains the navigator's cursor, expansion,
 * and selection state between calls, so this class is intentionally
 * stateless -- all state lives server-side.
 *
 * Methods are grouped into:
 * - **Traversal** (`gotoFirst`, `gotoNext`, `gotoParent`, ...): move the
 *   host cursor and return whether the move succeeded.
 * - **Position lookup** (`getPos`, `findCategoryEntryByParts`): locate an
 *   entry without moving the cursor.
 * - **Batch reads** (`entriesForward`, `entriesBackward`): collect a page
 *   of serialised entries from a cloned navigator on the host, leaving the
 *   primary cursor untouched.
 * - **Selection / Expansion**: toggle or query per-entry UI state.
 * - **Child / Key / Range lookups**: list direct children, optionally
 *   filtered by key or key range.
 * - **Lifecycle** (`refresh`, `dispose`): rebuild or release the host-side
 *   navigator session.
 */
class MindooDBAppViewNavigatorImpl implements MindooDBAppViewNavigator {
  constructor(
    private readonly rpc: PortRpcClient,
    private readonly navigatorId: string,
    private viewCursor: string | null,
    // An older Haven does not say: its views are always complete.
    private complete = true,
  ) {
    if (complete) return;
    const stop = rpc.addMessageListener((message) => {
      if (!isViewChangedFor(navigatorId, message) || !message.complete) return;
      this.complete = true;
      stop();
    });
    this.stopListening = stop;
  }

  private stopListening = () => {};

  /** Shorthand: call an RPC method with the navigator ID automatically injected. */
  private async call<TResult>(
    method: string,
    params: Record<string, unknown> = {},
  ) {
    return await this.rpc.call<TResult>(method, {
      navigatorId: this.navigatorId,
      ...params,
    });
  }

  async getDefinition(): Promise<MindooDBAppViewDefinition> {
    return await this.call("viewNavigators.getDefinition");
  }

  async getViewCursor(): Promise<string | null> {
    return this.viewCursor;
  }

  async refresh(options?: MindooDBAppViewUpdateOptions): Promise<string | null> {
    this.updated(
      await callWithViewUpdate<ViewNavigatorState>(
        this.rpc,
        "viewNavigators.refresh",
        { navigatorId: this.navigatorId },
        options,
      ),
    );
    return this.viewCursor;
  }

  async updateView(milliseconds = 50): Promise<MindooDBAppViewUpdate> {
    try {
      const result = await this.call<ViewNavigatorState & { state: MindooDBAppViewUpdate }>(
        "viewNavigators.updateView",
        { milliseconds },
      );
      this.updated(result);
      return result.state;
    } catch (error) {
      if (!isMethodNotFoundError(error)) throw error;
      await this.refresh();
      return { phase: "view", source: "", processed: 0, total: 0, done: true };
    }
  }

  isComplete(): boolean {
    return this.complete;
  }

  private updated({ viewCursor, complete = true }: ViewNavigatorState) {
    this.viewCursor = viewCursor;
    this.complete = complete;
    if (complete) this.stopListening();
  }

  onDidUpdate(
    listener: (stats: MindooDBAppViewUpdateStats) => void,
  ): () => void {
    return this.rpc.addMessageListener((message) => {
      if (isViewChangedFor(this.navigatorId, message)) {
        listener(message.stats);
      }
    });
  }

  async getCurrentEntry(): Promise<MindooDBAppViewEntry | null> {
    return await this.call("viewNavigators.current.get");
  }

  async gotoFirst(): Promise<boolean> {
    return await this.call("viewNavigators.goto.first");
  }

  async gotoLast(): Promise<boolean> {
    return await this.call("viewNavigators.goto.last");
  }

  async gotoNext(): Promise<boolean> {
    return await this.call("viewNavigators.goto.next");
  }

  async gotoPrev(): Promise<boolean> {
    return await this.call("viewNavigators.goto.prev");
  }

  async gotoNextSibling(): Promise<boolean> {
    return await this.call("viewNavigators.goto.nextSibling");
  }

  async gotoPrevSibling(): Promise<boolean> {
    return await this.call("viewNavigators.goto.prevSibling");
  }

  async gotoParent(): Promise<boolean> {
    return await this.call("viewNavigators.goto.parent");
  }

  async gotoFirstChild(): Promise<boolean> {
    return await this.call("viewNavigators.goto.firstChild");
  }

  async gotoLastChild(): Promise<boolean> {
    return await this.call("viewNavigators.goto.lastChild");
  }

  async gotoPos(position: string): Promise<boolean> {
    return await this.call("viewNavigators.goto.pos", { position });
  }

  async getPos(position: string): Promise<MindooDBAppViewEntry | null> {
    return await this.call("viewNavigators.pos.get", { position });
  }

  async findCategoryEntryByParts(
    parts: unknown[],
  ): Promise<MindooDBAppViewEntry | null> {
    return await this.call("viewNavigators.category.findByParts", { parts });
  }

  async entriesForward(
    options?: MindooDBAppViewNavigatorPageOptions,
  ): Promise<MindooDBAppViewNavigatorPageResult> {
    return await this.call("viewNavigators.entries.forward", {
      options: options ?? {},
    });
  }

  async entriesBackward(
    options?: MindooDBAppViewNavigatorPageOptions,
  ): Promise<MindooDBAppViewNavigatorPageResult> {
    return await this.call("viewNavigators.entries.backward", {
      options: options ?? {},
    });
  }

  async gotoNextSelected(): Promise<boolean> {
    return await this.call("viewNavigators.goto.nextSelected");
  }

  async gotoPrevSelected(): Promise<boolean> {
    return await this.call("viewNavigators.goto.prevSelected");
  }

  async select(
    origin: string,
    docId: string,
    selectParentCategories?: boolean,
  ): Promise<void> {
    await this.call("viewNavigators.selection.select", {
      origin,
      docId,
      selectParentCategories,
    });
  }

  async deselect(origin: string, docId: string): Promise<void> {
    await this.call("viewNavigators.selection.deselect", { origin, docId });
  }

  async selectAllEntries(): Promise<void> {
    await this.call("viewNavigators.selection.selectAll");
  }

  async deselectAllEntries(): Promise<void> {
    await this.call("viewNavigators.selection.deselectAll");
  }

  async isSelected(origin: string, docId: string): Promise<boolean> {
    return await this.call("viewNavigators.selection.isSelected", {
      origin,
      docId,
    });
  }

  async getSelectionState(): Promise<MindooDBAppViewNavigatorSelectionState> {
    return await this.call("viewNavigators.selection.get");
  }

  async setSelectionState(
    state: MindooDBAppViewNavigatorSelectionState,
  ): Promise<void> {
    await this.call("viewNavigators.selection.set", { state });
  }

  async expand(origin: string, docId: string): Promise<void> {
    await this.call("viewNavigators.expansion.expand", { origin, docId });
  }

  async collapse(origin: string, docId: string): Promise<void> {
    await this.call("viewNavigators.expansion.collapse", { origin, docId });
  }

  async expandAll(): Promise<void> {
    await this.call("viewNavigators.expansion.expandAll");
  }

  async collapseAll(): Promise<void> {
    await this.call("viewNavigators.expansion.collapseAll");
  }

  async expandToLevel(level: number): Promise<void> {
    await this.call("viewNavigators.expansion.expandToLevel", { level });
  }

  async isExpanded(entryKey: string): Promise<boolean> {
    return await this.call("viewNavigators.expansion.isExpanded", { entryKey });
  }

  async getExpansionState(): Promise<MindooDBAppViewNavigatorExpansionState> {
    return await this.call("viewNavigators.expansion.get");
  }

  async setExpansionState(
    state: MindooDBAppViewNavigatorExpansionState,
  ): Promise<void> {
    await this.call("viewNavigators.expansion.set", { state });
  }

  async childEntries(
    entryKey: string,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]> {
    return await this.call("viewNavigators.children.entries", {
      entryKey,
      descending,
    });
  }

  async childCategories(
    entryKey: string,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]> {
    return await this.call("viewNavigators.children.categories", {
      entryKey,
      descending,
    });
  }

  async childDocuments(
    entryKey: string,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]> {
    return await this.call("viewNavigators.children.documents", {
      entryKey,
      descending,
    });
  }

  async childCategoriesByKey(
    entryKey: string,
    key: unknown,
    exact?: boolean,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]> {
    return await this.call("viewNavigators.children.categoriesByKey", {
      entryKey,
      key,
      exact,
      descending,
    });
  }

  async childDocumentsByKey(
    entryKey: string,
    key: unknown,
    exact?: boolean,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]> {
    return await this.call("viewNavigators.children.documentsByKey", {
      entryKey,
      key,
      exact,
      descending,
    });
  }

  async childCategoriesBetween(
    entryKey: string,
    range: MindooDBAppViewNavigatorRangeQuery,
  ): Promise<MindooDBAppViewEntry[]> {
    return await this.call("viewNavigators.children.categoriesBetween", {
      entryKey,
      range,
    });
  }

  async childDocumentsBetween(
    entryKey: string,
    range: MindooDBAppViewNavigatorRangeQuery,
  ): Promise<MindooDBAppViewEntry[]> {
    return await this.call("viewNavigators.children.documentsBetween", {
      entryKey,
      range,
    });
  }

  async getSortedDocIds(
    descending?: boolean,
  ): Promise<MindooDBAppScopedDocId[]> {
    return await this.call<MindooDBAppScopedDocId[]>(
      "viewNavigators.sortedDocIds.get",
      { descending },
    );
  }

  async getSortedDocIdsScoped(
    entryKey: string,
    descending?: boolean,
  ): Promise<MindooDBAppScopedDocId[]> {
    return await this.call<MindooDBAppScopedDocId[]>(
      "viewNavigators.sortedDocIds.scoped",
      { entryKey, descending },
    );
  }

  async dispose(): Promise<void> {
    this.stopListening();
    await this.call("viewNavigators.dispose");
  }
}

/** What Haven tells of the view behind a navigator; an older one leaves out `complete`. */
type ViewNavigatorState = { viewCursor: string | null; complete?: boolean };

/** Opens a navigator. One that arrives after the app stopped waiting is released again. */
async function openNavigator(
  rpc: PortRpcClient,
  method: string,
  params: Record<string, unknown>,
  options?: MindooDBAppViewNavigatorOpenOptions,
): Promise<MindooDBAppViewNavigator> {
  const { onProgress, signal, ...rest } = options ?? {};
  const { navigatorId, viewCursor, complete } = await callWithViewUpdate<ViewNavigatorState & { navigatorId: string }>(
    rpc,
    method,
    { ...params, ...(options ? { options: rest } : {}) },
    { onProgress, signal },
    (late) => void rpc.call("viewNavigators.dispose", { navigatorId: late.navigatorId }).catch(() => undefined),
  );
  return new MindooDBAppViewNavigatorImpl(rpc, navigatorId, viewCursor, complete);
}

/**
 * Pull-based attachment download stream.
 *
 * Each `read()` call sends a `stream-read` message to the host and parks on
 * a promise until the host replies with a `stream-chunk` (carrying an
 * `ArrayBuffer`) or a terminal `stream-chunk` with `done: true`.
 *
 * Only one `read()` may be in-flight at a time; calling `read()` while a
 * previous read is pending throws immediately.  `close()` can be called at
 * any time and is idempotent.
 */
class MindooDBAppReadableAttachmentStreamImpl implements MindooDBAppReadableAttachmentStream {
  private readonly unsubscribe: () => void;
  private closed = false;
  private pendingRead: {
    resolve: (value: Uint8Array | null) => void;
    reject: (error: Error) => void;
  } | null = null;

  constructor(
    private readonly rpc: PortRpcClient,
    private readonly streamId: string,
  ) {
    this.unsubscribe = this.rpc.addMessageListener((message) => {
      if (isStreamChunkFor(this.streamId, message)) {
        const pending = this.pendingRead;
        this.pendingRead = null;
        if (!pending) {
          return;
        }
        pending.resolve(
          message.done
            ? null
            : new Uint8Array(message.chunk ?? new ArrayBuffer(0)),
        );
        if (message.done) {
          this.closed = true;
          this.unsubscribe();
        }
        return;
      }

      if (isStreamErrorFor(this.streamId, message)) {
        const pending = this.pendingRead;
        this.pendingRead = null;
        pending?.reject(toStreamError(message));
        this.closed = true;
        this.unsubscribe();
      }
    });
  }

  /** Requests and returns the next attachment chunk, or `null` when the stream ends. */
  async read(): Promise<Uint8Array | null> {
    if (this.closed) {
      return null;
    }
    if (this.pendingRead) {
      throw new Error(
        "A read() call is already in progress for this attachment stream.",
      );
    }

    return await new Promise<Uint8Array | null>((resolve, reject) => {
      this.pendingRead = { resolve, reject };
      this.rpc.postMessage({
        protocol: PROTOCOL,
        kind: "stream-read",
        streamId: this.streamId,
      });
    });
  }

  /** Closes the read stream and releases any pending read waiter. */
  async close(): Promise<void> {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.pendingRead?.resolve(null);
    this.pendingRead = null;
    this.rpc.postMessage({
      protocol: PROTOCOL,
      kind: "stream-close",
      streamId: this.streamId,
    });
    this.unsubscribe();
  }
}

/**
 * Push-based attachment upload stream with back-pressure.
 *
 * Each `write(chunk)` transfers a binary `ArrayBuffer` to the host and
 * waits for a `stream-ack` before the next write can proceed.  Writes are
 * serialised through an internal promise queue so callers can fire-and-forget
 * multiple `write()` calls and the class will sequence them correctly.
 *
 * `close()` gracefully finalises the upload (waits for the host ack);
 * `abort()` tells the host to discard the partial upload.  Both are
 * idempotent and enqueued behind any in-flight write.
 */
class MindooDBAppWritableAttachmentStreamImpl implements MindooDBAppWritableAttachmentStream {
  private readonly unsubscribe: () => void;
  private closed = false;
  private inflight: {
    resolve: () => void;
    reject: (error: Error) => void;
  } | null = null;
  private queue = Promise.resolve();

  constructor(
    private readonly rpc: PortRpcClient,
    private readonly streamId: string,
  ) {
    this.unsubscribe = this.rpc.addMessageListener((message) => {
      if (isStreamAckFor(this.streamId, message)) {
        const inflight = this.inflight;
        this.inflight = null;
        inflight?.resolve();
        return;
      }

      if (isStreamErrorFor(this.streamId, message)) {
        const inflight = this.inflight;
        this.inflight = null;
        inflight?.reject(toStreamError(message));
        this.closed = true;
        this.unsubscribe();
      }
    });
  }

  /** Ensures write/close/abort operations run strictly in order. */
  private enqueue(operation: () => Promise<void>) {
    const next = this.queue.then(operation);
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** Sends one stream operation and waits for its ack/error response. */
  private async waitForAck(send: () => void) {
    return await new Promise<void>((resolve, reject) => {
      this.inflight = { resolve, reject };
      send();
    });
  }

  /** Writes one binary chunk to the host-managed attachment stream. */
  async write(chunk: Uint8Array): Promise<void> {
    if (this.closed) {
      throw new Error("The attachment write stream is already closed.");
    }
    return await this.enqueue(async () => {
      const buffer = toTransferableArrayBuffer(chunk);
      await this.waitForAck(() => {
        this.rpc.postMessage(
          {
            protocol: PROTOCOL,
            kind: "stream-write",
            streamId: this.streamId,
            chunk: buffer,
          },
          [buffer],
        );
      });
    });
  }

  /** Gracefully closes the write stream after any queued writes complete. */
  async close(): Promise<void> {
    if (this.closed) {
      return;
    }
    this.closed = true;
    await this.enqueue(async () => {
      await this.waitForAck(() => {
        this.rpc.postMessage({
          protocol: PROTOCOL,
          kind: "stream-close",
          streamId: this.streamId,
        });
      });
    });
    this.unsubscribe();
  }

  /** Aborts the write stream after any in-flight work has settled. */
  async abort(): Promise<void> {
    if (this.closed) {
      return;
    }
    this.closed = true;
    await this.enqueue(async () => {
      await this.waitForAck(() => {
        this.rpc.postMessage({
          protocol: PROTOCOL,
          kind: "stream-abort",
          streamId: this.streamId,
        });
      });
    });
    this.unsubscribe();
  }
}

/**
 * Per-database facade that wires the public `MindooDBAppDatabase` interface
 * to bridge RPC calls.
 *
 * Created by `MindooDBAppSessionImpl.openDatabase()`.  The `databaseId` is
 * injected into every outgoing RPC request so the host can route the call
 * to the correct database binding.
 *
 * Sub-APIs:
 * - `documents` -- list, get, create, update, delete, history.
 * - `attachments` -- list, remove, read/write streams, preview.
 */
class MindooDBAppDatabaseImpl implements MindooDBAppDatabase {
  public readonly documents: MindooDBAppDocumentApi;
  public readonly attachments: MindooDBAppAttachmentApi;
  public readonly identity: MindooDBAppIdentityApi;
  public readonly timestamps: MindooDBAppTimestampApi;
  public readonly directory: MindooDBAppDirectoryApi;
  public readonly calendar: MindooDBAppCalendarApi;
  public readonly mail: MindooDBAppMailApi;
  public readonly guestFolders: MindooDBAppGuestFolderApi;

  constructor(
    private readonly rpc: PortRpcClient,
    private readonly databaseId: string,
  ) {
    this.documents = {
      list: async (query) =>
        await this.rpc.call("documents.list", {
          databaseId: this.databaseId,
          query: query ?? {},
        }),
      listInaccessible: async (query) =>
        await this.rpc.call("documents.listInaccessible", {
          databaseId: this.databaseId,
          query: query ?? {},
        }),
      query: async <TIncludes extends MindooDBAppQueryIncludeSlots>(
        query?: MindooDBAppDocumentQuery,
      ) =>
        await this.rpc.call<MindooDBAppQueryResult<TIncludes>>("documents.query", {
          databaseId: this.databaseId,
          query: normalizeDocumentQuery(query),
        }),
      aggregate: async (request: MindooDBAppAggregateRequest) =>
        await this.rpc.call<MindooDBAppAggregateResult>("documents.aggregate", {
          databaseId: this.databaseId,
          request: {
            ...request,
            ...(request.filter !== undefined ? { filter: normalizeQueryFilter(request.filter) } : {}),
          },
        }),
      liveQuery: async <TIncludes extends MindooDBAppQueryIncludeSlots>(
        query: MindooDBAppDocumentQuery,
        onResult: (result: MindooDBAppQueryResult<TIncludes>) => void,
      ) => {
        const { subscriptionId, result } = await this.rpc.call<{
          subscriptionId: string;
          result: MindooDBAppQueryResult<TIncludes>;
        }>("documents.liveQuery.subscribe", {
          databaseId: this.databaseId,
          query: normalizeDocumentQuery(query),
        });

        // Register the push listener before yielding to the event loop so
        // no follow-up result can slip past between subscribe and listen.
        let disposed = false;
        const unsubscribe = this.rpc.addMessageListener((message) => {
          if (!disposed && isQueryResultFor(subscriptionId, message)) {
            onResult(message.result as MindooDBAppQueryResult<TIncludes>);
          }
        });
        onResult(result);

        const subscription: MindooDBAppLiveQuerySubscription = {
          refresh: async () => {
            if (disposed) {
              return;
            }
            await this.rpc.call("documents.liveQuery.refresh", {
              subscriptionId,
            });
          },
          dispose: async () => {
            if (disposed) {
              return;
            }
            disposed = true;
            unsubscribe();
            await this.rpc.call("documents.liveQuery.unsubscribe", {
              subscriptionId,
            });
          },
        };
        return subscription;
      },
      getHeadCursor: async () =>
        await this.rpc.call("documents.getHeadCursor", {
          databaseId: this.databaseId,
        }),
      get: async (docId) =>
        await this.rpc.call("documents.get", {
          databaseId: this.databaseId,
          docId,
        }),
      getRichText: async (docId, path, options) =>
        await this.rpc.call("documents.richText.get", {
          databaseId: this.databaseId,
          docId,
          path,
          revisionId: options?.revisionId,
        }),
      getTextCursors: async (docId, path, positions, options) =>
        await this.rpc.call("documents.textCursors.get", {
          databaseId: this.databaseId,
          docId,
          path,
          positions,
          heads: options?.heads,
          move: options?.move,
          revisionId: options?.revisionId,
        }),
      resolveTextCursors: async (docId, path, cursors, options) =>
        await this.rpc.call("documents.textCursors.resolve", {
          databaseId: this.databaseId,
          docId,
          path,
          cursors,
          heads: options?.heads,
          revisionId: options?.revisionId,
        }),
      getAutomergeSnapshot: async (docId, options) =>
        await this.rpc.call("documents.automerge.getSnapshot", {
          databaseId: this.databaseId,
          docId,
          revisionId: options?.revisionId,
        }),
      applyAutomergeChanges: async (docId, patch) =>
        await this.rpc.call("documents.automerge.applyChanges", {
          databaseId: this.databaseId,
          docId,
          patch,
        }),
      applyAutomergeChangesBatch: async (items) => {
        if (items.length === 0) return [];
        try {
          return await this.rpc.call<MindooDBAppAutomergePatchResult[]>("documents.automerge.applyChangesBatch", {
            databaseId: this.databaseId,
            items,
          });
        } catch (error) {
          if (!isMethodNotFoundError(error)) throw error;
          const results: MindooDBAppAutomergePatchResult[] = [];
          for (const item of items) {
            results.push(await this.rpc.call<MindooDBAppAutomergePatchResult>("documents.automerge.applyChanges", {
              databaseId: this.databaseId,
              docId: item.docId,
              patch: item.patch,
            }));
          }
          return results;
        }
      },
      create: async (input) =>
        await this.rpc.call("documents.create", {
          databaseId: this.databaseId,
          input,
        }),
      createMany: async (inputs) => {
        if (inputs.length === 0) {
          return { ids: [] };
        }
        try {
          return await this.rpc.call<{ ids: string[] }>("documents.createMany", {
            databaseId: this.databaseId,
            inputs,
          });
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          // Older Haven host without the bulk RPC: sequential creates.
          const ids: string[] = [];
          for (const input of inputs) {
            const document = await this.rpc.call<{ id: string }>("documents.create", {
              databaseId: this.databaseId,
              input,
            });
            ids.push(document.id);
          }
          return { ids };
        }
      },
      update: async (docId, patch) =>
        await this.rpc.call("documents.update", {
          databaseId: this.databaseId,
          docId,
          patch,
        }),
      updateMany: async (updates) => {
        if (updates.length === 0) return { changed: [], skipped: [] };
        try {
          return await this.rpc.call<MindooDBAppUpdateManyResult>("documents.updateMany", {
            databaseId: this.databaseId,
            updates,
          });
        } catch (error) {
          if (!isMethodNotFoundError(error)) throw error;
          // Older Haven host without the bulk RPC: sequential updates.
          const changed = new Set<string>();
          const skipped = new Set<string>();
          for (const { docId, patch } of updates) {
            if (skipped.has(docId)) continue;
            // Such a host reports a missing document as a plain error, so ask first.
            const known = changed.has(docId) || (await this.rpc.call("documents.get", { databaseId: this.databaseId, docId }).catch((failure) => {
              // An app that may write but not read cannot ask; then the update itself tells.
              if (failure instanceof Error && failure.name === "forbidden") return true;
              throw failure;
            }));
            if (!known) {
              skipped.add(docId);
              continue;
            }
            await this.rpc.call("documents.update", { databaseId: this.databaseId, docId, patch });
            changed.add(docId);
          }
          return { changed: [...changed], skipped: [...skipped] };
        }
      },
      addRecipients: async (docId, recipients, options) =>
        await this.rpc.call("documents.addRecipients", {
          databaseId: this.databaseId,
          docId,
          recipients,
          ...(options?.history ? { history: options.history } : {}),
        }),
      revealHistory: async (docId, recipients) =>
        await this.rpc.call("documents.revealHistory", {
          databaseId: this.databaseId,
          docId,
          recipients,
        }),
      removeRecipients: async (docId, recipients) =>
        await this.rpc.call("documents.removeRecipients", {
          databaseId: this.databaseId,
          docId,
          recipients,
        }),
      setRecipients: async (docId, recipients, options) =>
        await this.rpc.call("documents.setRecipients", {
          databaseId: this.databaseId,
          docId,
          recipients,
          recipientOptions: options,
        }),
      createDepositKey: async (groupDocId) =>
        await this.rpc.call("documents.createDepositKey", {
          databaseId: this.databaseId,
          groupDocId,
        }),
      listDepositKeys: async (groupDocId) =>
        await this.rpc.call("documents.listDepositKeys", {
          databaseId: this.databaseId,
          ...(groupDocId ? { groupDocId } : {}),
        }),
      delete: async (docId) =>
        await this.rpc.call("documents.delete", {
          databaseId: this.databaseId,
          docId,
        }),
      deleteMany: async (docIds) => {
        if (docIds.length === 0) {
          return { ok: true as const };
        }
        try {
          return await this.rpc.call<{ ok: true }>("documents.deleteMany", {
            databaseId: this.databaseId,
            docIds,
          });
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          // Older Haven host without the bulk RPC: sequential deletes.
          for (const docId of docIds) {
            await this.rpc.call("documents.delete", {
              databaseId: this.databaseId,
              docId,
            });
          }
          return { ok: true as const };
        }
      },
      undelete: async (docId) =>
        await this.rpc.call("documents.undelete", {
          databaseId: this.databaseId,
          docId,
        }),
      undeleteMany: async (docIds) => {
        if (docIds.length === 0) return { changed: [], skipped: [] };
        try {
          return await this.rpc.call<MindooDBAppUpdateManyResult>("documents.undeleteMany", {
            databaseId: this.databaseId,
            docIds,
          });
        } catch (error) {
          if (!isMethodNotFoundError(error)) throw error;
          // Older Haven host without the bulk RPC: sequential undeletes.
          const changed: string[] = [];
          const skipped: string[] = [];
          for (const docId of new Set(docIds)) {
            // Such a host answers the same for a document that is not deleted, so ask first.
            const alive = await this.rpc.call("documents.get", { databaseId: this.databaseId, docId }).catch((failure) => {
              if (failure instanceof Error && failure.name === "forbidden") return null;
              throw failure;
            });
            const back =
              !alive &&
              (await this.rpc.call("documents.undelete", { databaseId: this.databaseId, docId }).catch((failure) => {
                if (failure instanceof Error && /\bnot found\b/i.test(failure.message)) return false;
                throw failure;
              }));
            (back ? changed : skipped).push(docId);
          }
          return { changed, skipped };
        }
      },
      requestPurge: async (docIds) =>
        await this.rpc.call("documents.requestPurge", {
          databaseId: this.databaseId,
          docIds,
        }),
      canCreate: async (input) =>
        await this.rpc.call("documents.canCreate", {
          databaseId: this.databaseId,
          input: input ?? {},
        }),
      canChange: async (docId) =>
        await this.rpc.call("documents.canChange", {
          databaseId: this.databaseId,
          docId,
        }),
      canDelete: async (docId) =>
        await this.rpc.call("documents.canDelete", {
          databaseId: this.databaseId,
          docId,
        }),
      canUndelete: async (docId) =>
        await this.rpc.call("documents.canUndelete", {
          databaseId: this.databaseId,
          docId,
        }),
      getDefaultCreateKeyId: async () =>
        await this.rpc.call("documents.getDefaultCreateKeyId", {
          databaseId: this.databaseId,
        }),
      listCreateKeys: async () => {
        try {
          return await this.rpc.call("documents.listCreateKeys", {
            databaseId: this.databaseId,
          });
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          const keyId = await this.rpc.call<string>("documents.getDefaultCreateKeyId", {
            databaseId: this.databaseId,
          });
          return [{ keyId, isDefault: true }];
        }
      },
      listHistory: async (docId) =>
        await this.rpc.call("documents.history.list", {
          databaseId: this.databaseId,
          docId,
        }),
      getAtTimestamp: async (docId, timestamp) =>
        await this.rpc.call("documents.history.getAtTimestamp", {
          databaseId: this.databaseId,
          docId,
          timestamp,
        }),
      getAtRevision: async (docId, revisionId, options) =>
        await this.rpc.call("documents.history.getAtRevision", {
          databaseId: this.databaseId,
          docId,
          revisionId,
          phase: options?.phase,
        }),
      getAtHeads: async (docId, headIds) =>
        await this.rpc.call("documents.history.getAtHeads", {
          databaseId: this.databaseId,
          docId,
          headIds,
        }),
      getAtVersion: async (docId, version) =>
        await this.rpc.call("documents.history.getAtVersion", {
          databaseId: this.databaseId,
          docId,
          version,
        }),
      compareVersions: async (docId, a, b) =>
        await this.rpc.call("documents.history.compareVersions", {
          databaseId: this.databaseId,
          docId,
          a,
          ...(b === undefined ? {} : { b }),
        }),
      changesSince: async (docId, version, options) =>
        await this.rpc.call("documents.history.changesSince", {
          databaseId: this.databaseId,
          docId,
          version,
          ...(options?.details ? { details: true } : {}),
        }),
      listVerification: async (docId, revisionIds) =>
        await this.rpc.call("documents.history.listVerification", {
          databaseId: this.databaseId,
          docId,
          revisionIds,
        }),
    };

    this.identity = {
      signStatement: async (input) =>
        await this.rpc.call("identity.signStatement", {
          databaseId: this.databaseId,
          ...input,
        }),
    };

    this.timestamps = {
      rfc3161: async (input) =>
        await this.rpc.call("timestamps.rfc3161", {
          databaseId: this.databaseId,
          ...input,
        }),
      listProviders: async () =>
        await this.rpc.call("timestamps.listProviders", {
          databaseId: this.databaseId,
        }),
    };

    this.directory = {
      excerpt: async (publicKeys) =>
        await this.rpc.call("directory.excerpt", {
          databaseId: this.databaseId,
          publicKeys,
        }),
      listUsers: (async (options?: MindooDBAppListUsersOptions) => {
        let result: string[] | MindooDBAppListUsersPage;
        try {
          result = await this.rpc.call<string[] | MindooDBAppListUsersPage>(
            "directory.listUsers",
            options
              ? {
                  databaseId: this.databaseId,
                  query: options.query,
                  cursor: options.cursor ?? undefined,
                  limit: options.limit,
                }
              : { databaseId: this.databaseId },
          );
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          result = [];
        }
        if (!options) {
          return Array.isArray(result) ? result : result.users;
        }
        // hosts without paging answer with the full list
        return Array.isArray(result) ? pageUsers(result, options) : result;
      }) as MindooDBAppDirectoryApi["listUsers"],
      lookupUsers: async (usernames) => {
        try {
          return await this.rpc.call<MindooDBAppDirectoryPerson[]>("directory.lookupUsers", {
            databaseId: this.databaseId,
            usernames,
          });
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          // Hosts without name lookups: usernames only, callers fall back to the common name.
          return usernames.map((username) => ({ username }));
        }
      },
      searchUsers: async (options) => {
        const query = typeof options?.query === "string" ? options.query.trim() : "";
        if (!query) {
          return [];
        }
        const limit = Math.min(
          Math.max(1, Math.floor(options.limit ?? SEARCH_USERS_DEFAULT_LIMIT)),
          SEARCH_USERS_MAX_LIMIT,
        );
        try {
          return await this.rpc.call<MindooDBAppDirectoryPerson[]>("directory.searchUsers", {
            databaseId: this.databaseId,
            query,
            limit,
          });
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
        }
        // Older hosts search usernames only: the first word narrows the list on
        // the host, names come from lookupUsers, the ranking is the same.
        const directory = this.directory;
        const [firstWord] = query.split(/\s+/);
        const page = await directory.listUsers({ query: firstWord, limit: 500 });
        const people = page.users.length
          ? await directory.lookupUsers(page.users.slice(0, 200))
          : [];
        return searchDirectoryPeople(people, { query, limit });
      },
      mailGateways: async () => {
        try {
          const gateways = await this.rpc.call<MindooDBAppMailGateway[]>("directory.mailGateways", {
            databaseId: this.databaseId,
          });
          return Array.isArray(gateways) ? gateways : [];
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          return [];
        }
      },
      mailAddressesFor: async (usernames) => {
        try {
          const found = await this.rpc.call<MindooDBAppMailAddresses[]>("directory.mailAddressesFor", {
            databaseId: this.databaseId,
            usernames,
          });
          return Array.isArray(found) ? found : [];
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          return usernames.map((username) => ({ username, addresses: [] }));
        }
      },
    };

    this.calendar = {
      freeBusy: async (request) => {
        const { usernames, from, to } = normalizeFreeBusyRequest(request);
        if (!usernames.length) {
          return [];
        }
        try {
          const found = await this.rpc.call<MindooDBAppFreeBusyResult[]>("calendar.freeBusy", {
            databaseId: this.databaseId,
            usernames,
            from,
            to,
          });
          return Array.isArray(found) ? found : unknownFreeBusy(usernames);
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          return unknownFreeBusy(usernames);
        }
      },
      colleagueEvents: async (request) => {
        const { usernames, from, to } = normalizeFreeBusyRequest(request);
        if (usernames.length > COLLEAGUE_EVENTS_MAX_USERS) {
          throw new RangeError(`calendar.colleagueEvents: at most ${COLLEAGUE_EVENTS_MAX_USERS} people per call.`);
        }
        if (!usernames.length) {
          return [];
        }
        try {
          const found = await this.rpc.call<MindooDBAppColleagueCalendar[]>("calendar.colleagueEvents", {
            databaseId: this.databaseId,
            usernames,
            from,
            to,
          });
          return Array.isArray(found) ? found : unsharedCalendars(usernames);
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          return unsharedCalendars(usernames);
        }
      },
      sharedCalendars: async () => {
        try {
          const found = await this.rpc.call<MindooDBAppSharedCalendar[]>("calendar.sharedCalendars", {
            databaseId: this.databaseId,
          });
          return Array.isArray(found) ? found : [];
        } catch (error) {
          if (!isMethodNotFoundError(error)) {
            throw error;
          }
          return [];
        }
      },
    };

    const mailCall = async <T>(method: string, params: Record<string, unknown>, fallback: T): Promise<T> => {
      try {
        return await this.rpc.call<T>(method, { databaseId: this.databaseId, ...params });
      } catch (error) {
        if (!isMethodNotFoundError(error)) {
          throw error;
        }
        return fallback;
      }
    };
    this.mail = {
      groups: async (accounts) =>
        await mailCall<MindooDBAppMailboxGroups>("mail.groups", { accounts: accounts ?? [] }, { supported: false }),
      delegations: async () => {
        const found = await mailCall<MindooDBAppMailDelegation[]>("mail.delegations", {}, []);
        return Array.isArray(found) ? found : [];
      },
      setDelegation: async (request) => {
        await this.rpc.call("mail.setDelegation", { databaseId: this.databaseId, ...request });
      },
      sharedWithMe: async () => {
        const found = await mailCall<MindooDBAppMailSharedWithMe[]>("mail.sharedWithMe", {}, []);
        return Array.isArray(found) ? found : [];
      },
      teams: async () => {
        const found = await mailCall<MindooDBAppTeamMailbox[]>("mail.teams", {}, []);
        return Array.isArray(found) ? found : [];
      },
      secureLinkPolicy: async () =>
        await mailCall<MindooDBAppSecureLinkPolicy>(
          "mail.secureLinkPolicy",
          {},
          { enabled: false, reason: "unsupported", maxLifetimeDays: 0, maxBytes: 0 },
        ),
      createSecureMessage: async (input) =>
        await this.rpc.call<MindooDBAppSecureLinkCreated>("mail.createSecureMessage", {
          databaseId: this.databaseId,
          ...input,
          attachments: (input.attachments ?? []).map((a) => ({ name: a.name, type: a.type, data: a.data })),
        }),
      requestFiles: async (input) =>
        await this.rpc.call<MindooDBAppSecureLinkCreated>("mail.requestFiles", { databaseId: this.databaseId, ...input }),
      secureLinks: async () => {
        const found = await mailCall<MindooDBAppSecureLink[]>("mail.secureLinks", {}, []);
        return Array.isArray(found) ? found : [];
      },
      revokeSecureLink: async (id) => {
        await this.rpc.call("mail.revokeSecureLink", { databaseId: this.databaseId, id });
      },
      setSecureLinkSecret: async (id, secret) =>
        await this.rpc.call<{ secret: string }>("mail.setSecureLinkSecret", { databaseId: this.databaseId, id, secret }),
    };

    this.guestFolders = {
      policy: async () => {
        try {
          return await this.rpc.call<MindooDBAppSecureLinkPolicy>("guestFolders.policy", { databaseId: this.databaseId });
        } catch (error) {
          // Older hosts do not know guest folders.
          if (isMethodNotFoundError(error)) return { enabled: false, reason: "unsupported", maxLifetimeDays: 0, maxBytes: 0 };
          throw error;
        }
      },
      create: async (input) =>
        await this.rpc.call<MindooDBAppGuestFolderCreated>("guestFolders.create", {
          databaseId: this.databaseId,
          ...input,
          attachments: (input.attachments ?? []).map((a) => ({ name: a.name, type: a.type, data: a.data })),
        }),
      update: async (folderId, content) => {
        await this.rpc.call("guestFolders.update", {
          databaseId: this.databaseId,
          folderId,
          fields: content.fields,
          attachments: (content.attachments ?? []).map((a) => ({ name: a.name, type: a.type, data: a.data })),
        });
      },
      list: async () => {
        const found = await this.rpc.call<MindooDBAppGuestFolder[]>("guestFolders.list", { databaseId: this.databaseId });
        return Array.isArray(found) ? found : [];
      },
      revoke: async (folderId) => {
        await this.rpc.call("guestFolders.revoke", { databaseId: this.databaseId, folderId });
      },
      setSecret: async (folderId, secret) =>
        await this.rpc.call<{ secret: string; url?: string }>("guestFolders.setSecret", { databaseId: this.databaseId, folderId, secret }),
      setTeam: async (members) => {
        await this.rpc.call("guestFolders.setTeam", { databaseId: this.databaseId, members });
      },
    };

    this.attachments = {
      list: async (docId, options) =>
        await this.rpc.call("attachments.list", {
          databaseId: this.databaseId,
          docId,
          timestamp: options?.timestamp,
          revisionId: options?.revisionId,
        }),
      remove: async (docId, attachmentName) =>
        await this.rpc.call("attachments.remove", {
          databaseId: this.databaseId,
          docId,
          attachmentName,
        }),
      openReadStream: async (docId, attachmentName, options) => {
        const result = await this.rpc.call<MindooDBAppBridgeStreamOpenResult>(
          "attachments.openReadStream",
          {
            databaseId: this.databaseId,
            docId,
            attachmentName,
            timestamp: options?.timestamp,
            revisionId: options?.revisionId,
          },
        );
        return new MindooDBAppReadableAttachmentStreamImpl(
          this.rpc,
          result.streamId,
        );
      },
      openWriteStream: async (docId, attachmentName, contentType) => {
        const result = await this.rpc.call<MindooDBAppBridgeStreamOpenResult>(
          "attachments.openWriteStream",
          {
            databaseId: this.databaseId,
            docId,
            attachmentName,
            contentType,
          },
        );
        return new MindooDBAppWritableAttachmentStreamImpl(
          this.rpc,
          result.streamId,
        );
      },
      scan: async (docId, options) => {
        const scannerTab = shouldUseWindowedHostTab()
          ? window.open("", "_blank")
          : null;
        if (scannerTab) {
          try {
            scannerTab.document.title = "Opening document scanner...";
            const preparedSession = await this.rpc.call<{
              sessionId: string;
              scanUrl: string;
            }>("attachments.prepareScanSession", {
              databaseId: this.databaseId,
              docId,
              defaultFileName: options?.defaultFileName,
              preset: options?.preset,
              mimeType: options?.mimeType,
            });
            scannerTab.location.href = preparedSession.scanUrl;
            return await this.rpc.call<MindooDBAppScanAttachmentResult>(
              "attachments.awaitScanSession",
              {
                databaseId: this.databaseId,
                sessionId: preparedSession.sessionId,
              },
            );
          } catch (error) {
            scannerTab.close();
            throw error;
          }
        }

        return await this.rpc.call<MindooDBAppScanAttachmentResult>(
          "attachments.scanAndWrite",
          {
            databaseId: this.databaseId,
            docId,
            defaultFileName: options?.defaultFileName,
            preset: options?.preset,
            mimeType: options?.mimeType,
          },
        );
      },
      preparePreviewSession: async (docId, attachmentName, options) =>
        await this.rpc.call("attachments.preparePreviewSession", {
          databaseId: this.databaseId,
          docId,
          attachmentName,
          timestamp: options?.timestamp,
          revisionId: options?.revisionId,
        }),
      openPreview: async (docId, attachmentName, options) => {
        const previewTab = shouldUseWindowedHostTab()
          ? window.open("", "_blank")
          : null;
        if (previewTab) {
          try {
            previewTab.document.title = "Opening attachment preview...";
            const previewSession = await this.rpc.call<{
              sessionId: string;
              previewUrl: string;
            }>("attachments.preparePreviewSession", {
              databaseId: this.databaseId,
              docId,
              attachmentName,
              timestamp: options?.timestamp,
              revisionId: options?.revisionId,
            });
            previewTab.location.href = previewSession.previewUrl;
            return { ok: true };
          } catch (error) {
            previewTab.close();
            throw error;
          }
        }

        return await this.rpc.call("attachments.openPreview", {
          databaseId: this.databaseId,
          docId,
          attachmentName,
          timestamp: options?.timestamp,
          revisionId: options?.revisionId,
        });
      },
      sendToApp: async (docId, attachmentName, options) => {
        try {
          return await this.rpc.call<MindooDBAppSendResult>("attachments.sendToApp", {
            databaseId: this.databaseId,
            docId,
            attachmentName,
            ...(options?.targetId ? { targetId: options.targetId } : {}),
            ...(cleanSendHints(options?.hints) ? { hints: cleanSendHints(options?.hints) } : {}),
          });
        } catch (error) {
          const code = (error as { code?: unknown } | null)?.code;
          if (code === "method-not-found" || code === "unsupported") {
            return { status: "unavailable", message: "This Haven cannot send attachments to other apps yet." };
          }
          throw error;
        }
      },
      pin: async (docId, attachmentName) => {
        try {
          return await this.rpc.call<MindooDBAppAttachmentPinResult>("attachments.pin", {
            databaseId: this.databaseId,
            docId,
            attachmentName,
          });
        } catch (error) {
          throw asUnsupportedPinError(error);
        }
      },
      unpin: async (docId, attachmentName) => {
        try {
          return await this.rpc.call<{ ok: true }>("attachments.unpin", {
            databaseId: this.databaseId,
            docId,
            attachmentName,
          });
        } catch (error) {
          // Nothing can be pinned on such a host, so nothing needs releasing.
          if (isMethodNotFoundError(error)) return { ok: true as const };
          throw error;
        }
      },
      availability: async (refs) => {
        try {
          return await this.rpc.call<MindooDBAppAttachmentAvailability[]>(
            "attachments.availability",
            { databaseId: this.databaseId, refs },
          );
        } catch (error) {
          if (!isMethodNotFoundError(error)) throw error;
          // Hosts without pins keep every attachment of a local replica.
          const rows: MindooDBAppAttachmentAvailability[] = [];
          for (const ref of refs) {
            const files = await this.attachments.list(ref.docId);
            for (const file of files) {
              if (
                ref.attachmentName !== undefined &&
                ref.attachmentName !== file.attachmentId &&
                ref.attachmentName !== file.fileName
              ) {
                continue;
              }
              rows.push({
                docId: ref.docId,
                attachmentId: file.attachmentId,
                state: "local",
                bytesLocal: file.size,
                size: file.size,
                pinned: false,
              });
            }
          }
          return rows;
        }
      },
      listPins: async () => {
        try {
          return await this.rpc.call<MindooDBAppAttachmentPin[]>("attachments.listPins", {
            databaseId: this.databaseId,
          });
        } catch (error) {
          if (isMethodNotFoundError(error)) return [];
          throw error;
        }
      },
      onAvailabilityChange: async (listener) => {
        let subscriptionId: string;
        try {
          ({ subscriptionId } = await this.rpc.call<{ subscriptionId: string }>(
            "attachments.availability.subscribe",
            { databaseId: this.databaseId },
          ));
        } catch (error) {
          if (!isMethodNotFoundError(error)) throw error;
          // Nothing ever changes on a host without pins.
          return { dispose: async () => {} };
        }
        let disposed = false;
        const unsubscribe = this.rpc.addMessageListener((message) => {
          if (!disposed && isAttachmentAvailabilityFor(subscriptionId, message)) {
            listener(message.availability);
          }
        });
        return {
          dispose: async () => {
            if (disposed) return;
            disposed = true;
            unsubscribe();
            await this.rpc.call("attachments.availability.unsubscribe", { subscriptionId });
          },
        };
      },
      extractText: async (input) => {
        return await this.rpc.call("attachments.extractText", {
          databaseId: this.databaseId,
          bytes: input.bytes,
          mimeType: input.mimeType,
          fileName: input.fileName,
          format: input.format,
          languages: input.languages,
        });
      },
    };
  }

  /** Returns database metadata for the currently opened binding. */
  async info(): Promise<MindooDBAppDatabaseInfo> {
    return await this.rpc.call("databases.info", {
      databaseId: this.databaseId,
    });
  }

  /** Reads the full-text configuration from the synced `dbsetup` document. */
  async getFulltextSetup(): Promise<MindooDBAppFulltextSetup | null> {
    const result = await this.rpc.call<{ config: MindooDBAppFulltextSetup | null }>(
      "database.getFulltextSetup",
      { databaseId: this.databaseId },
    );
    return result.config;
  }

  /** Writes (or removes, with `null`) the full-text configuration. */
  async setFulltextSetup(config: MindooDBAppFulltextSetup | null): Promise<void> {
    await this.rpc.call("database.setFulltextSetup", {
      databaseId: this.databaseId,
      config,
    });
  }

  /** Reads the attachment extraction configuration from the synced `dbsetup` document. */
  async getExtractionSetup(): Promise<MindooDBAppExtractionSetup | null> {
    const result = await this.rpc.call<{ config: MindooDBAppExtractionSetup | null }>(
      "database.getExtractionSetup",
      { databaseId: this.databaseId },
    );
    return result.config;
  }

  /** Writes (or removes, with `null`) the attachment extraction configuration. */
  async setExtractionSetup(config: MindooDBAppExtractionSetup | null): Promise<void> {
    await this.rpc.call("database.setExtractionSetup", {
      databaseId: this.databaseId,
      config,
    });
  }

  /** The filing store `store` of this database (folders without changing documents). */
  get activity(): MindooDBAppActivityApi {
    const rpc = this.rpc;
    const databaseId = this.databaseId;
    return {
      list: async (options) => {
        try {
          return await rpc.call<MindooDBAppActivityPage>("activity.list", { databaseId, ...options });
        } catch (error) {
          if (!isMethodNotFoundError(error)) throw error;
          // Hosts without change feeds.
          return { events: [], nextCursor: null };
        }
      },
      getChange: async (ref) => {
        try {
          return await rpc.call<MindooDBAppActivityEvent | null>("activity.getChange", { databaseId, ref });
        } catch (error) {
          if (!isMethodNotFoundError(error)) throw error;
          return null;
        }
      },
    };
  }

  filing(store: string): MindooDBAppFilingApi {
    if (typeof store !== "string" || !store) {
      throw new Error("database.filing(store): store must be a non-empty string.");
    }
    const rpc = this.rpc;
    const databaseId = this.databaseId;
    const call = <T = void>(method: string, params: Record<string, unknown> = {}) =>
      rpc.call<T>(`filing.${method}`, { databaseId, store, ...params });
    const toFolderIds = (value: string | string[]) => (Array.isArray(value) ? [...value] : [value]);
    const toRef = (ref: MindooDBAppFilingRef) => (typeof ref === "string" ? { docId: ref } : { ...ref });
    return {
      store,
      add: async (ref, folderIds) => {
        await call("add", { ref: toRef(ref), folderIds: toFolderIds(folderIds) });
      },
      remove: async (ref, folderIds) => {
        await call("remove", {
          ref: toRef(ref),
          ...(folderIds === undefined ? {} : { folderIds: toFolderIds(folderIds) }),
        });
      },
      move: async (ref, options) => {
        await call("move", {
          ref: toRef(ref),
          to: toFolderIds(options.to),
          ...(options.from === undefined ? {} : { from: toFolderIds(options.from) }),
        });
      },
      foldersOf: async (ref) => (await call<{ folderIds: string[] }>("foldersOf", { ref: toRef(ref) })).folderIds,
      contents: async (folderId, options) =>
        await call("contents", { folderId, limit: options?.limit, cursor: options?.cursor ?? null }),
      count: async (folderId) => (await call<{ count: number }>("count", { folderId })).count,
      createFolder: async (input) => (await call<{ folder: Awaited<ReturnType<MindooDBAppFilingApi["createFolder"]>> }>("createFolder", { input })).folder,
      updateFolder: async (folderId, changes) => {
        await call("updateFolder", { folderId, changes });
      },
      renameFolder: async (folderId, name) => {
        await call("updateFolder", { folderId, changes: { name } });
      },
      deleteFolder: async (folderId, options) => {
        await call("deleteFolder", { folderId, keepFiling: options?.keepFiling === true });
      },
      getFolder: async (folderId) =>
        (await call<{ folder: Awaited<ReturnType<MindooDBAppFilingApi["getFolder"]>> }>("getFolder", { folderId })).folder,
      listFolders: async () =>
        (await call<{ folders: Awaited<ReturnType<MindooDBAppFilingApi["listFolders"]>> }>("listFolders")).folders,
      prune: async (options) =>
        await call("prune", {
          ...(options?.databaseIds ? { databaseIds: [...options.databaseIds] } : {}),
          ...(options?.gracePeriodMs !== undefined ? { gracePeriodMs: options.gracePeriodMs } : {}),
        }),
    };
  }

  /** Reads the summary buffer configuration from the synced `dbsetup` document. */
  async getSummarySetup(): Promise<MindooDBAppSummarySetup | null> {
    const result = await this.rpc.call<{ config: MindooDBAppSummarySetup | null }>(
      "database.getSummarySetup",
      { databaseId: this.databaseId },
    );
    return result.config;
  }

  /** Writes (or removes, with `null`) the summary buffer configuration. */
  async setSummarySetup(config: MindooDBAppSummarySetup | null): Promise<void> {
    await this.rpc.call("database.setSummarySetup", {
      databaseId: this.databaseId,
      config,
    });
  }
}

/**
 * Top-level session facade returned by `bridge.connect()`.
 *
 * Wraps the `PortRpcClient` and provides:
 * - `getLaunchContext()` / `listDatabases()` -- read-only session metadata.
 * - `openDatabase(id)` -- creates a `MindooDBAppDatabaseImpl` for CRUD
 *   and attachment operations.
 * - `createViewNavigator(input)` / `openViewNavigator(viewId)` -- allocate
 *   a host-side navigator and return a `MindooDBAppViewNavigatorImpl`.
 * - `onThemeChange` / `onViewportChange` / `onUiPreferencesChange` /
 *   `onLocaleChange` -- subscribe to push events from
 *   the host.
 * - `disconnect()` -- sends a disconnect RPC, then unconditionally disposes
 *   the port client.
 */
class MindooDBAppDragApiImpl implements MindooDBAppDragApi {
  private profile: MindooDBAppDragProfile | null = null;
  private readonly unbindSources = new Set<() => void>();
  /** Files of this app's latest drag, by id, until they expire after the drop. */
  private offeredFiles = new Map<string, MindooDBAppDragFileOffer>();
  private offeredFilesTimer: ReturnType<typeof setTimeout> | null = null;
  private dragCounter = 0;

  constructor(private readonly rpc: PortRpcClient) {
    this.rpc.addMessageListener((message) => {
      if (message.kind === "drag-file-request") {
        void this.answerFileRequest(message.requestId, message.fileId);
        return;
      }
      if (isDragOverMessage(message)) {
        const result = this.profile?.onOver?.({
          x: message.x,
          y: message.y,
          types: message.types,
          files: message.files ?? [],
        });
        const accept = result?.accept ?? true;
        void this.rpc.call("drag.reportHover", {
          accept,
          effect: accept ? (result?.effect ?? "copy") : "forbidden",
        }).catch((error: unknown) => {
          console.warn("[mindoodb-app-sdk] Could not report a drag hover.", error);
        });
        return;
      }
      if (isDragLeaveMessage(message)) {
        this.profile?.onLeave?.();
        return;
      }
      if (isDragDropMessage(message)) {
        const dropId = message.dropId;
        this.profile?.onDrop?.({
          x: message.x,
          y: message.y,
          items: message.items,
          files: (message.files ?? []).map((file) => ({
            type: file.type,
            name: file.name,
            ...(file.size !== undefined ? { size: file.size } : {}),
            read: async () => {
              const result = await this.rpc.call<{ bytes: ArrayBuffer; type?: string }>("drag.readFile", { dropId, fileId: file.id });
              return new Blob([result.bytes], { type: result.type || file.type });
            },
          })),
          ...(message.from ? { from: { ...message.from } } : {}),
        });
      }
    });
  }

  async setProfile(profile: MindooDBAppDragProfile): Promise<void> {
    this.profile = profile;
    const acceptsFiles = normalizeDragFileAccepts(profile.acceptsFiles);
    await this.rpc.call("drag.setProfile", {
      accepts: normalizeDragAccepts(profile.accepts, acceptsFiles.length > 0),
      ...(acceptsFiles.length ? { acceptsFiles } : {}),
      ...(profile.acceptsOwnDrags === true ? { acceptsOwnDrags: true } : {}),
    });
  }

  async start(input: MindooDBAppDragStartInput): Promise<MindooDBAppDragStartResult> {
    const normalized = normalizeDragStartInput(input);
    this.clearOfferedFiles();
    this.dragCounter += 1;
    const files = (normalized.files ?? []).map((file, index) => {
      const id = `f${this.dragCounter}-${index}`;
      this.offeredFiles.set(id, file);
      return { id, type: file.type, name: file.name, ...(file.size !== undefined ? { size: file.size } : {}) };
    });
    try {
      return await this.rpc.call<MindooDBAppDragStartResult>("drag.start", {
        ...normalized,
        ...(files.length ? { files } : {}),
      });
    } finally {
      // Targets read files after the drop; keep them for a while, then let go.
      if (this.offeredFiles.size) {
        this.offeredFilesTimer = setTimeout(() => this.clearOfferedFiles(), MINDOODB_APP_DRAG_FILE_TTL_MS);
      }
    }
  }

  private clearOfferedFiles() {
    if (this.offeredFilesTimer) clearTimeout(this.offeredFilesTimer);
    this.offeredFilesTimer = null;
    this.offeredFiles = new Map();
  }

  private async answerFileRequest(requestId: string, fileId: string) {
    const offer = this.offeredFiles.get(fileId);
    try {
      if (!offer) throw new Error("The drag's files are no longer available.");
      const produced = await offer.read();
      const bytes =
        produced instanceof Blob
          ? await produced.arrayBuffer()
          : produced instanceof ArrayBuffer
            ? produced.slice(0)
            : produced.buffer.slice(produced.byteOffset, produced.byteOffset + produced.byteLength) as ArrayBuffer;
      if (bytes.byteLength > MINDOODB_APP_MAX_DRAG_FILE_BYTES) {
        throw new Error(`The file is larger than ${MINDOODB_APP_MAX_DRAG_FILE_BYTES} bytes.`);
      }
      this.rpc.postMessage(
        {
          protocol: PROTOCOL,
          kind: "drag-file-result",
          requestId,
          ok: true,
          bytes,
          type: (produced instanceof Blob && produced.type) || offer.type,
        },
        [bytes],
      );
    } catch (error) {
      this.rpc.postMessage({
        protocol: PROTOCOL,
        kind: "drag-file-result",
        requestId,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  async cancel(): Promise<void> {
    await this.rpc.call("drag.cancel", {});
  }

  async reportPointer(point: { x: number; y: number }): Promise<void> {
    await this.rpc.call("drag.reportPointer", normalizeDragPointerInput(point));
  }

  async release(point: { x: number; y: number }): Promise<void> {
    await this.rpc.call("drag.release", normalizeDragPointerInput(point));
  }

  bindSource(element: HTMLElement, options: MindooDBAppDragBindSourceOptions): () => void {
    const unbind = bindDragSource(
      element,
      options,
      (input) => this.start(input),
      {
        move: (x, y) => {
          void this.reportPointer({ x, y }).catch((error: unknown) => {
            console.warn("[mindoodb-app-sdk] Could not report a drag pointer.", error);
          });
        },
        release: (x, y) => {
          void this.release({ x, y }).catch((error: unknown) => {
            console.warn("[mindoodb-app-sdk] Could not release a drag.", error);
          });
        },
      },
    );
    this.unbindSources.add(unbind);
    return () => {
      unbind();
      this.unbindSources.delete(unbind);
    };
  }

  dispose() {
    this.unbindSources.forEach((unbind) => unbind());
    this.unbindSources.clear();
    this.clearOfferedFiles();
    this.profile = null;
  }
}

class MindooDBAppSessionImpl implements MindooDBAppSession {
  public readonly menus: MindooDBAppMenuApi;
  public readonly clipboard: MindooDBAppClipboardApiImpl;
  public readonly keys: MindooDBAppKeysApi;
  public readonly drag: MindooDBAppDragApiImpl;
  public readonly storage: MindooDBAppStorageApi;
  public readonly agent: MindooDBAppAgentApiImpl;
  private readonly incoming: MindooDBAppIncomingApiImpl;
  public readonly reminders: MindooDBAppRemindersApiImpl;
  public readonly ink: MindooDBAppInkApiImpl;
  public readonly foreignContent: MindooDBAppForeignContentClient;
  public readonly actions: MindooDBAppActionsApiImpl;
  public readonly backgroundTasks: MindooDBAppBackgroundTasksApiImpl;
  public readonly links: MindooDBAppLinksApiImpl;
  public readonly apps: MindooDBAppSendApiImpl;
  public readonly shelf: MindooDBAppShelfApiImpl;
  public readonly live: MindooDBAppLiveApiImpl;
  public readonly guests: MindooDBAppGuestsApiImpl;
  public readonly transfer: MindooDBAppTransferApiImpl;
  public readonly localFiles: MindooDBAppLocalFilesApiImpl;
  public readonly accounts: MindooDBAppAccountsApiImpl;
  public readonly families: MindooDBAppDatabaseFamiliesApiImpl;
  public readonly pdf: MindooDBAppPdfApiImpl;
  public readonly files: MindooDBAppFilesApiImpl;
  private readonly embedsClient: MindooDBAppEmbedsClient;
  public readonly components: MindooDBAppComponentsApi;
  public readonly embeds: MindooDBAppEmbedsApi;
  public readonly embedding: MindooDBAppEmbeddingApi;
  private readonly beforeCloseListeners = new Set<() => void | Promise<void>>();
  private hostShortcuts: readonly MindooDBAppHostShortcutBinding[] = DEFAULT_HAVEN_HOST_SHORTCUTS;
  private readonly stopHostShortcuts: () => void;
  private readonly stopHostFocus: () => void;
  private readonly stopSafeArea: () => void;
  private readonly stopDownloads: () => void;

  constructor(
    private readonly rpc: PortRpcClient,
    private readonly onDisconnect?: () => void,
    hostShortcutsEnabled = true,
    downloadsToShare = true,
  ) {
    this.menus = {
      show: async (input: MindooDBAppShowMenuInput) =>
        await this.rpc.call<MindooDBAppShowMenuResult>("menus.show", input),
      hide: async () => {
        await this.rpc.call("menus.hide", {});
      },
    };
    this.keys = {
      status: async (keyId: string) => {
        try {
          return await this.rpc.call<MindooDBAppKeyStatusResult>("keys.status", { keyId: String(keyId) });
        } catch (error) {
          const code = (error as { code?: unknown } | null)?.code;
          if (code === "method-not-found" || code === "unsupported") return { status: "unknown" };
          throw error;
        }
      },
      create: async (keyId: string) => {
        try {
          return await this.rpc.call<MindooDBAppKeyCreateResult>("keys.create", { keyId: String(keyId) });
        } catch (error) {
          const code = (error as { code?: unknown } | null)?.code;
          if (code === "method-not-found" || code === "unsupported") return { status: "unknown", done: false };
          throw error;
        }
      },
    };
    this.drag = new MindooDBAppDragApiImpl(this.rpc);
    this.agent = new MindooDBAppAgentApiImpl(this.rpc);
    this.incoming = new MindooDBAppIncomingApiImpl(this.rpc);
    this.reminders = new MindooDBAppRemindersApiImpl(this.rpc);
    this.ink = new MindooDBAppInkApiImpl(this.rpc);
    this.foreignContent = new MindooDBAppForeignContentClient(this.rpc);
    this.actions = new MindooDBAppActionsApiImpl(this.rpc);
    this.backgroundTasks = new MindooDBAppBackgroundTasksApiImpl(this.rpc);
    this.links = new MindooDBAppLinksApiImpl(this.rpc);
    this.apps = new MindooDBAppSendApiImpl(this.rpc);
    this.shelf = new MindooDBAppShelfApiImpl(this.rpc);
    this.clipboard = new MindooDBAppClipboardApiImpl(this.rpc);
    this.live = new MindooDBAppLiveApiImpl(this.rpc);
    this.guests = new MindooDBAppGuestsApiImpl(this.rpc);
    this.transfer = new MindooDBAppTransferApiImpl(this.rpc);
    this.localFiles = new MindooDBAppLocalFilesApiImpl(this.rpc);
    this.accounts = new MindooDBAppAccountsApiImpl(this.rpc);
    this.families = new MindooDBAppDatabaseFamiliesApiImpl(this.rpc, (databaseId) => this.openDatabase(databaseId));
    this.pdf = new MindooDBAppPdfApiImpl(this.rpc);
    this.files = new MindooDBAppFilesApiImpl(this.rpc);
    this.embedsClient = new MindooDBAppEmbedsClient(this.rpc);
    this.components = this.embedsClient.components;
    this.embeds = this.embedsClient.embeds;
    this.embedding = this.embedsClient.embedding;
    this.storage = {
      snapshot: async (options) =>
        await this.rpc.call<Record<string, string>>("appStorage.snapshot", {
          prefixes: options?.prefixes,
        }),
      get: async (key: string) =>
        await this.rpc.call<string | null>("appStorage.get", { key }),
      set: async (key: string, value: string) => {
        await this.rpc.call("appStorage.set", { key, value });
      },
      remove: async (key: string) => {
        await this.rpc.call("appStorage.remove", { key });
      },
      keys: async (options) =>
        await this.rpc.call<string[]>("appStorage.keys", { prefix: options?.prefix }),
      clear: async (options) => {
        await this.rpc.call("appStorage.clear", { prefix: options?.prefix });
      },
    };
    this.rpc.addMessageListener((message) => {
      if (message.kind === "before-close") {
        void this.handleBeforeClose(message.closeId);
      }
      if (message.kind === "shortcuts-changed") {
        const next = sanitizeHostShortcutBindings(message.shortcuts);
        if (next) {
          this.hostShortcuts = next;
        }
      }
    });
    this.stopHostShortcuts = hostShortcutsEnabled
      ? installHostShortcutCapture({
          getShortcuts: () => this.hostShortcuts,
          onInvoke: (action) => {
            try {
              this.rpc.postMessage({
                protocol: PROTOCOL,
                kind: "shortcut-invoked",
                action,
              });
            } catch (error) {
              console.warn("[mindoodb-app-sdk] Could not report a host shortcut.", error);
            }
          },
        })
      : () => undefined;
    // In Haven's own apps a frame cannot download a blob: link; those go to the share sheet.
    let downloadsActive = false;
    this.stopDownloads = downloadsToShare
      ? installDownloadCapture({ active: () => downloadsActive, share: (files) => this.files.share(files) })
      : () => undefined;
    if (downloadsToShare) {
      void this.getDevice()
        .then((device) => {
          downloadsActive = Boolean(device && device.platform !== "browser");
        })
        .catch(() => undefined);
    }
    this.stopHostFocus = installHostFocusCapture({
      onPointerDown: () => {
        try {
          this.rpc.postMessage({
            protocol: PROTOCOL,
            kind: "workspace-focus-requested",
          });
        } catch (error) {
          console.warn("[mindoodb-app-sdk] Could not request host focus.", error);
        }
      },
    });
    // Inside Haven the frame keeps clear of the unsafe areas until the app asks
    // otherwise, so the variables start at 0px (env() in an iframe would report
    // the whole device's insets) and follow every viewport change.
    applySafeAreaVariables(undefined);
    this.stopSafeArea = this.rpc.addMessageListener((message) => {
      if (isViewportChangedMessage(message)) {
        applySafeAreaVariables(message.viewport.safeAreaInsets);
      }
    });
  }

  /**
   * Lets every listener finish, then tells the host it may proceed.
   *
   * The ack is sent even when a listener fails: the host is going to tear the launch down
   * either way once its grace period elapses, and answering late only wastes that time.
   */
  private async handleBeforeClose(closeId: string) {
    try {
      await Promise.all(
        [...this.beforeCloseListeners].map(async (listener) => {
          try {
            await listener();
          } catch (error) {
            console.warn("[mindoodb-app-sdk] A before-close listener failed.", error);
          }
        }),
      );
    } finally {
      try {
        this.rpc.postMessage({
          protocol: PROTOCOL,
          kind: "before-close-ack",
          closeId,
        });
      } catch (error) {
        console.warn("[mindoodb-app-sdk] Could not acknowledge before-close.", error);
      }
    }
  }

  /** Returns the launch context provided by the Haven host. */
  async getLaunchContext(): Promise<MindooDBAppLaunchContext> {
    const context = await this.rpc.call<MindooDBAppLaunchContext>("session.getLaunchContext", {});
    applySafeAreaVariables(context?.viewport?.safeAreaInsets);
    return context;
  }

  /**
   * Asks the host to open an encrypted channel to a tenant-joined service.
   * The host owns the key exchange and the resulting session key; nothing
   * secret crosses back into the app.
   */
  async openSealedChannel(
    input: MindooDBAppSealedChannelOpenInput,
  ): Promise<MindooDBAppSealedChannelOpenResult> {
    return await this.rpc.call("sealedChannel.open", input);
  }

  /** Sends one request through an open channel; the host seals and opens it. */
  async sealedChannelRequest<T = unknown>(
    input: MindooDBAppSealedChannelRequestInput,
  ): Promise<T> {
    return await this.rpc.call<T>("sealedChannel.request", input);
  }

  /** Discards a channel host-side. */
  async closeSealedChannel(channelId: string): Promise<void> {
    await this.rpc.call("sealedChannel.close", { channelId });
  }

  /** Returns the product names currently licensed in the Haven host. */
  async getLicensedProducts(): Promise<string[]> {
    return await this.rpc.call("session.getLicensedProducts", {});
  }

  async openHavenView(view: MindooDBAppHavenView): Promise<void> {
    await this.rpc.call("session.openHavenView", { view });
  }

  async getMediaGateway(): Promise<MindooDBAppMediaGateway | null> {
    try {
      return (await this.rpc.call<MindooDBAppMediaGateway | null>("session.getMediaGateway", {})) ?? null;
    } catch (error) {
      // An older host does not know the method: it has no gateway to offer.
      const code = (error as { code?: unknown } | null)?.code;
      if (code === "method-not-found" || code === "unsupported") {
        return null;
      }
      throw error;
    }
  }

  async getEventGateway(): Promise<MindooDBAppEventGateway | null> {
    try {
      return (await this.rpc.call<MindooDBAppEventGateway | null>("session.getEventGateway", {})) ?? null;
    } catch (error) {
      // An older host does not know the method: it names no gateway.
      const code = (error as { code?: unknown } | null)?.code;
      if (code === "method-not-found" || code === "unsupported") {
        return null;
      }
      throw error;
    }
  }

  async getDevice(): Promise<MindooDBAppDeviceInfo | null> {
    try {
      return await this.rpc.call<MindooDBAppDeviceInfo>("session.getDevice", {});
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      if (code === "method-not-found" || code === "unsupported") {
        return null;
      }
      throw error;
    }
  }

  /**
   * Asks the host to install another app. Only a URL crosses the bridge: the host
   * reads that origin's `haven-app.json` itself and asks the user.
   */
  async proposeApp(input: MindooDBAppProposeAppInput): Promise<MindooDBAppProposeAppResult> {
    return await this.rpc.call<MindooDBAppProposeAppResult>("apps.propose", input);
  }

  async requestDatabases(input?: MindooDBAppRequestDatabasesInput): Promise<MindooDBAppRequestDatabasesResult> {
    try {
      return await this.rpc.call<MindooDBAppRequestDatabasesResult>("databases.requestDeclared", {
        ...(input?.databaseIds?.length ? { databaseIds: input.databaseIds.map(String) } : {}),
      });
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      if (code === "method-not-found" || code === "unsupported") {
        return { status: "unavailable", granted: [], message: "This Haven cannot grant further databases from the app yet." };
      }
      throw error;
    }
  }

  async openSettings(input: MindooDBAppOpenSettingsInput): Promise<MindooDBAppOpenSettingsResult> {
    try {
      return await this.rpc.call<MindooDBAppOpenSettingsResult>("settings.open", {
        target: input.target,
        ...(input.keyId ? { keyId: String(input.keyId) } : {}),
      });
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      if (code === "method-not-found" || code === "unsupported") {
        return { status: "unavailable", message: "This Haven cannot open its settings from an app yet." };
      }
      throw error;
    }
  }

  /** Lists the databases that the host has made available for this app session. */
  async listDatabases(): Promise<MindooDBAppDatabaseInfo[]> {
    return await this.rpc.call("session.listDatabases", {});
  }

  /** Opens one database binding and returns a client facade for it. */
  async openDatabase(databaseId: string, options?: MindooDBAppOpenDatabaseOptions): Promise<MindooDBAppDatabase> {
    const cutoff = options?.timeTravelDate instanceof Date ? options.timeTravelDate.getTime() : options?.timeTravelDate;
    if (cutoff === undefined || cutoff === null) {
      await this.rpc.call("session.openDatabase", { databaseId });
      return new MindooDBAppDatabaseImpl(this.rpc, databaseId);
    }
    if (!Number.isFinite(cutoff)) throw new Error("openDatabase: timeTravelDate must be a valid date");
    // The host answers with the id of a snapshot binding; every later call addresses
    // that id. A host that ignores the option would answer without it: refuse, so a
    // snapshot never silently shows live data.
    const opened = await this.rpc.call<{ databaseId?: string; timeTravelDate?: number } | undefined>("session.openDatabase", {
      databaseId,
      timeTravelDate: cutoff,
    });
    if (!opened?.databaseId || opened.timeTravelDate !== cutoff) {
      throw new Error("This Haven version cannot open a database at a past date (openDatabase with timeTravelDate).");
    }
    return new MindooDBAppDatabaseImpl(this.rpc, opened.databaseId);
  }

  async listDocumentsSinceViewCursor(
    cursor: string | null,
  ): Promise<MindooDBAppViewCursorDocumentListResult> {
    return await this.rpc.call("session.listDocumentsSinceViewCursor", {
      cursor,
    });
  }

  /** One query over several databases (`documents.queryAcross` RPC). */
  async queryAcross(
    sources: MindooDBAppQueryAcrossSource[],
    query?: Omit<MindooDBAppDocumentQuery, "include">,
  ): Promise<MindooDBAppQueryResult> {
    return await this.rpc.call<MindooDBAppQueryResult>("documents.queryAcross", {
      sources: sources.map(({ filter, ...source }) => ({
        ...source,
        ...(filter !== undefined ? { filter: normalizeQueryFilter(filter) } : {}),
      })),
      query: normalizeDocumentQuery(query),
    });
  }

  /**
   * Create a navigator from an ad-hoc view definition and one or more database bindings.
   *
   * The host builds a `VirtualView` from `input.definition`, optionally applying
   * open options (root scoping, category filtering), and returns a `navigatorId`
   * that all subsequent navigator RPCs reference.
   */
  async createViewNavigator(
    input: MindooDBAppCreateViewNavigatorInput,
  ): Promise<MindooDBAppViewNavigator> {
    return await openNavigator(this.rpc, "session.createViewNavigator", { ...input }, input.options);
  }

  /**
   * Open a navigator for a preconfigured view that the host already knows about.
   *
   * `viewId` must match one of the views declared in the launch context. The
   * host resolves the full view definition and database bindings automatically.
   */
  async openViewNavigator(
    viewId: string,
    options?: MindooDBAppViewNavigatorOpenOptions,
  ): Promise<MindooDBAppViewNavigator> {
    return await openNavigator(this.rpc, "session.openViewNavigator", { viewId, options: {} }, options);
  }

  /** Subscribe to host-pushed theme changes (dark/light mode, color tokens). */
  onThemeChange(listener: (theme: MindooDBAppLaunchContext["theme"]) => void) {
    return this.rpc.addMessageListener((message) => {
      if (isThemeChangedMessage(message)) {
        listener(message.theme);
      }
    });
  }

  /** Subscribe to host-pushed viewport dimension changes (resize, orientation). */
  onViewportChange(
    listener: (
      viewport: NonNullable<MindooDBAppLaunchContext["viewport"]>,
    ) => void,
  ) {
    return this.rpc.addMessageListener((message) => {
      if (isViewportChangedMessage(message)) {
        listener(message.viewport);
      }
    });
  }

  /** Subscribe to host-pushed embedded UI preference changes. */
  onUiPreferencesChange(
    listener: (
      uiPreferences: MindooDBAppLaunchContext["uiPreferences"],
    ) => void,
  ) {
    return this.rpc.addMessageListener((message) => {
      if (isUiPreferencesChangedMessage(message)) {
        listener(message.uiPreferences);
      }
    });
  }

  /** Receive content the user hands to this app (share sheet, drop, …). */
  onIncomingContent(handler: MindooDBAppIncomingContentHandler) {
    return this.incoming.onIncomingContent(handler);
  }

  /** Subscribe to host-pushed UI language changes. */
  onLocaleChange(listener: (locale: MindooDBAppLaunchContext["locale"]) => void) {
    return this.rpc.addMessageListener((message) => {
      if (isLocaleChangedMessage(message)) {
        listener(message.locale);
      }
    });
  }

  /** Ask Haven to treat this launch as the focused surface. */
  async requestHostFocus(): Promise<void> {
    await this.rpc.call("session.requestHostFocus", {});
  }

  /** Whether this launch is the surface the user is looking at. */
  async hasHostFocus(): Promise<boolean> {
    const result = await this.rpc.call<{ focused?: boolean }>("session.hasHostFocus", {});
    return result?.focused === true;
  }

  /** Let the frame run under the device's unsafe areas; false on hosts without it. */
  async setEdgeToEdge(enabled: boolean): Promise<boolean> {
    try {
      const result = await this.rpc.call<{ enabled?: boolean; viewport?: MindooDBAppViewport | null }>(
        "session.setEdgeToEdge",
        { enabled },
      );
      if (result?.viewport) {
        applySafeAreaVariables(result.viewport.safeAreaInsets);
      }
      return result?.enabled === true;
    } catch (error) {
      if (isMethodNotFoundError(error)) {
        return false;
      }
      throw error;
    }
  }

  /** Ask Haven to show this launch in its floating window while the user is elsewhere. */
  async setFloating(input: MindooDBAppFloatingInput): Promise<boolean> {
    const aspectRatio =
      typeof input.aspectRatio === "number" && Number.isFinite(input.aspectRatio) && input.aspectRatio > 0
        ? input.aspectRatio
        : undefined;
    try {
      const result = await this.rpc.call<{ supported?: boolean }>("session.setFloating", {
        enabled: input.enabled === true,
        ...(aspectRatio !== undefined ? { aspectRatio } : {}),
      });
      return result?.supported === true;
    } catch (error) {
      if (isMethodNotFoundError(error)) {
        return false;
      }
      throw error;
    }
  }

  /** Fires when Haven starts or stops showing this launch in its floating window. */
  onFloatingChange(listener: (floating: boolean) => void) {
    return this.rpc.addMessageListener((message) => {
      if (message.kind === "floating-changed") {
        listener(message.floating === true);
      }
    });
  }

  private watchingReverted = false;

  /** Fires after the user discarded changes to documents this app may hold. */
  onDocumentsReverted(listener: (event: MindooDBAppDocumentsRevertedEvent) => void) {
    const unsubscribe = this.rpc.addMessageListener((message) => {
      if (message.kind === "documents-reverted") {
        listener({ databaseId: message.databaseId, documents: message.documents });
      }
    });
    if (!this.watchingReverted) {
      this.watchingReverted = true;
      // Tells Haven that this app needs no reload after a discard.
      this.rpc.call("session.watchDocumentsReverted", {}).catch((error: unknown) => {
        this.watchingReverted = false;
        if (!isMethodNotFoundError(error)) {
          console.warn("[mindoodb-app-sdk] could not watch for reverted documents", error);
        }
      });
    }
    return unsubscribe;
  }

  /** Fires when the host-focus answer for this launch changes. */
  onHostFocusChange(listener: (focused: boolean) => void) {
    return this.rpc.addMessageListener((message) => {
      if (message.kind === "host-focus-changed") {
        listener(message.focused);
      }
    });
  }

  /** Ask Haven to show or update a notice for this launch. */
  async notify(input: MindooDBAppNotifyInput): Promise<MindooDBAppNotifyResult> {
    return await this.rpc.call<MindooDBAppNotifyResult>("notifications.show", input);
  }

  /** Register work to run before the host tears this launch down. */
  onBeforeClose(listener: () => void | Promise<void>) {
    this.beforeCloseListeners.add(listener);
    return () => {
      this.beforeCloseListeners.delete(listener);
    };
  }

  /** Disconnects from the host and always disposes the underlying port client. */
  async disconnect(): Promise<void> {
    this.stopHostShortcuts();
    this.stopDownloads();
    this.stopHostFocus();
    this.stopSafeArea();
    this.drag.dispose();
    this.agent.dispose();
    this.incoming.dispose();
    this.reminders.dispose();
    this.ink.dispose();
    this.actions.dispose();
    this.backgroundTasks.dispose();
    this.links.dispose();
    this.live.dispose();
    this.transfer.dispose();
    this.embedsClient.dispose();
    try {
      await this.rpc.call("session.disconnect", {});
    } finally {
      this.rpc.dispose();
      this.onDisconnect?.();
    }
  }
}

/**
 * One session per launch id, shared across every `createMindooDBAppBridge()` caller.
 *
 * Each handshake allocates a `MessagePort` and makes the host register a session record,
 * so a second `connect()` for the same launch would leave a duplicate session behind on
 * the host. That matters as soon as anything connects before the app's own entry point
 * does — the storage shim runs during boot and the app calls `connect()` again later.
 * Both must end up on the same port.
 */
const sessionsByLaunchId = new Map<string, Promise<MindooDBAppSession>>();

/**
 * Drops memoised sessions so the next `connect()` performs a fresh handshake.
 *
 * A real app never needs this: its document dies together with the host. Test harnesses
 * do, because they stand up several hosts under the same launch id inside one JavaScript
 * realm, and a cached session would still point at the previous host's port.
 *
 * @param launchId Release only this launch. Omit to release all of them.
 */
export function releaseMindooDBAppBridgeSessions(launchId?: string): void {
  if (launchId === undefined) {
    sessionsByLaunchId.clear();
    return;
  }
  sessionsByLaunchId.delete(launchId);
}

/**
 * Creates the browser-side bridge entry point used by MindooDB apps.
 *
 * The returned object performs the initial postMessage handshake with the
 * Haven host and exposes a session with document, view, and attachment
 * APIs over a dedicated `MessagePort`.
 *
 * `connect()` is memoised per launch id: repeated calls resolve to the same session, and
 * concurrent calls share a single in-flight handshake. The entry is released when the
 * session disconnects or the handshake fails, so a later `connect()` can retry.
 */
export function createMindooDBAppBridge(): MindooDBAppBridge {
  return {
    async connect(
      options?: MindooDBAppBridgeConnectOptions,
    ): Promise<MindooDBAppSession> {
      const launchId = resolveLaunchId(options);
      const existing = sessionsByLaunchId.get(launchId);
      if (existing) {
        return await existing;
      }

      const pending = (async () => {
        const port = await waitForConnectedPort(options, launchId);
        applyHostedDocumentOverscrollContain();
        const rpc = new PortRpcClient(port);
        return new MindooDBAppSessionImpl(
          rpc,
          () => {
            if (sessionsByLaunchId.get(launchId) === pending) {
              sessionsByLaunchId.delete(launchId);
            }
          },
          options?.hostShortcuts !== false,
          options?.downloadsToShare !== false,
        );
      })();

      sessionsByLaunchId.set(launchId, pending);

      try {
        return await pending;
      } catch (error) {
        if (sessionsByLaunchId.get(launchId) === pending) {
          sessionsByLaunchId.delete(launchId);
        }
        throw error;
      }
    },
  };
}
