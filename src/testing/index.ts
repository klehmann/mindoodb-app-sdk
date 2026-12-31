import { localFilesError } from "../localFiles";
import { createMockLocalFiles } from "./mockLocalFiles";
import * as Automerge from "@automerge/automerge";
import {
  evaluateExpression,
  formatMindooDBFormulaExpression,
  parseMindooDBFormulaBooleanExpression,
} from "mindoodb-view-language";
import { releaseMindooDBAppBridgeSessions } from "../client/createMindooDBAppBridge.js";
import {
  createEvaluatingViewNavigator,
  type EvaluatingViewDocument,
} from "./evaluatingViewNavigator.js";
import {
  createMockEmbedHost,
  type MockEmbeddingFinish,
  type MockEmbedHostOptions,
  type MockEmbedRequest,
  type MockEmbedState,
} from "./mockEmbeds.js";
import type {
  MindooDBAppEmbedExportPayload,
  MindooDBAppEmbedExportRequest,
  MindooDBAppEmbedMessage,
  MindooDBAppEmbedMessagePayload,
  MindooDBAppEmbedVariable,
} from "../embedExchange.js";
import { mindooDBAppEmbedMessagePayload, mindooDBAppExportFile } from "../embedExchange.js";
import type {
  MindooDBAppEmbedValidation,
  MindooDBAppInspectAnchor,
  MindooDBAppInspectionBase,
  MindooDBAppInspectRequest,
  MindooDBAppIssue,
} from "../inspection.js";
import type {
  MindooDBAppComponentInfo,
  MindooDBAppComponentQuery,
  MindooDBAppEmbedAccessInput,
  MindooDBAppEmbedOpenInput,
  MindooDBAppEmbedRect,
  MindooDBAppEmbedCloseReason,
  MindooDBAppIncomingContent,
  MindooDBAppIncomingContentHandler,
  MindooDBAppPdfSignInput,
  MindooDBAppPdfSignResult,
  MindooDBAppFilesShareResult,
  MindooDBAppFilesPrintResult,
  MindooDBAppAccountRequestInput,
  MindooDBAppAccountScope,
  MindooDBAppAccountSummary,
  MindooDBAppJmapRequest,
  MindooDBAppJmapResponse,
  MindooDBAppJmapSession,
  MindooDBAppDeviceInfo,
  MindooDBAppMediaGateway,
  MindooDBAppEventGateway,
  MindooDBAppHavenView,
  MindooDBAppLocalFileInfo,
  MindooDBAppLocalFileReader,
  MindooDBAppLocalFilesState,
  MindooDBAppLocalFileWriter,
  MindooDBAppReminder,
  MindooDBAppReminderOpened,
  MindooDBAppReminderOpenedHandler,
  MindooDBAppActionInvoked,
  MindooDBAppActionInvokedHandler,
  MindooDBAppBackgroundTaskHandler,
  MindooDBAppIncomingItem,
  MindooDBAppIncomingResult,
  MindooDBAppIncomingSender,
  MindooDBAppSendHints,
  MindooDBAppIncomingSource,
  MindooDBAppAttachmentApi,
  MindooDBAppAttachmentInfo,
  MindooDBAppBridge,
  MindooDBAppBridgeBeforeCloseMessage,
  MindooDBAppBridgeConnectMessage,
  MindooDBAppBridgeConnectedMessage,
  MindooDBAppBridgeErrorPayload,
  MindooDBAppBridgePortMessage,
  MindooDBAppBridgeRpcRequest,
  MindooDBAppAccessDecision,
  MindooDBAppBridgeLocaleChangedMessage,
  MindooDBAppBridgeQueryResultMessage,
  MindooDBAppBridgeThemeChangedMessage,
  MindooDBAppBridgeUiPreferencesChangedMessage,
  MindooDBAppBridgeViewChangedMessage,
  MindooDBAppBridgeViewUpdateProgressMessage,
  MindooDBAppBridgeViewportChangedMessage,
  MindooDBAppCapability,
  MindooDBAppCreateViewNavigatorInput,
  MindooDBAppCreateKeyInfo,
  MindooDBAppDatabase,
  MindooDBAppDatabaseInfo,
  MindooDBAppOpenDatabaseOptions,
  MindooDBAppDirectoryApi,
  MindooDBAppCalendarApi,
  MindooDBAppActivityApi,
  MindooDBAppActivityEvent,
  MindooDBAppMailApi,
  MindooDBAppSecureLink,
  MindooDBAppGuestFolder,
  MindooDBAppGuestFolderApi,
  MindooDBAppGuestFolderContent,
  MindooDBAppSecureLinkCreated,
  MindooDBAppMailDelegation,
  MindooDBAppDirectoryPerson,
  MindooDBAppMailAddresses,
  MindooDBAppMailGateway,
  MindooDBAppMailGatewayConfig,
  MindooDBAppRichTextMaterializeValue,
  MindooDBAppRichTextSpan,
  MindooDBAppListUsersOptions,
  MindooDBAppFulltextSetup,
  MindooDBAppExtractionSetup,
  MindooDBAppSummarySetup,
  MindooDBAppCreateFolderInput,
  MindooDBAppIdentityApi,
  MindooDBAppRevisionVerification,
  MindooDBAppVersionChange,
  MindooDBAppVersionChanges,
  MindooDBAppVersionRelation,
  MindooDBAppSignStatementInput,
  MindooDBAppTimestampApi,
  MindooDBAppTimestampInput,
  MindooDBAppDepositKey,
  MindooDBAppDocument,
  MindooDBAppDocumentApi,
  MindooDBAppAggregateRequest,
  MindooDBAppAggregateResult,
  MindooDBAppQueryAcrossSource,
  MindooDBAppDocumentHeadCursorResult,
  MindooDBAppDocumentHistoryEntry,
  MindooDBAppDocumentListQuery,
  MindooDBAppDocumentListResult,
  MindooDBAppInaccessibleDocumentListQuery,
  MindooDBAppInaccessibleDocumentListResult,
  MindooDBAppDocumentQuery,
  MindooDBAppDocumentScanPreset,
  MindooDBAppHistoricalDocument,
  MindooDBAppHostTheme,
  MindooDBAppLaunchContext,
  MindooDBAppLiveQuerySubscription,
  MindooDBAppDragApi,
  MindooDBAppDragProfile,
  MindooDBAppDragStartInput,
  MindooDBAppDragStartResult,
  MindooDBAppMenuApi,
  MindooDBAppMenuCommandItem,
  MindooDBAppMenuItem,
  MindooDBAppNotifyInput,
  MindooDBAppBridgeHostFocusChangedMessage,
  MindooDBAppBridgeDocumentsRevertedMessage,
  MindooDBAppBridgeFloatingChangedMessage,
  MindooDBAppDocumentsRevertedEvent,
  MindooDBAppFloatingInput,
  MindooDBAppProposeAppInput,
  MindooDBAppProposeAppResult,
  MindooDBAppRequestDatabasesInput,
  MindooDBAppRequestDatabasesResult,
  MindooDBAppOpenSettingsInput,
  MindooDBAppOpenSettingsResult,
  MindooDBAppKeysApi,
  MindooDBAppKeyStatusResult,
  MindooDBAppKeyCreateResult,
  MindooDBAppBooleanExpression,
  MindooDBAppExpression,
  MindooDBAppQueryInclude,
  MindooDBAppQueryIncludeSlots,
  MindooDBAppQueryRelated,
  MindooDBAppQueryRelatedFigures,
  MindooDBAppQueryResult,
  MindooDBAppQueryRow,
  MindooDBAppQuerySortKey,
  MindooDBAppReadableAttachmentStream,
  MindooDBAppSealedChannelOpenInput,
  MindooDBAppSealedChannelRequestInput,
  MindooDBAppScopedDocId,
  MindooDBAppScopedDocumentSummary,
  MindooDBAppSession,
  MindooDBAppShowMenuInput,
  MindooDBAppShowMenuResult,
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
  MindooDBAppViewCursorDocumentListResult,
  MindooDBAppViewport,
  MindooDBAppUiPreferences,
  MindooDBAppJsonPatch,
  MindooDBAppUpdateDocumentInput,
  MindooDBAppWritableAttachmentStream,
  MindooDBAppTextCursorPosition,
  MindooDBAppAttachmentRef,
  MindooDBAppAttachmentAvailabilitySubscription,
  MindooDBAppBridgeAttachmentAvailabilityMessage,
  MindooDBAppFamilyChange,
  MindooDBAppFamilyDatabase,
} from "../types";
import { MINDOODB_APP_VALUE_TAG } from "../values";
import { evaluateGeoClause } from "../geo";
import { decodeMindooDBVector } from "../vectors";
import { mindoodbAppFamilyBindingId, MINDOODB_APP_FAMILY_MEMBER_ID_PATTERN } from "../appDefinition";
import { createMemoryAttachments as createFamilyMemberAttachments, isMemoryAttachments } from "./memoryAttachments";
import { toPrintPayload, toShareFilePayloads, type MindooDBAppShareFilePayload } from "../client/files";
import { assertValidMindooDBCreateIds } from "../documentIds";
import { guardDatabase, MockForbiddenError } from "./capabilityGuard";
import { configuredViewDefinition } from "./configuredViews";
import { createMockAgentHost, type MockAgentHostController, type MockAgentHostOptions } from "./mockAgentTools";
import { createMockClipboard, createMockIncomingBridge, createMockSendApps, createMockShelf, type MockClipboardController, type MockShelfController, type MockIncomingBridgeController, type MockSendAppsController } from "./mockSendApps";
import { createMockLinks, type MockLinksController } from "./mockLinks";
import { createMockInk, type MockInkController, type MockInkOptions } from "./mockInk";
import { createMockLive, type MockLiveController } from "./mockLive";
import { createMockGuests, type MockGuestsController } from "./mockGuests";
import { createMockTransfer, type MockTransferController } from "./mockTransfer";
import { createMockDragHost, type MockDragHostController } from "./mockDragHost";
import { pageUsers } from "../directoryPaging";
import { mailAddressesFromConfigs, mailGatewaysFromConfigs, searchDirectoryPeople } from "../directorySearch";
import {
  answerColleagueEventsFromMock,
  answerFreeBusyFromMock,
  answerSharedCalendarsFromMock,
  type MockFreeBusyPerson,
} from "../freeBusy";
import { createMockAttachmentPins } from "./mockAttachmentPins";
import { MockFilingRegistry } from "./mockFiling";

const PROTOCOL = "mindoodb-app-bridge";

/** Stand-in identity key for the mock host. Signs nothing; verifies nothing. */
const MOCK_SIGNING_PUBLIC_KEY_PEM =
  "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAmockmockmockmockmockmockmockmockmockmockmoc=\n-----END PUBLIC KEY-----\n";

type MaybePromise<T> = T | Promise<T>;
type MockViewApi = {
  create(
    input: MindooDBAppCreateViewNavigatorInput,
  ): MaybePromise<MindooDBAppViewNavigator>;
  open(
    viewId: string,
    options?: MindooDBAppViewNavigatorOpenOptions,
  ): MaybePromise<MindooDBAppViewNavigator>;
};

function createBridgeErrorPayload(
  error: unknown,
  fallbackCode = "bridge-error",
): MindooDBAppBridgeErrorPayload {
  if (error && typeof error === "object" && "message" in error) {
    const namedError = error as { name?: unknown; message?: unknown };
    const code =
      typeof namedError.name === "string" && namedError.name
        ? namedError.name
        : fallbackCode;
    const message =
      typeof namedError.message === "string"
        ? namedError.message
        : String(error);
    return { code, message };
  }
  return { code: fallbackCode, message: String(error) };
}

function cloneBytes(chunk: Uint8Array) {
  return new Uint8Array(
    chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength),
  );
}

function applyDocumentUpdatePatch(
  current: Record<string, unknown>,
  patch: MindooDBAppUpdateDocumentInput,
) {
  const next = {
    ...structuredClone(current),
    ...(patch.set ? (readMockTypedValues(patch.set) as Record<string, unknown>) : {}),
  };
  for (const key of patch.unset ?? []) {
    Reflect.deleteProperty(next, key);
  }
  applyMockJsonPatch(next, patch.json);
  for (const textPatch of patch.text ?? []) {
    applyMockTextPatch(next, textPatch.path, textPatch.edits);
  }
  for (const richTextPatch of patch.richText ?? []) {
    const spans = richTextPatch.spansSequence?.at(-1) ?? richTextPatch.spans ?? [];
    setValueAtPath(next, richTextPatch.path, structuredClone(spans));
  }
  for (const richTextStepPatch of patch.richTextSteps ?? []) {
    applyMockRichTextSteps(next, richTextStepPatch.path, richTextStepPatch.steps);
  }
  return next;
}

function applyMockJsonPatch(
  target: Record<string, unknown>,
  patch: MindooDBAppUpdateDocumentInput["json"],
) {
  if (!patch) {
    return;
  }
  for (const operation of patch.set ?? []) {
    setValueAtPath(target, operation.path, readMockTypedValues(operation.value));
  }
  for (const operation of patch.unset ?? []) {
    unsetValueAtPath(target, operation.path);
  }
  for (const operation of patch.listDelete ?? []) {
    const list = readListAtPath(target, operation.path);
    list.splice(operation.index, operation.deleteCount);
  }
  for (const operation of patch.listInsert ?? []) {
    // Like Haven, an insert into a missing field creates the list.
    const parent = ensureParentAtPath(target, operation.path);
    const leaf = operation.path[operation.path.length - 1];
    if (parent[leaf] == null) {
      parent[leaf] = [];
    }
    const list = readListAtPath(target, operation.path);
    list.splice(operation.index, 0, ...(readMockTypedValues(operation.values) as unknown[]));
  }
  for (const operation of patch.textSplice ?? []) {
    applyMockTextPatch(target, operation.path, [{
      index: operation.index,
      deleteCount: operation.deleteCount,
      ...(operation.insert !== undefined ? { insert: operation.insert } : {}),
    }]);
  }
  for (const operation of patch.textMark ?? []) {
    applyMockTextMarks(target, operation.path, operation.index, operation.length, operation.marks, false);
  }
  for (const operation of patch.textUnmark ?? []) {
    applyMockTextMarks(target, operation.path, operation.index, operation.length, Object.fromEntries(operation.names.map((name) => [name, null])), true);
  }
  // The mock stores counters as plain numbers, which is also how Haven
  // returns them in `document.data`.
  for (const operation of patch.counterIncrement ?? []) {
    assertMockCounterAmount(operation.delta, "JSON counterIncrement delta");
    const parent = ensureParentAtPath(target, operation.path);
    const leaf = operation.path[operation.path.length - 1];
    const current = parent[leaf];
    if (current == null) {
      parent[leaf] = operation.delta;
    } else if (typeof current === "number") {
      parent[leaf] = current + operation.delta;
    } else {
      throw new Error(
        `Cannot increment non-counter value at ${operation.path.map(String).join(".")}`,
      );
    }
  }
}

const MOCK_CURSOR_PREFIX = "mock-cursor:";

function readMockCursorText(data: Record<string, unknown>, path: Array<string | number>): string {
  let value: unknown = data;
  for (const segment of path) {
    value = (value as Record<string | number, unknown> | null | undefined)?.[segment];
  }
  if (typeof value !== "string") {
    throw new Error(
      `Text cursors require an Automerge text field at '${path.map(String).join(".")}'`,
    );
  }
  return value;
}

/**
 * The mock keeps plain JSON only, so typed values are stored the way Haven
 * returns them: atomic strings as strings, counters as numbers and timestamps
 * as ISO 8601 strings. Also deep-copies `value` like `structuredClone`.
 */
function readMockTypedValues(value: unknown): unknown {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (value instanceof Uint8Array) {
    return value.slice();
  }
  if (Array.isArray(value)) {
    return value.map((entry) => readMockTypedValues(entry));
  }
  const record = value as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(record, MINDOODB_APP_VALUE_TAG)) {
    switch (record[MINDOODB_APP_VALUE_TAG]) {
      case "atomic":
        if (typeof record.value !== "string") {
          throw new Error('Typed value "atomic" needs a string value');
        }
        return record.value;
      case "text":
        if (typeof record.value !== "string") {
          throw new Error('Typed value "text" needs a string value');
        }
        return record.value;
      case "counter":
        assertMockCounterAmount(record.value, 'Typed value "counter"');
        return record.value;
      case "timestamp":
        return toMockTimestamp(record.value);
      default:
        throw new Error(
          `Unknown typed value ${JSON.stringify(record[MINDOODB_APP_VALUE_TAG])}; the "${MINDOODB_APP_VALUE_TAG}" key is reserved`,
        );
    }
  }
  return Object.fromEntries(
    Object.entries(record).map(([key, entry]) => [key, readMockTypedValues(entry)]),
  );
}

function toMockTimestamp(value: unknown): string {
  const date =
    typeof value === "number" || (typeof value === "string" && value.trim() !== "")
      ? new Date(value)
      : null;
  if (!date || Number.isNaN(date.getTime())) {
    throw new Error(
      'Typed value "timestamp" must be epoch milliseconds or an ISO 8601 date-time string',
    );
  }
  return date.toISOString();
}

function assertMockCounterAmount(amount: unknown, label: string) {
  if (typeof amount !== "number" || !Number.isSafeInteger(amount)) {
    throw new Error(`${label} must be a safe integer`);
  }
}

function setValueAtPath(
  target: Record<string, unknown>,
  path: Array<string | number>,
  value: unknown,
) {
  if (path.length === 0) {
    throw new Error("JSON set path must contain at least one segment");
  }
  const parent = ensureParentAtPath(target, path);
  parent[path[path.length - 1]] = value;
}

function unsetValueAtPath(
  target: Record<string, unknown>,
  path: Array<string | number>,
) {
  if (path.length === 0) {
    throw new Error("JSON unset path must contain at least one segment");
  }
  const parent = readParentAtPath(target, path);
  Reflect.deleteProperty(parent, path[path.length - 1]);
}

function readListAtPath(
  target: Record<string, unknown>,
  path: Array<string | number>,
) {
  let value: any = target;
  for (const segment of path) {
    value = value?.[segment];
  }
  if (!Array.isArray(value)) {
    throw new Error(
      `Cannot apply list operation to non-array value at ${path.map(String).join(".")}`,
    );
  }
  return value;
}

function ensureParentAtPath(
  target: Record<string, unknown>,
  path: Array<string | number>,
) {
  let parent: any = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    const segment = path[index];
    const nextSegment = path[index + 1];
    if (parent[segment] == null) {
      parent[segment] = typeof nextSegment === "number" ? [] : {};
    }
    parent = parent[segment];
  }
  return parent;
}

function readParentAtPath(
  target: Record<string, unknown>,
  path: Array<string | number>,
) {
  let parent: any = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    parent = parent?.[path[index]];
  }
  if (parent == null || typeof parent !== "object") {
    throw new Error(
      `Cannot resolve JSON parent at ${path.map(String).join(".")}`,
    );
  }
  return parent;
}

function applyMockTextPatch(
  target: Record<string, unknown>,
  path: Array<string | number>,
  edits: NonNullable<MindooDBAppUpdateDocumentInput["text"]>[number]["edits"],
) {
  if (path.length === 0) {
    throw new Error("Text patch path must contain at least one segment");
  }
  let parent: any = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    const segment = path[index];
    const nextSegment = path[index + 1];
    if (parent[segment] == null) {
      parent[segment] = typeof nextSegment === "number" ? [] : {};
    }
    parent = parent[segment];
  }
  const leaf = path[path.length - 1];
  let value = parent[leaf];
  if (value == null) {
    value = "";
  }
  if (typeof value !== "string") {
    throw new Error(
      `Cannot apply text patch to non-string value at ${path.map(String).join(".")}`,
    );
  }
  for (const edit of edits) {
    value =
      value.slice(0, edit.index) +
      (edit.insert ?? "") +
      value.slice(edit.index + edit.deleteCount);
  }
  parent[leaf] = value;
}

function applyMockTextMarks(
  target: Record<string, unknown>,
  path: Array<string | number>,
  index: number,
  length: number,
  marks: Record<string, unknown>,
  remove: boolean,
) {
  const parent = ensureParentAtPath(target, path);
  const leaf = path[path.length - 1];
  const marksKey = `${String(leaf)}__marks`;
  const existing = Array.isArray(parent[marksKey])
    ? parent[marksKey] as unknown[]
    : [];
  parent[marksKey] = [
    ...existing,
    {
      index,
      length,
      marks: structuredClone(marks),
      remove,
    },
  ];
}

function readRichTextSpansAtPath(
  target: Record<string, unknown>,
  path: Array<string | number>,
) {
  let value: unknown = target;
  for (const segment of path) {
    if (value == null || typeof value !== "object") {
      return [];
    }
    value = (value as Record<string | number, unknown>)[segment];
  }
  if (typeof value === "string") {
    return value.length > 0
      ? [{ type: "text" as const, value }]
      : [];
  }
  return Array.isArray(value) ? value : [];
}

function applyMockRichTextSteps(
  target: Record<string, unknown>,
  path: Array<string | number>,
  steps: NonNullable<MindooDBAppUpdateDocumentInput["richTextSteps"]>[number]["steps"],
) {
  if (path.length === 0) {
    throw new Error("Rich-text steps path must contain at least one segment");
  }
  const parent = ensureParentAtPath(target, path);
  const leaf = path[path.length - 1];
  let text = materializeMockRichTextValue(parent[leaf]);
  for (const step of steps) {
    text =
      text.slice(0, step.index) +
      (step.insert ?? "") +
      text.slice(step.index + step.deleteCount);
  }
  parent[leaf] = text;
}

function materializeMockRichTextValue(value: unknown) {
  if (typeof value === "string") {
    return value;
  }
  if (!Array.isArray(value)) {
    return "";
  }
  return value
    .map((span) => {
      if (!span || typeof span !== "object") {
        return "";
      }
      const record = span as { type?: unknown; value?: unknown };
      return record.type === "text" && typeof record.value === "string"
        ? record.value
        : "";
    })
    .join("");
}

function mergeLaunchContext(
  current: MindooDBAppLaunchContext,
  patch?: Partial<MindooDBAppLaunchContext>,
): MindooDBAppLaunchContext {
  if (!patch) {
    return {
      ...current,
      theme: { ...current.theme },
      viewport: current.viewport ? { ...current.viewport } : null,
      uiPreferences: { ...current.uiPreferences },
      user: { ...current.user },
      appPermissions: [...(current.appPermissions ?? [])],
      browserFeatures: current.browserFeatures ? { ...current.browserFeatures } : undefined,
      launchParameters: { ...current.launchParameters },
      databases: current.databases.map((database) => ({
        ...database,
        capabilities: [...database.capabilities],
      })),
      views: current.views.map((view) => ({
        ...view,
        sources: view.sources.map((source) => ({ ...source })),
        columns: view.columns.map((column) => ({
          ...column,
          expression:
            column.expression.mode === "field"
              ? { ...column.expression }
              : {
                  mode: "formula",
                  expression: structuredClone(column.expression.expression),
                },
        })),
        filter:
          view.filter.mode === "rules"
            ? {
                mode: "rules",
                match: view.filter.match,
                rules: view.filter.rules.map((rule) => ({ ...rule })),
              }
            : {
                mode: "formula",
                expression: structuredClone(view.filter.expression),
              },
      })),
    };
  }
  return {
    ...current,
    ...patch,
    theme: patch.theme
      ? { ...current.theme, ...patch.theme }
      : { ...current.theme },
    viewport:
      patch.viewport === undefined
        ? current.viewport
          ? { ...current.viewport }
          : null
        : patch.viewport
          ? { ...patch.viewport }
          : null,
    uiPreferences: patch.uiPreferences
      ? { ...current.uiPreferences, ...patch.uiPreferences }
      : { ...current.uiPreferences },
    user: patch.user ? { ...current.user, ...patch.user } : { ...current.user },
    appPermissions: [...(patch.appPermissions ?? current.appPermissions ?? [])],
    browserFeatures: patch.browserFeatures
      ? { ...current.browserFeatures, ...patch.browserFeatures }
      : current.browserFeatures
        ? { ...current.browserFeatures }
        : undefined,
    launchParameters: patch.launchParameters
      ? { ...current.launchParameters, ...patch.launchParameters }
      : { ...current.launchParameters },
    databases: patch.databases
      ? patch.databases.map((database) => ({
          ...database,
          capabilities: [...database.capabilities],
        }))
      : current.databases.map((database) => ({
          ...database,
          capabilities: [...database.capabilities],
        })),
    views: patch.views
      ? patch.views.map((view) => ({
          ...view,
          sources: view.sources.map((source) => ({ ...source })),
          columns: view.columns.map((column) => ({
            ...column,
            expression:
              column.expression.mode === "field"
                ? { ...column.expression }
                : {
                    mode: "formula",
                    expression: structuredClone(column.expression.expression),
                  },
          })),
          filter:
            view.filter.mode === "rules"
              ? {
                  mode: "rules",
                  match: view.filter.match,
                  rules: view.filter.rules.map((rule) => ({ ...rule })),
                }
              : {
                  mode: "formula",
                  expression: structuredClone(view.filter.expression),
                },
        }))
      : current.views.map((view) => ({
          ...view,
          sources: view.sources.map((source) => ({ ...source })),
          columns: view.columns.map((column) => ({
            ...column,
            expression:
              column.expression.mode === "field"
                ? { ...column.expression }
                : {
                    mode: "formula",
                    expression: structuredClone(column.expression.expression),
                  },
          })),
          filter:
            view.filter.mode === "rules"
              ? {
                  mode: "rules",
                  match: view.filter.match,
                  rules: view.filter.rules.map((rule) => ({ ...rule })),
                }
              : {
                  mode: "formula",
                  expression: structuredClone(view.filter.expression),
                },
        })),
  };
}

function createDefaultLaunchContext(
  patch?: Partial<MindooDBAppLaunchContext>,
): MindooDBAppLaunchContext {
  const base: MindooDBAppLaunchContext = {
    appId: "sample-app",
    appInstanceId: "sample-app-instance",
    appVersion: "1.0.0",
    launchId: "test-launch",
    runtime: "iframe",
    hosting: "external",
    theme: {
      mode: "dark",
      preset: "mindoo",
    },
    viewport: {
      width: 1024,
      height: 768,
    },
    uiPreferences: {
      iosMultitaskingOptimized: false,
      reduceMotion: false,
    },
    locale: "en",
    user: {
      id: "user-1",
      username: "Test User",
    },
    licensedProducts: [],
    hostProfile: { id: "" },
    appPermissions: [],
    browserFeatures: {
      popups: false,
      camera: false,
      microphone: false,
      geolocation: false,
      clipboardWrite: false,
      motion: false,
      localFonts: false,
      screenCapture: false,
      webRtc: false,
      workers: false,
    },
    launchParameters: {},
    databases: [],
    views: [],
  };
  return mergeLaunchContext(base, patch);
}

function createDefaultReadableAttachmentStream(
  chunks: Uint8Array[] = [],
): MindooDBAppReadableAttachmentStream {
  const queue = chunks.map((chunk) => cloneBytes(chunk));
  let closed = false;
  return {
    async read() {
      if (closed) {
        return null;
      }
      const next = queue.shift();
      if (!next) {
        closed = true;
        return null;
      }
      return next;
    },
    async close() {
      closed = true;
      queue.splice(0);
    },
  };
}

function createDefaultWritableAttachmentStream(): MindooDBAppWritableAttachmentStream {
  let closed = false;
  return {
    async write() {
      if (closed) {
        throw new Error("The attachment write stream is already closed.");
      }
    },
    async close() {
      closed = true;
    },
    async abort() {
      closed = true;
    },
  };
}

type MockStoredDocument = MindooDBAppDocument & {
  isDeleted: boolean;
  updatedAt?: string;
  automergeBinary?: Uint8Array;
  inaccessible?: boolean;
  authorLabel?: string;
  createdAt?: string;
};

/**
 * Mirrors the host projection of the encryption key id: a person-encrypted
 * document (`_encryptFor`) has no shareable named key, so it reports none.
 */
function mockDecryptionKeyId(document: MockStoredDocument): {
  decryptionKeyId?: string;
  groupKeyDocId?: string;
} {
  if (document.decryptionKeyId?.startsWith("$sealed:")) {
    // Encrypted with a group document's key series (`groupKeyDocId`).
    return { groupKeyDocId: document.decryptionKeyId.slice("$sealed:".length) };
  }
  if (!document.decryptionKeyId || document.data._encryptFor) {
    return {};
  }
  return { decryptionKeyId: document.decryptionKeyId };
}

function loadMockAutomergeDocument(
  document: MockStoredDocument,
  actor?: string,
): Automerge.Doc<Record<string, unknown>> {
  if (document.automergeBinary) {
    return Automerge.load<Record<string, unknown>>(
      document.automergeBinary,
      actor ? { actor } : undefined,
    );
  }
  const initialDoc = Automerge.from<Record<string, unknown>>({
    ...structuredClone(document.data),
    body: typeof document.data.body === "string" ? document.data.body : "",
  });
  document.automergeBinary = Automerge.save(initialDoc);
  return initialDoc;
}

function persistMockAutomergeDocument(
  document: MockStoredDocument,
  automergeDoc: Automerge.Doc<Record<string, unknown>>,
) {
  document.automergeBinary = Automerge.save(automergeDoc);
  // Project from the saved bytes, not from `automergeDoc`: after `changeAt` on a
  // loaded document Automerge 3.5's materialized view can repeat concurrent
  // list/text inserts, while the history itself is correct.
  document.data = projectMockAutomergeValue(
    Automerge.load(document.automergeBinary),
  ) as Record<string, unknown>;
  document.heads = Automerge.getHeads(automergeDoc);
}

/*
 * Automerge-backed documents (`MockMindooDBAppDatabaseDefinition.automerge`).
 *
 * These helpers mirror `BaseMindooDB` in mindoodb (`applyJsonPatch`,
 * `applyJsonPatchOperations`, `hydrateTypedValues`, …) and Haven's
 * `saveDocumentToOpenedTargetDb`, so concurrent `baseHeads` edits merge the
 * way they do in Haven. Keep them in sync with the host.
 */

/**
 * Fixed actor ids keep the mock deterministic: two databases built from the
 * same seed have identical heads, so `baseHeads` from one apply to the other.
 */
const MOCK_AUTOMERGE_SEED_ACTOR = "5eed0000000000000000000000000000";
/** Actor of every write the app under test makes. */
const MOCK_AUTOMERGE_LOCAL_ACTOR = "10ca1000000000000000000000000000";
/** Default actor of `applyRemoteUpdate`, standing in for another device. */
const MOCK_AUTOMERGE_REMOTE_ACTOR = "2e307e00000000000000000000000000";

/**
 * Plain-JS read view of an Automerge document or value, as Haven returns
 * `document.data`: text and atomic strings become strings, counters numbers,
 * timestamps ISO 8601 strings. Always a fresh copy.
 */
function projectMockAutomergeValue(value: unknown, depth = 0): unknown {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Automerge.isCounter(value)) {
    return (value as Automerge.Counter).value;
  }
  if (Automerge.isImmutableString(value)) {
    return String(value);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (value instanceof Uint8Array) {
    return value.slice();
  }
  if (depth > 100) {
    throw new Error("Document value is nested too deeply");
  }
  if (Array.isArray(value)) {
    return value.map((entry) => projectMockAutomergeValue(entry, depth + 1));
  }
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
      key,
      projectMockAutomergeValue(entry, depth + 1),
    ]),
  );
}

/**
 * Mirrors the host's `hydrateTypedValues`: `$mindoo` typed values become their
 * CRDT representation (atomic → `ImmutableString`, counter → `Counter`,
 * timestamp → `Date`), plain objects and arrays are copied, `undefined`
 * object entries are dropped. Throws for malformed tags.
 */
function hydrateMockAutomergeValues(value: unknown, depth = 0): unknown {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (depth > 100) {
    throw new Error("Document value is nested too deeply");
  }
  if (
    value instanceof Uint8Array ||
    value instanceof Date ||
    Automerge.isCounter(value) ||
    Automerge.isImmutableString(value)
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    // JSON semantics, like Haven's stripUndefinedDeep: Automerge cannot hold `undefined`.
    return value.map((entry) =>
      entry === undefined ? null : hydrateMockAutomergeValues(entry, depth + 1),
    );
  }
  const record = value as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(record, MINDOODB_APP_VALUE_TAG)) {
    switch (record[MINDOODB_APP_VALUE_TAG]) {
      case "atomic":
        if (typeof record.value !== "string") {
          throw new Error('Typed value "atomic" needs a string value');
        }
        return new Automerge.ImmutableString(record.value);
      case "text":
        if (typeof record.value !== "string") {
          throw new Error('Typed value "text" needs a string value');
        }
        return record.value;
      case "counter":
        assertMockCounterAmount(record.value, 'Typed value "counter"');
        return new Automerge.Counter(record.value as number);
      case "timestamp":
        return new Date(toMockTimestamp(record.value));
      default:
        throw new Error(
          `Unknown typed value ${JSON.stringify(record[MINDOODB_APP_VALUE_TAG])}; the "${MINDOODB_APP_VALUE_TAG}" key is reserved`,
        );
    }
  }
  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    if (entry !== undefined) {
      result[key] = hydrateMockAutomergeValues(entry, depth + 1);
    }
  }
  return result;
}

/** A new Automerge document holding `values` (top-level fields), as one change. */
function createMockAutomergeDocument(
  values: Record<string, unknown>,
  actor: string,
  time?: number,
): Automerge.Doc<Record<string, unknown>> {
  const entries = Object.entries(values).filter(([, value]) => value !== undefined);
  const initial = Automerge.init<Record<string, unknown>>({ actor });
  const options = time === undefined ? {} : { time };
  if (entries.length === 0) {
    return Automerge.emptyChange(initial, options);
  }
  return Automerge.change(initial, options, (doc) => {
    for (const [key, value] of entries) {
      doc[key] = hydrateMockAutomergeValues(value);
    }
  });
}

function validateMockJsonPath(path: Array<string | number>, label: string) {
  if (!Array.isArray(path) || path.length === 0) {
    throw new Error(`${label} path must contain at least one segment`);
  }
  for (const segment of path) {
    if (typeof segment !== "string" && typeof segment !== "number") {
      throw new Error(`${label} path segments must be strings or numbers`);
    }
  }
}

function assertMockNonNegativeInteger(value: unknown, label: string) {
  if (!Number.isInteger(value) || (value as number) < 0) {
    throw new Error(`${label} must be a non-negative integer`);
  }
}

/** Mirrors the host's `validateJsonPatch`. */
function validateMockJsonPatch(patch: MindooDBAppJsonPatch) {
  const operationCount =
    (patch.set?.length ?? 0) +
    (patch.unset?.length ?? 0) +
    (patch.listDelete?.length ?? 0) +
    (patch.listInsert?.length ?? 0) +
    (patch.textSplice?.length ?? 0) +
    (patch.textMark?.length ?? 0) +
    (patch.textUnmark?.length ?? 0) +
    (patch.counterIncrement?.length ?? 0);
  if (operationCount === 0) {
    throw new Error("JSON patch must include at least one operation");
  }
  for (const operation of patch.set ?? []) {
    validateMockJsonPath(operation.path, "JSON set");
    hydrateMockAutomergeValues(operation.value);
  }
  for (const operation of patch.unset ?? []) {
    validateMockJsonPath(operation.path, "JSON unset");
  }
  for (const operation of patch.listDelete ?? []) {
    validateMockJsonPath(operation.path, "JSON listDelete");
    assertMockNonNegativeInteger(operation.index, "JSON listDelete index");
    assertMockNonNegativeInteger(operation.deleteCount, "JSON listDelete deleteCount");
  }
  for (const operation of patch.listInsert ?? []) {
    validateMockJsonPath(operation.path, "JSON listInsert");
    assertMockNonNegativeInteger(operation.index, "JSON listInsert index");
    if (!Array.isArray(operation.values)) {
      throw new Error("JSON listInsert values must be an array");
    }
    hydrateMockAutomergeValues(operation.values);
  }
  for (const operation of patch.textSplice ?? []) {
    validateMockJsonPath(operation.path, "JSON textSplice");
    assertMockNonNegativeInteger(operation.index, "JSON textSplice index");
    assertMockNonNegativeInteger(operation.deleteCount, "JSON textSplice deleteCount");
    if (operation.insert !== undefined && typeof operation.insert !== "string") {
      throw new Error("JSON textSplice insert must be a string");
    }
  }
  for (const operation of [...(patch.textMark ?? []), ...(patch.textUnmark ?? [])]) {
    validateMockJsonPath(operation.path, "JSON text mark");
    assertMockNonNegativeInteger(operation.index, "JSON text mark index");
    if (!Number.isInteger(operation.length) || operation.length <= 0) {
      throw new Error("JSON text mark length must be a positive integer");
    }
  }
  for (const operation of patch.counterIncrement ?? []) {
    validateMockJsonPath(operation.path, "JSON counterIncrement");
    assertMockCounterAmount(operation.delta, "JSON counterIncrement delta");
  }
}

type MockAutomergeTarget = Record<string | number, any>;

function ensureMockAutomergeParent(
  target: MockAutomergeTarget,
  path: Array<string | number>,
): MockAutomergeTarget {
  let parent: any = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    const segment = path[index];
    const nextSegment = path[index + 1];
    if (parent[segment] === undefined || parent[segment] === null) {
      parent[segment] = typeof nextSegment === "number" ? [] : {};
    }
    parent = parent[segment];
    if (parent === null || typeof parent !== "object") {
      throw new Error(
        `Cannot apply JSON patch through non-object path segment '${String(segment)}'`,
      );
    }
  }
  return parent;
}

function readMockAutomergeValue(target: MockAutomergeTarget, path: Array<string | number>) {
  let value: any = target;
  for (const segment of path) {
    value = value?.[segment];
  }
  return value;
}

function setMockAutomergeValue(
  target: MockAutomergeTarget,
  path: Array<string | number>,
  value: unknown,
) {
  const parent = ensureMockAutomergeParent(target, path);
  parent[path[path.length - 1]] = value;
}

/** Idempotent like the host: a missing parent counts as already absent. */
function unsetMockAutomergeValue(target: MockAutomergeTarget, path: Array<string | number>) {
  let parent: any = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    parent = parent?.[path[index]];
    if (parent === null || typeof parent !== "object") {
      return;
    }
  }
  delete parent[path[path.length - 1]];
}

function readMockAutomergeList(target: MockAutomergeTarget, path: Array<string | number>): unknown[] {
  const value = readMockAutomergeValue(target, path);
  if (!Array.isArray(value)) {
    throw new Error(
      `Cannot apply JSON list operation to non-array value at '${path.map(String).join(".")}'`,
    );
  }
  return value;
}

/** Creates a missing list (and its parents); existing non-arrays still throw. */
function ensureMockAutomergeList(target: MockAutomergeTarget, path: Array<string | number>): unknown[] {
  const parent = ensureMockAutomergeParent(target, path);
  const leaf = path[path.length - 1];
  if (parent[leaf] === undefined || parent[leaf] === null) {
    // Assign through the proxy, then re-read so the splice hits the tracked list.
    parent[leaf] = [];
  }
  return readMockAutomergeList(target, path);
}

function clampMockIndex(index: number, length: number) {
  if (!Number.isFinite(index)) {
    return length;
  }
  return Math.max(0, Math.min(Math.trunc(index), length));
}

/** Creates a missing text field (and its parents); existing non-strings throw. */
function ensureMockAutomergeText(target: MockAutomergeTarget, path: Array<string | number>, label: string) {
  const value = readMockAutomergeValue(target, path);
  if (value === undefined || value === null) {
    setMockAutomergeValue(target, path, "");
  } else if (typeof value !== "string") {
    throw new Error(
      `Cannot apply ${label} to non-string value at '${path.map(String).join(".")}'`,
    );
  }
}

function spliceMockAutomergeText(
  target: MockAutomergeTarget,
  path: Array<string | number>,
  index: number,
  deleteCount: number,
  insert: string,
) {
  const text = readMockAutomergeValue(target, path);
  const length = typeof text === "string" ? text.length : 0;
  const start = clampMockIndex(index, length);
  Automerge.splice(
    target as Automerge.Doc<unknown>,
    path,
    start,
    Math.max(0, Math.min(deleteCount, length - start)),
    insert,
  );
}

/** Mirrors the host's `reviveRichTextValue` for mark values. */
function reviveMockRichTextValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => reviveMockRichTextValue(entry));
  }
  if (!value || typeof value !== "object") {
    return value;
  }
  const record = value as Record<string, unknown>;
  if (record.type === "immutableString" && typeof record.value === "string") {
    return new Automerge.ImmutableString(record.value);
  }
  return Object.fromEntries(
    Object.entries(record).map(([key, entry]) => [key, reviveMockRichTextValue(entry)]),
  );
}

/** Mirrors the host's `applyJsonPatchOperations`, in the same order. */
function applyMockAutomergeJsonOperations(
  target: MockAutomergeTarget,
  patch: MindooDBAppJsonPatch,
) {
  for (const operation of patch.set ?? []) {
    setMockAutomergeValue(target, operation.path, hydrateMockAutomergeValues(operation.value));
  }
  for (const operation of patch.unset ?? []) {
    unsetMockAutomergeValue(target, operation.path);
  }
  for (const operation of patch.listDelete ?? []) {
    readMockAutomergeList(target, operation.path).splice(operation.index, operation.deleteCount);
  }
  for (const operation of patch.listInsert ?? []) {
    ensureMockAutomergeList(target, operation.path).splice(
      operation.index,
      0,
      ...(hydrateMockAutomergeValues(operation.values) as unknown[]),
    );
  }
  for (const operation of patch.textSplice ?? []) {
    ensureMockAutomergeText(target, operation.path, "JSON textSplice");
    spliceMockAutomergeText(
      target,
      operation.path,
      operation.index,
      operation.deleteCount,
      operation.insert ?? "",
    );
  }
  for (const operation of patch.textMark ?? []) {
    for (const [name, value] of Object.entries(operation.marks)) {
      Automerge.mark(
        target as Automerge.Doc<unknown>,
        operation.path,
        { start: operation.index, end: operation.index + operation.length, expand: "none" },
        name,
        reviveMockRichTextValue(value) as Automerge.MarkValue,
      );
    }
  }
  for (const operation of patch.textUnmark ?? []) {
    for (const name of operation.names) {
      Automerge.unmark(
        target as Automerge.Doc<unknown>,
        operation.path,
        { start: operation.index, end: operation.index + operation.length, expand: "none" },
        name,
      );
    }
  }
  for (const operation of patch.counterIncrement ?? []) {
    const parent = ensureMockAutomergeParent(target, operation.path);
    const leaf = operation.path[operation.path.length - 1];
    const existing = parent[leaf];
    if (existing === undefined || existing === null) {
      parent[leaf] = new Automerge.Counter(operation.delta);
    } else if (Automerge.isCounter(existing)) {
      existing.increment(operation.delta);
    } else {
      throw new Error(
        `Cannot increment non-counter value at '${operation.path.map(String).join(".")}'; create it with MindooValue.counter() first`,
      );
    }
  }
}

/** `Automerge.changeAt` at `baseHeads` when given, else `Automerge.change` — like the host. */
function changeMockAutomergeDocument(
  doc: Automerge.Doc<Record<string, unknown>>,
  baseHeads: string[] | undefined,
  apply: (target: MockAutomergeTarget) => void,
): Automerge.Doc<Record<string, unknown>> {
  if (baseHeads && baseHeads.length > 0) {
    const { newDoc } = Automerge.changeAt(doc, baseHeads, apply);
    // Reload so later changes and reads see a correct materialized view (see
    // persistMockAutomergeDocument).
    return Automerge.load(Automerge.save(newDoc), { actor: Automerge.getActorId(doc) });
  }
  return Automerge.change(doc, apply);
}

/*
 * Rich text, as `BaseMindooDB` (`applyRichTextPatch`, `applyRichTextStepsPatch`,
 * `getRichTextSnapshot`, `reviveRichTextValue`, `dehydrateRichTextValue`) does it, so
 * the mock merges concurrent edits — and rejects the values Automerge rejects — like
 * Haven.
 */

function reviveMockRichTextSpans(spans: MindooDBAppRichTextSpan[]): Automerge.Span[] {
  return spans.map((span) =>
    span.type === "text"
      ? {
          type: "text",
          value: span.value,
          marks: span.marks ? (reviveMockRichTextValue(span.marks) as Automerge.MarkSet) : undefined,
        }
      : { type: "block", value: reviveMockRichTextValue(span.value) as { [key: string]: Automerge.MaterializeValue } },
  ) as Automerge.Span[];
}

function dehydrateMockRichTextValue(value: unknown): unknown {
  if (Automerge.isImmutableString(value)) {
    return { type: "immutableString", value: String(value) };
  }
  if (Array.isArray(value)) {
    return value.map((entry) => dehydrateMockRichTextValue(entry));
  }
  if (!value || typeof value !== "object" || value instanceof Date || value instanceof Uint8Array) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [key, dehydrateMockRichTextValue(entry)]),
  );
}

function validateMockRichTextSpans(spans: unknown) {
  if (!Array.isArray(spans)) {
    throw new Error("Rich-text patch spans must be an array");
  }
  for (const span of spans as Array<Record<string, unknown>>) {
    if (!span || typeof span !== "object") {
      throw new Error("Rich-text span must be an object");
    }
    if (span.type === "text") {
      if (typeof span.value !== "string") {
        throw new Error("Rich-text text span value must be a string");
      }
      continue;
    }
    if (span.type === "block") {
      if (!span.value || typeof span.value !== "object" || Array.isArray(span.value)) {
        throw new Error("Rich-text block span value must be an object");
      }
      continue;
    }
    throw new Error("Rich-text span type must be 'text' or 'block'");
  }
}

function validateMockRichTextPatch(patch: NonNullable<MindooDBAppUpdateDocumentInput["richText"]>[number]) {
  validateMockJsonPath(patch.path, "Rich-text patch");
  const hasSpans = patch.spans !== undefined;
  const hasSequence = patch.spansSequence !== undefined;
  if (hasSpans === hasSequence) {
    throw new Error("Rich-text patch must include exactly one of spans or spansSequence");
  }
  if (hasSpans) {
    validateMockRichTextSpans(patch.spans);
    return;
  }
  if (!Array.isArray(patch.spansSequence) || patch.spansSequence.length === 0) {
    throw new Error("Rich-text patch spansSequence must be a non-empty array");
  }
  for (const spans of patch.spansSequence) {
    validateMockRichTextSpans(spans);
  }
}

function validateMockRichTextStepPatch(
  patch: NonNullable<MindooDBAppUpdateDocumentInput["richTextSteps"]>[number],
) {
  validateMockJsonPath(patch.path, "Rich-text steps patch");
  if (!Array.isArray(patch.steps) || patch.steps.length === 0) {
    throw new Error("Rich-text steps patch steps must be a non-empty array");
  }
  for (const step of patch.steps) {
    if (!step || typeof step !== "object") {
      throw new Error("Rich-text step must be an object");
    }
    if (step.type !== "splice") {
      throw new Error("Rich-text step type must be 'splice'");
    }
    if (!Number.isInteger(step.index) || step.index < 0) {
      throw new Error("Rich-text splice step index must be a non-negative integer");
    }
    if (!Number.isInteger(step.deleteCount) || step.deleteCount < 0) {
      throw new Error("Rich-text splice step deleteCount must be a non-negative integer");
    }
    if (step.insert !== undefined && typeof step.insert !== "string") {
      throw new Error("Rich-text splice step insert must be a string");
    }
    for (const range of step.marks ?? []) {
      if (!Number.isInteger(range.index) || range.index < 0) {
        throw new Error("Rich-text mark range index must be a non-negative integer");
      }
      if (!Number.isInteger(range.length) || range.length <= 0) {
        throw new Error("Rich-text mark range length must be a positive integer");
      }
      if (!range.marks || typeof range.marks !== "object" || Array.isArray(range.marks)) {
        throw new Error("Rich-text mark range marks must be an object");
      }
    }
  }
}

/** Like MindooDB's `ensureRichTextPath`: missing parents and text are created. */
function ensureMockRichTextPath(target: MockAutomergeTarget, path: Array<string | number>) {
  let node: any = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    const segment = path[index]!;
    if (node[segment] === undefined || node[segment] === null) {
      node[segment] = typeof path[index + 1] === "number" ? [] : {};
    }
    node = node[segment];
    if (node === null || typeof node !== "object") {
      throw new Error(`Cannot apply rich-text patch through non-object path segment '${String(segment)}'`);
    }
  }
  const leaf = path[path.length - 1]!;
  const current = node[leaf];
  if (current === undefined || current === null) {
    node[leaf] = "";
    return;
  }
  if (typeof current !== "string") {
    throw new Error(`Cannot apply rich-text patch to non-string value at '${path.map(String).join(".")}'`);
  }
}

/**
 * Like MindooDB's `changeOnForkAt`: Automerge 3.5's `updateSpans` inside `changeAt`
 * indexes the current text, so a change with `updateSpans` at older heads is made on a
 * fork that stands exactly at those heads and merged back. The fork writes as the
 * document's actor unless that actor changed the document since (then a fresh one).
 */
function changeMockAutomergeDocumentOnFork(
  doc: Automerge.Doc<Record<string, unknown>>,
  baseHeads: string[] | undefined,
  apply: (target: MockAutomergeTarget) => void,
): Automerge.Doc<Record<string, unknown>> {
  const current = Automerge.getHeads(doc);
  if (
    !baseHeads ||
    baseHeads.length === 0 ||
    (current.length === baseHeads.length && current.every((head) => baseHeads.includes(head)))
  ) {
    return Automerge.change(doc, apply);
  }
  const base = Automerge.view(doc, baseHeads);
  const actor = Automerge.getActorId(doc);
  const ownChangeSince = Automerge.getChanges(base, doc).some(
    (change) => Automerge.decodeChange(change).actor === actor,
  );
  const fork = Automerge.clone(base, ownChangeSince ? undefined : { actor });
  return Automerge.merge(doc, Automerge.change(fork, apply));
}

/** MindooDB retries a failed `updateSpans` once on an emptied field. */
function isMockUpdateSpansBoundsError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /Cannot updateSpans|out of bounds/i.test(message);
}

/** `getRichText` of an Automerge-backed document: `Automerge.spans`, dehydrated. */
function readMockAutomergeRichText(document: MockStoredDocument, path: Array<string | number>) {
  validateMockJsonPath(path, "Rich-text snapshot");
  const doc = loadMockAutomergeDocument(document);
  return (Automerge.spans(doc, path as Automerge.Prop[]) as unknown[]).map((span) => {
    const record = span as { type: string; value: unknown; marks?: unknown };
    return record.type === "text"
      ? {
          type: "text" as const,
          value: typeof record.value === "string" ? record.value : "",
          marks: record.marks ? (dehydrateMockRichTextValue(record.marks) as Record<string, MindooDBAppRichTextMaterializeValue>) : undefined,
        }
      : {
          type: "block" as const,
          value: dehydrateMockRichTextValue(record.value) as Record<string, MindooDBAppRichTextMaterializeValue>,
        };
  }) as MindooDBAppRichTextSpan[];
}

/**
 * Applies a bridge `documents.update` input to an Automerge document the way
 * Haven does: top-level `set`/`unset` as one change, then `json` (at
 * `json.baseHeads`), then each `text` patch, each `richText` patch
 * (`updateSpans`) and each `richTextSteps` patch (splices and marks), each at
 * its `baseHeads` and as its own change.
 */
/** The common `baseHeads` of an update's parts (`undefined`: none, `null`: they differ). */
function commonMockBaseHeads(patch: MindooDBAppUpdateDocumentInput): string[] | undefined | null {
  const all = [
    patch.json?.baseHeads,
    ...(patch.text ?? []).map((p) => p.baseHeads),
    ...(patch.richText ?? []).map((p) => p.baseHeads),
    ...(patch.richTextSteps ?? []).map((p) => p.baseHeads),
  ].filter((heads): heads is string[] => Array.isArray(heads) && heads.length > 0);
  if (all.length === 0) return undefined;
  const first = [...all[0]!].sort().join(",");
  return all.every((heads) => [...heads].sort().join(",") === first) ? all[0]! : null;
}

function applyMockRichTextSpansInChange(
  target: MockAutomergeTarget,
  richTextPatch: NonNullable<MindooDBAppUpdateDocumentInput["richText"]>[number],
) {
  const sequence = richTextPatch.spansSequence ?? (richTextPatch.spans ? [richTextPatch.spans] : []);
  const config = (richTextPatch as { updateSpansConfig?: Automerge.UpdateSpansConfig }).updateSpansConfig;
  ensureMockRichTextPath(target, richTextPatch.path);
  const path = richTextPatch.path as Automerge.Prop[];
  for (const spans of sequence) {
    const revived = reviveMockRichTextSpans(spans);
    try {
      Automerge.updateSpans(target as Automerge.Doc<unknown>, path, revived, config);
    } catch (error) {
      if (!isMockUpdateSpansBoundsError(error)) {
        throw error;
      }
      setMockAutomergeValue(target, richTextPatch.path, "");
      Automerge.updateSpans(target as Automerge.Doc<unknown>, path, revived, config);
    }
  }
}

function applyMockRichTextStepsInChange(
  target: MockAutomergeTarget,
  stepPatch: NonNullable<MindooDBAppUpdateDocumentInput["richTextSteps"]>[number],
) {
  ensureMockRichTextPath(target, stepPatch.path);
  const path = stepPatch.path as Automerge.Prop[];
  for (const step of stepPatch.steps) {
    Automerge.splice(target as Automerge.Doc<unknown>, path, step.index, step.deleteCount, step.insert ?? "");
    for (const range of step.marks ?? []) {
      for (const [name, value] of Object.entries(range.marks)) {
        Automerge.mark(
          target as Automerge.Doc<unknown>,
          path,
          { start: range.index, end: range.index + range.length, expand: "none" },
          name,
          reviveMockRichTextValue(value) as Automerge.MarkValue,
        );
      }
    }
  }
}

function applyMockAutomergeUpdate(
  doc: Automerge.Doc<Record<string, unknown>>,
  patch: MindooDBAppUpdateDocumentInput,
): Automerge.Doc<Record<string, unknown>> {
  // Like MindooDB's applyDocumentUpdate: all parts of one update in ONE change (one
  // history entry) when they share their base heads, all or nothing.
  const common = commonMockBaseHeads(patch);
  if (common !== null) {
    if (patch.json) validateMockJsonPatch(patch.json);
    for (const textPatch of patch.text ?? []) validateMockJsonPath(textPatch.path, "Text patch");
    for (const richTextPatch of patch.richText ?? []) validateMockRichTextPatch(richTextPatch);
    for (const stepPatch of patch.richTextSteps ?? []) validateMockRichTextStepPatch(stepPatch);
    return changeMockAutomergeDocumentOnFork(doc, common, (target) => {
      for (const [key, value] of Object.entries(patch.set ?? {})) {
        if (value !== undefined) {
          target[key] = hydrateMockAutomergeValues(value);
        }
      }
      for (const key of patch.unset ?? []) {
        delete target[key];
      }
      if (patch.json) applyMockAutomergeJsonOperations(target, patch.json);
      for (const textPatch of patch.text ?? []) {
        ensureMockAutomergeText(target, textPatch.path, "text patch");
        for (const edit of textPatch.edits) {
          spliceMockAutomergeText(target, textPatch.path, edit.index, edit.deleteCount, edit.insert ?? "");
        }
      }
      for (const richTextPatch of patch.richText ?? []) applyMockRichTextSpansInChange(target, richTextPatch);
      for (const stepPatch of patch.richTextSteps ?? []) applyMockRichTextStepsInChange(target, stepPatch);
    });
  }
  // parts at different base heads: one change each, as before
  let next = doc;
  if (patch.set || (patch.unset?.length ?? 0) > 0) {
    next = Automerge.change(next, (target) => {
      for (const [key, value] of Object.entries(patch.set ?? {})) {
        if (value !== undefined) {
          target[key] = hydrateMockAutomergeValues(value);
        }
      }
      for (const key of patch.unset ?? []) {
        delete target[key];
      }
    });
  }
  if (patch.json) {
    const json = patch.json;
    validateMockJsonPatch(json);
    next = changeMockAutomergeDocument(next, json.baseHeads, (target) =>
      applyMockAutomergeJsonOperations(target, json),
    );
  }
  for (const textPatch of patch.text ?? []) {
    validateMockJsonPath(textPatch.path, "Text patch");
    next = changeMockAutomergeDocument(next, textPatch.baseHeads, (target) => {
      ensureMockAutomergeText(target, textPatch.path, "text patch");
      for (const edit of textPatch.edits) {
        spliceMockAutomergeText(target, textPatch.path, edit.index, edit.deleteCount, edit.insert ?? "");
      }
    });
  }
  for (const richTextPatch of patch.richText ?? []) {
    validateMockRichTextPatch(richTextPatch);
    const sequence = richTextPatch.spansSequence ?? (richTextPatch.spans ? [richTextPatch.spans] : []);
    const config = (richTextPatch as { updateSpansConfig?: Automerge.UpdateSpansConfig }).updateSpansConfig;
    next = changeMockAutomergeDocumentOnFork(next, richTextPatch.baseHeads, (target) => {
      ensureMockRichTextPath(target, richTextPatch.path);
      const path = richTextPatch.path as Automerge.Prop[];
      for (const spans of sequence) {
        const revived = reviveMockRichTextSpans(spans);
        try {
          Automerge.updateSpans(target as Automerge.Doc<unknown>, path, revived, config);
        } catch (error) {
          if (!isMockUpdateSpansBoundsError(error)) {
            throw error;
          }
          setMockAutomergeValue(target, richTextPatch.path, "");
          Automerge.updateSpans(target as Automerge.Doc<unknown>, path, revived, config);
        }
      }
    });
  }
  for (const stepPatch of patch.richTextSteps ?? []) {
    validateMockRichTextStepPatch(stepPatch);
    next = changeMockAutomergeDocument(next, stepPatch.baseHeads, (target) => {
      ensureMockRichTextPath(target, stepPatch.path);
      const path = stepPatch.path as Automerge.Prop[];
      for (const step of stepPatch.steps) {
        Automerge.splice(target as Automerge.Doc<unknown>, path, step.index, step.deleteCount, step.insert ?? "");
        for (const range of step.marks ?? []) {
          for (const [name, value] of Object.entries(range.marks)) {
            Automerge.mark(
              target as Automerge.Doc<unknown>,
              path,
              { start: range.index, end: range.index + range.length, expand: "none" },
              name,
              reviveMockRichTextValue(value) as Automerge.MarkValue,
            );
          }
        }
      }
    });
  }
  return next;
}

/**
 * Another device's copy of `doc` with actor `actor`: it knows the history up
 * to `baseHeads` (everything when omitted) plus its own earlier changes, so
 * its edit is truly concurrent to whatever else happened since `baseHeads`.
 */
function forkMockAutomergeDocument(
  doc: Automerge.Doc<Record<string, unknown>>,
  baseHeads: string[] | undefined,
  actor: string,
): Automerge.Doc<Record<string, unknown>> {
  if (!baseHeads || baseHeads.length === 0) {
    return Automerge.clone(doc, { actor });
  }
  const heads = new Set(baseHeads);
  let ownLatest: string | undefined;
  for (const change of Automerge.getAllChanges(doc)) {
    const decoded = Automerge.decodeChange(change);
    if (decoded.actor === actor) {
      ownLatest = decoded.hash;
    }
  }
  if (ownLatest) {
    heads.add(ownLatest);
  }
  return Automerge.clone(Automerge.view(doc, [...heads]), { actor });
}

function getFieldValue(source: Record<string, unknown>, field: string) {
  return field.split(".").reduce<unknown>((current, part) => {
    if (current && typeof current === "object" && part in current) {
      return (current as Record<string, unknown>)[part];
    }
    return undefined;
  }, source);
}

function matchesDocumentFilter(
  document: MockStoredDocument,
  filter?: Record<string, unknown>,
) {
  if (!filter) {
    return true;
  }
  return Object.entries(filter).every(
    ([field, expected]) => getFieldValue(document.data, field) === expected,
  );
}

/**
 * Applies MindooDB's rules for caller-provided ids and id prefixes to `create`
 * and `createMany` — also when a test overrides them through `methods.documents`
 * — so an id Haven would reject fails in tests too.
 */
function withValidatedCreateIds(
  documents: MindooDBAppDatabase["documents"],
): MindooDBAppDatabase["documents"] {
  const { create, createMany } = documents;
  return {
    ...documents,
    async create(input) {
      assertValidMindooDBCreateIds(input, "createDocument");
      return await create(input);
    },
    async createMany(inputs) {
      for (const input of inputs) assertValidMindooDBCreateIds(input, "createDocument");
      return await createMany(inputs);
    },
  };
}

/**
 * Boundary-aware id-prefix match mirroring mindoodb's `matchesDocIdPrefix`: an
 * id matches when it equals `idPrefix` or begins with `<idPrefix>_`. An
 * undefined/empty prefix matches everything.
 */
function matchesMockIdPrefix(docId: string, idPrefix?: string | readonly string[]): boolean {
  const prefixes = normalizeMockIdPrefixes(idPrefix);
  if (!prefixes) {
    return true;
  }
  return prefixes.some((prefix) => docId === prefix || docId.startsWith(`${prefix}_`));
}

/** Trailing `_` trimmed; `undefined` = no filter (absent, empty, or an empty entry). */
function normalizeMockIdPrefixes(idPrefix?: string | readonly string[]): string[] | undefined {
  if (idPrefix === undefined) return undefined;
  const list = typeof idPrefix === "string" ? [idPrefix] : idPrefix;
  if (list.length === 0) return undefined;
  const result: string[] = [];
  for (const raw of list) {
    const stripped = raw.replace(/_+$/, "");
    if (stripped.length === 0) return undefined;
    result.push(stripped);
  }
  return result;
}

function decodeMockListCursor(cursor?: string | null) {
  if (!cursor) {
    return 0;
  }
  const offset = Number.parseInt(cursor, 10);
  return Number.isFinite(offset) && offset >= 0 ? offset : 0;
}

/** Mirrors mindoodb's `expressionToBoolean` coercion for filter results. */
function mockExpressionToBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return value !== 0;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return (
      normalized !== "" &&
      normalized !== "false" &&
      normalized !== "0" &&
      normalized !== "no"
    );
  }
  return Boolean(value);
}

/**
 * `documents.aggregate()` in the mock host: the matching documents (as
 * `documents.query()` selects them) grouped like the core engine does —
 * a list value per distinct element, missing/null under `null`, totals over
 * numbers, `count` of values.
 */
function runMockAggregate(
  rows: MindooDBAppQueryRow[],
  total: number,
  request: MindooDBAppAggregateRequest,
): MindooDBAppAggregateResult {
  if (!Array.isArray(request.groupBy) || request.groupBy.length === 0) {
    throw new Error("An aggregation needs at least one groupBy field.");
  }
  const totals = Object.entries(request.totals ?? {});
  const keyPart = (value: unknown) => (value === undefined ? "null" : JSON.stringify(value));
  const groupValues = (value: unknown): unknown[] => {
    if (!Array.isArray(value)) return [value === undefined ? null : value];
    const seen = new Set<string>();
    return value
      .map((item) => (item === undefined ? null : item))
      .filter((item) => !seen.has(keyPart(item)) && Boolean(seen.add(keyPart(item))));
  };
  type Acc = { sum: number; min: number | null; max: number | null; n: number };
  const groups = new Map<string, { key: unknown[]; count: number; accs: Acc[] }>();
  for (const row of rows) {
    let combinations: unknown[][] = [[]];
    for (const field of request.groupBy) {
      const values = groupValues(getFieldValue(row.fields, field));
      combinations = combinations.flatMap((prefix) => values.map((value) => [...prefix, value]));
    }
    const numbers = totals.map(([, t]) => {
      const value = getFieldValue(row.fields, t.field);
      if (t.op === "count") return value === undefined || value === null || value === "" ? null : 1;
      return typeof value === "number" && Number.isFinite(value) ? value : null;
    });
    for (const key of combinations) {
      const id = key.map(keyPart).join("\u0000");
      let group = groups.get(id);
      if (!group) {
        group = { key, count: 0, accs: totals.map(() => ({ sum: 0, min: null, max: null, n: 0 })) };
        groups.set(id, group);
      }
      group.count += 1;
      numbers.forEach((number, i) => {
        if (number === null) return;
        const acc = group!.accs[i];
        acc.sum += number;
        acc.n += 1;
        acc.min = acc.min === null ? number : Math.min(acc.min, number);
        acc.max = acc.max === null ? number : Math.max(acc.max, number);
      });
    }
  }
  const result = [...groups.values()].map(({ key, count, accs }) => ({
    key,
    count,
    totals: Object.fromEntries(
      totals.map(([name, t], i) => {
        const acc = accs[i];
        const value =
          t.op === "count" ? acc.n
          : t.op === "sum" ? (acc.n > 0 ? acc.sum : null)
          : t.op === "avg" ? (acc.n > 0 ? acc.sum / acc.n : null)
          : t.op === "min" ? acc.min
          : acc.max;
        return [name, value];
      }),
    ),
  }));
  const byKey = (a: { key: unknown[] }, b: { key: unknown[] }) => {
    for (let i = 0; i < a.key.length; i++) {
      const result = compareMockQueryValues(a.key[i], b.key[i]);
      if (result !== 0) return result;
      const ids = [keyPart(a.key[i]), keyPart(b.key[i])];
      if (ids[0] !== ids[1]) return ids[0] < ids[1] ? -1 : 1;
    }
    return 0;
  };
  const descending = request.direction === "descending";
  result.sort((a, b) => {
    const order = request.orderBy === "count" ? a.count - b.count : byKey(a, b);
    return order !== 0 ? (descending ? -order : order) : byKey(a, b);
  });
  return {
    groups: request.limit === undefined ? result : result.slice(0, Math.max(0, request.limit)),
    total,
    coverage: "full",
  };
}

const MOCK_MAX_RELATED_ENTRIES = 4;
const MOCK_RELATED_KEYS = new Set(["databaseId", "localKey", "filter", "totals", "require", "having"]);

/**
 * The `related` entries of a query, resolved like the host does: one pass
 * over each entry's related documents, then a lookup per row by join value.
 */
function prepareMockRelated(
  related: Record<string, MindooDBAppQueryRelated>,
  sortBy: MindooDBAppQuerySortKey[],
  databaseId: string,
  storedDocuments: Map<string, MockStoredDocument>,
  resolveDatabase?: MockIncludeDatabaseResolver,
): { figuresFor(docId: string, data: Record<string, unknown>): Record<string, MindooDBAppQueryRelatedFigures> | null } {
  const entries = Object.entries(related);
  if (entries.length > MOCK_MAX_RELATED_ENTRIES) {
    throw new Error(`A query can have at most ${MOCK_MAX_RELATED_ENTRIES} related entries (got ${entries.length}).`);
  }
  type Acc = { sum: number; min: number | null; max: number | null; n: number };
  const lookups = entries.map(([name, entry]) => {
    const subject = `Related "${name}"`;
    for (const key of Object.keys(entry)) {
      if (!MOCK_RELATED_KEYS.has(key)) throw new Error(`${subject} has an unknown property "${key}".`);
    }
    if (entry.require !== undefined && entry.require !== "some" && entry.require !== "none") {
      throw new Error(`${subject} has an invalid require (${JSON.stringify(entry.require)}): use "some" or "none".`);
    }
    if (entry.localKey === undefined && entry.filter === undefined) {
      throw new Error(`${subject} needs a localKey or a filter to relate documents to the parent row.`);
    }
    const totals = Object.entries(entry.totals ?? {});
    for (const [total] of totals) {
      if (total === "count") throw new Error(`${subject} names a total "count", which is reserved for the document count.`);
    }
    const filter = typeof entry.filter === "string" ? parseMindooDBFormulaBooleanExpression(entry.filter) : entry.filter;
    const having = typeof entry.having === "string" ? parseMindooDBFormulaBooleanExpression(entry.having) : entry.having;
    const plan = planMockInclude(name, { cardinality: "many", localKey: entry.localKey }, filter);
    let documents = storedDocuments;
    if (entry.databaseId !== undefined) {
      const resolved = resolveDatabase?.(entry.databaseId);
      if (!resolved) throw new Error(`${subject} refers to the database "${entry.databaseId}", which this app is not mapped to.`);
      documents = resolved;
    }
    // Inputs per related document, keyed by every join value it offers.
    const byKey = new Map<unknown, Array<{ id: string; inputs: Array<number | null> }>>();
    for (const document of documents.values()) {
      if (document.isDeleted || document.inaccessible) continue;
      const context = { doc: document.data, values: {}, origin: entry.databaseId ?? databaseId, docId: document.id, variables: {} };
      if (plan.residualFilter && !mockExpressionToBoolean(evaluateExpression(plan.residualFilter, context))) continue;
      const inputs = totals.map(([, t]) => {
        const value = getFieldValue(document.data, t.field);
        if (t.op === "count") return value === undefined || value === null || value === "" ? null : 1;
        return typeof value === "number" && Number.isFinite(value) ? value : null;
      });
      const joinValue = plan.child.kind === "docId" ? document.id : getFieldValue(document.data, plan.child.path);
      for (const key of new Set(mockJoinValues(joinValue))) {
        const bucket = byKey.get(key);
        if (bucket) bucket.push({ id: document.id, inputs });
        else byKey.set(key, [{ id: document.id, inputs }]);
      }
    }
    return { name, subject, entry, plan, totals, having, byKey };
  });
  for (const key of sortBy) {
    if (key.related === undefined) continue;
    const lookup = lookups.find((candidate) => candidate.name === key.related);
    if (!lookup) throw new Error(`sortBy refers to related entry "${key.related}", which the query does not define.`);
    if (key.total !== undefined && !lookup.totals.some(([total]) => total === key.total)) {
      throw new Error(`sortBy refers to total "${key.total}" of related entry "${key.related}", which it does not define.`);
    }
  }

  return {
    figuresFor(docId, data) {
      const out: Record<string, MindooDBAppQueryRelatedFigures> = {};
      for (const lookup of lookups) {
        const value = lookup.plan.parent.kind === "docId" ? docId : getFieldValue(data, lookup.plan.parent.path);
        if (Array.isArray(value) && lookup.plan.child.kind !== "docId") {
          throw new Error(
            `${lookup.subject}: field "${lookup.plan.parent.kind === "field" ? lookup.plan.parent.path : "docId"}" of document "${docId}" ` +
              "holds a list, which can only join related documents by their id (v.docId() or localKey).",
          );
        }
        const seen = new Set<string>();
        const accs: Acc[] = lookup.totals.map(() => ({ sum: 0, min: null, max: null, n: 0 }));
        for (const key of mockJoinValues(value)) {
          for (const related of lookup.byKey.get(key) ?? []) {
            if (seen.has(related.id)) continue;
            seen.add(related.id);
            related.inputs.forEach((number, i) => {
              if (number === null) return;
              const acc = accs[i];
              acc.sum += number;
              acc.n += 1;
              acc.min = acc.min === null ? number : Math.min(acc.min, number);
              acc.max = acc.max === null ? number : Math.max(acc.max, number);
            });
          }
        }
        const figures: MindooDBAppQueryRelatedFigures = {
          count: seen.size,
          totals: Object.fromEntries(
            lookup.totals.map(([name, t], i) => {
              const acc = accs[i];
              const total =
                t.op === "count" ? acc.n
                : t.op === "sum" ? (acc.n > 0 ? acc.sum : null)
                : t.op === "avg" ? (acc.n > 0 ? acc.sum / acc.n : null)
                : t.op === "min" ? acc.min
                : acc.max;
              return [name, total];
            }),
          ),
        };
        if (lookup.entry.require === "some" && figures.count === 0) return null;
        if (lookup.entry.require === "none" && figures.count > 0) return null;
        if (lookup.having) {
          const doc = { count: figures.count, ...figures.totals };
          const context = { doc, values: {}, origin: databaseId, docId, variables: {} };
          if (!mockExpressionToBoolean(evaluateExpression(lookup.having, context))) return null;
        }
        out[lookup.name] = figures;
      }
      return out;
    },
  };
}

function compareMockQueryValues(left: unknown, right: unknown) {
  const leftNumber = typeof left === "number" ? left : Number(left);
  const rightNumber = typeof right === "number" ? right : Number(right);
  if (Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
    return leftNumber - rightNumber;
  }
  return String(left ?? "").localeCompare(String(right ?? ""), undefined, {
    sensitivity: "base",
  });
}

/** Collect the searchable plain text of a value for the mock text clause. */
function collectMockText(value: unknown, depth = 0): string {
  if (typeof value === "string") {
    return value;
  }
  if (value === null || typeof value !== "object" || depth > 8) {
    return "";
  }
  const parts: string[] = [];
  for (const item of Array.isArray(value) ? value : Object.values(value)) {
    const text = collectMockText(item, depth + 1);
    if (text.length > 0) {
      parts.push(text);
    }
  }
  return parts.join(" ");
}

function mockTokenize(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((token) => token.length > 0);
}

/**
 * Deterministic mock implementation of the full-text `text` clause: token
 * matching (prefix by default, AND semantics by default) with a plain
 * occurrence-count score. Real hosts use a BM25-style engine, so tests
 * should assert membership and relative ordering, not absolute scores.
 */
function computeMockTextScore(
  document: MockStoredDocument,
  clause: NonNullable<MindooDBAppDocumentQuery["text"]>,
): number | undefined {
  const terms = mockTokenize(clause.query);
  if (terms.length === 0) {
    return undefined;
  }
  const haystack = clause.fields
    ? clause.fields
        .map((field) => collectMockText(getFieldValue(document.data, field)))
        .join(" ")
    : collectMockText(
        Object.fromEntries(
          Object.entries(document.data).filter(([key]) => !key.startsWith("_")),
        ),
      );
  const tokens = mockTokenize(haystack);
  const prefix = clause.prefix ?? true;
  const combineWith = clause.combineWith ?? "AND";

  let matchedTerms = 0;
  let score = 0;
  for (const term of terms) {
    const occurrences = tokens.filter((token) =>
      prefix ? token.startsWith(term) : token === term,
    ).length;
    if (occurrences > 0) {
      matchedTerms++;
      score += occurrences;
    }
  }
  const matches = combineWith === "AND" ? matchedTerms === terms.length : matchedTerms > 0;
  return matches ? score : undefined;
}

/** The numbers of a stored vector (bytes or a list), or null when it is none (host parity). */
function mockVector(value: unknown): ArrayLike<number> | null {
  const vector =
    value instanceof Uint8Array ? (value.byteLength % 4 === 0 ? decodeMindooDBVector(value) : []) : Array.isArray(value) ? value : [];
  const valid = vector.length > 0 && vector.length <= 8192 && Array.from(vector).every((x) => typeof x === "number" && Number.isFinite(x));
  return valid && Array.from(vector).some((x) => x !== 0) ? vector : null;
}

/** Cosine similarity of a document's vector, or undefined when it cannot be found by this clause. */
function computeMockNearness(
  document: MockStoredDocument,
  clause: NonNullable<MindooDBAppDocumentQuery["near"]>,
): number | undefined {
  const wanted = mockVector(Array.from(clause.vector));
  if (!wanted) {
    throw new Error("The vector of a near clause must hold 1 to 8192 numbers, not all of them zero.");
  }
  const stored = mockVector(getFieldValue(document.data, clause.field));
  if (!stored || stored.length !== wanted.length) {
    return undefined;
  }
  let [both, left, right] = [0, 0, 0];
  for (let i = 0; i < wanted.length; i++) {
    both += wanted[i] * stored[i];
    left += wanted[i] * wanted[i];
    right += stored[i] * stored[i];
  }
  return both / Math.sqrt(left * right);
}

/** The nearest documents of a near clause (default 100, like the host). */
function keepNearest<T extends { nearness?: number }>(found: T[], near: MindooDBAppDocumentQuery["near"]): T[] {
  if (!near) return found;
  const limit = Math.max(0, Math.trunc(near.limit ?? 100));
  return [...found].sort((left, right) => (right.nearness ?? 0) - (left.nearness ?? 0)).slice(0, limit);
}

/** Without `sortBy`: the nearest vector, the nearest place or the best text match first (host parity). */
function mockSortKeys(query: Pick<MindooDBAppDocumentQuery, "sortBy" | "near" | "geo" | "text"> | undefined): MindooDBAppQuerySortKey[] {
  const keys = query?.sortBy ?? [];
  if (!query?.near && keys.some((key) => key.special === "nearness")) {
    throw new Error("Sorting by nearness needs a near clause.");
  }
  if (!query?.geo?.around && keys.some((key) => key.special === "distance")) {
    throw new Error("Sorting by distance needs a geo clause with a point (around).");
  }
  if (keys.length > 0) return keys;
  if (query?.near) return [{ special: "nearness", direction: "descending" }];
  if (query?.geo?.around) return [{ special: "distance", direction: "ascending" }];
  return query?.text ? [{ special: "textScore", direction: "descending" }] : [];
}

/**
 * Evaluates a summary-style document query against the mock document store.
 * Filters use the real expression evaluator (formula strings are parsed the
 * same way the SDK client does), so Level-1 tests exercise realistic
 * semantics; `coverage` is always `"full"` in the mock.
 */
function runMockDocumentQuery(
  storedDocuments: Map<string, MockStoredDocument>,
  databaseId: string,
  query?: MindooDBAppDocumentQuery,
  resolveDatabase?: MockIncludeDatabaseResolver,
  summarySetup?: MindooDBAppSummarySetup | null,
  /** Filled with the sort values of the returned rows (queryAcross merges by them). */
  sortValuesOut?: Map<string, unknown[]>,
): MindooDBAppQueryResult {
  const filter =
    typeof query?.filter === "string"
      ? parseMindooDBFormulaBooleanExpression(query.filter)
      : query?.filter;

  // A scoped summary only answers queries inside its scope (host parity).
  const scope = normalizeMockIdPrefixes(summarySetup?.idPrefixes);
  if (scope) {
    const requested = normalizeMockIdPrefixes(query?.idPrefix);
    if (!requested || !requested.every((prefix) => matchesMockIdPrefix(prefix, scope))) {
      throw new Error(
        `The summary of this database only covers documents with id prefix ` +
          `${scope.map((prefix) => `"${prefix}"`).join(", ")}: pass an idPrefix inside that scope.`,
      );
    }
  }

  const sortBy = mockSortKeys(query);

  // Figures about related documents, before rows are filtered and paged (host parity).
  const related = query?.related
    ? prepareMockRelated(query.related, query.sortBy ?? [], databaseId, storedDocuments, resolveDatabase)
    : null;

  let matches: Array<{
    document: MockStoredDocument;
    sortValues: unknown[];
    textScore?: number;
    nearness?: number;
    distance?: number;
    related?: Record<string, MindooDBAppQueryRelatedFigures>;
  }> = [];
  for (const document of storedDocuments.values()) {
    if (document.isDeleted || document.inaccessible) {
      continue;
    }
    if (!matchesMockIdPrefix(document.id, query?.idPrefix)) {
      continue;
    }
    let textScore: number | undefined;
    if (query?.text) {
      textScore = computeMockTextScore(document, query.text);
      if (textScore === undefined) {
        continue;
      }
    }
    const nearness = query?.near ? computeMockNearness(document, query.near) : undefined;
    if (query?.near && nearness === undefined) {
      continue;
    }
    const place = query?.geo ? evaluateGeoClause(query.geo, (field) => getFieldValue(document.data, field)) : {};
    if (!place) {
      continue;
    }
    const context = {
      doc: document.data,
      values: {},
      origin: databaseId,
      docId: document.id,
      variables: {},
    };
    if (filter && !mockExpressionToBoolean(evaluateExpression(filter, context))) {
      continue;
    }
    const figures = related ? related.figuresFor(document.id, document.data) : undefined;
    if (figures === null) {
      continue;
    }
    const sortValues = sortBy.map((key) => {
      if (key.related !== undefined) {
        const entry = figures?.[key.related];
        const value = !entry ? null : key.total === undefined ? entry.count : entry.totals[key.total] ?? null;
        // Rows without a total come last in either direction (host parity).
        if (value === null) return key.direction === "descending" ? -Number.MAX_VALUE : Number.MAX_VALUE;
        return value;
      }
      if (key.special === "textScore") {
        return textScore ?? 0;
      }
      if (key.special === "nearness") {
        return nearness ?? 0;
      }
      if (key.special === "distance") {
        return place.distance ?? 0;
      }
      return key.expression
        ? evaluateExpression(key.expression, context)
        : getFieldValue(document.data, key.field ?? "");
    });
    matches.push({ document, sortValues, textScore, nearness, ...place, ...(figures ? { related: figures } : {}) });
  }
  matches = keepNearest(matches, query?.near);

  const compareMatches = (
    left: { sortValues: unknown[]; id: string },
    right: { sortValues: unknown[]; id: string },
  ): number => {
    for (let i = 0; i < sortBy.length; i++) {
      const result = compareMockQueryValues(left.sortValues[i], right.sortValues[i]);
      if (result !== 0) {
        return sortBy[i].direction === "descending" ? -result : result;
      }
    }
    return left.id.localeCompare(right.id);
  };
  const keyOf = (match: (typeof matches)[number]) => ({
    sortValues: match.sortValues,
    id: match.document.id,
  });
  matches.sort((left, right) => compareMatches(keyOf(left), keyOf(right)));

  // Keyset paging (host parity): continue after the cursor's position.
  const sortFingerprint = JSON.stringify(sortBy);
  let remaining = matches;
  if (query?.after !== undefined) {
    const anchor = decodeMockQueryCursor(query.after, sortFingerprint);
    remaining = matches.filter((match) => compareMatches(keyOf(match), anchor) > 0);
  }

  const offset = Math.max(0, query?.offset ?? 0);
  const limit = Math.max(1, query?.limit ?? 200);
  const page = remaining.slice(offset, offset + limit);
  const last = page[page.length - 1];
  const nextCursor =
    last && remaining.length > offset + page.length
      ? encodeMockQueryCursor(sortFingerprint, keyOf(last))
      : undefined;
  if (sortValuesOut) {
    for (const match of page) sortValuesOut.set(match.document.id, match.sortValues);
  }
  const rows: MindooDBAppQueryRow[] = page.map(({ document, textScore, nearness, distance, related: figures }) => ({
    docId: document.id,
    fields: projectMockFields(
      mockSummaryDocument(document.data, summarySetup),
      query?.fields,
    ),
    lastModified: mockLastModified(document),
    ...(textScore === undefined ? {} : { textScore }),
    ...(nearness === undefined ? {} : { nearness }),
    ...(distance === undefined ? {} : { distance }),
    ...(figures === undefined ? {} : { related: figures }),
  }));

  if (query?.include) {
    // Like the host, related documents are joined onto the paged rows only,
    // after sorting and paging — `total` stays the unpaged match count.
    hydrateMockIncludes({
      includes: query.include,
      parents: page.map(({ document }, index) => ({
        row: rows[index],
        docId: document.id,
        data: document.data,
      })),
      parentDatabaseId: databaseId,
      parentDocuments: storedDocuments,
      resolveDatabase,
      depth: 1,
      slotPath: "",
    });
  }

  return nextCursor === undefined
    ? { rows, total: matches.length, coverage: "full" }
    : { rows, total: matches.length, coverage: "full", nextCursor };
}

const MOCK_QUERY_CURSOR_PREFIX = "mock-cursor:";

function encodeMockQueryCursor(
  sortFingerprint: string,
  position: { sortValues: unknown[]; id: string },
): string {
  return (
    MOCK_QUERY_CURSOR_PREFIX +
    JSON.stringify({
      k: sortFingerprint,
      s: position.sortValues.map((value) => (value === undefined ? null : value)),
      d: position.id,
    })
  );
}

function decodeMockQueryCursor(
  cursor: string,
  sortFingerprint: string,
): { sortValues: unknown[]; id: string } {
  let payload: { k?: unknown; s?: unknown; d?: unknown } | null = null;
  if (typeof cursor === "string" && cursor.startsWith(MOCK_QUERY_CURSOR_PREFIX)) {
    try {
      payload = JSON.parse(cursor.slice(MOCK_QUERY_CURSOR_PREFIX.length));
    } catch {
      payload = null;
    }
  }
  if (!payload || typeof payload.d !== "string" || !Array.isArray(payload.s)) {
    throw new Error("Query cursor is not valid: pass the nextCursor of a previous result unchanged.");
  }
  if (payload.k !== sortFingerprint) {
    throw new Error(
      "Query cursor belongs to a different sort order: a cursor only continues a query with the same sortBy.",
    );
  }
  return { sortValues: payload.s, id: payload.d };
}

/**
 * The fields the host's summary buffer holds for a document, by the rules
 * of MindooDB's `extractSummaryFields`: auto-include copies non-underscore
 * top-level scalars and scalar arrays up to `maxValueBytes` (JSON length,
 * default 1024), `include` adds any value by dot-path, `exclude` wins over
 * both, and `_attachments` is kept as a slim projection. Query rows only
 * carry these fields, so nested objects and long values are missing from
 * `fields` just like in Haven, and apps must `get` the document for them.
 */
function extractMockSummaryFields(
  data: Record<string, unknown>,
  setup: MindooDBAppSummarySetup | null | undefined,
): Record<string, unknown> {
  const autoInclude = setup?.autoInclude ?? true;
  const maxValueBytes = Math.max(0, setup?.maxValueBytes ?? 1024);
  const include = setup?.include ?? [];
  const exclude = setup?.exclude ?? [];
  const isExcluded = (path: string) =>
    exclude.some((excluded) => path === excluded || path.startsWith(`${excluded}.`));
  const isScalar = (value: unknown) =>
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean";
  const valueSize = (value: unknown) => {
    if (typeof value === "string") return value.length + 2;
    try {
      return JSON.stringify(value)?.length ?? 0;
    } catch {
      return Number.POSITIVE_INFINITY;
    }
  };

  const fields: Record<string, unknown> = {};
  if (autoInclude) {
    for (const [key, value] of Object.entries(data)) {
      if (key.startsWith("_") || key.endsWith("_encrypted") || key.endsWith("_encrypted_key")) {
        continue;
      }
      if (isExcluded(key)) continue;
      const includable = isScalar(value) || (Array.isArray(value) && value.every(isScalar));
      if (!includable || valueSize(value) > maxValueBytes) continue;
      fields[key] = structuredClone(value);
    }
  }
  for (const path of include) {
    if (isExcluded(path)) continue;
    const value = getFieldValue(data, path);
    if (value !== undefined) fields[path] = structuredClone(value);
  }
  if ((setup?.includeAttachments ?? true) && !isExcluded("_attachments")) {
    const attachments = data._attachments;
    if (Array.isArray(attachments) && attachments.length > 0) {
      fields._attachments = attachments
        .filter(
          (item): item is Record<string, unknown> => item !== null && typeof item === "object",
        )
        .map((item) => {
          const info: Record<string, unknown> = {};
          for (const key of ["attachmentId", "fileName", "size", "mimeType", "createdAt"]) {
            if (item[key] !== undefined) info[key] = item[key];
          }
          if (typeof item.extractedText === "string" && item.extractedText.length > 0) {
            info.hasExtractedText = true;
          }
          return info;
        });
    }
  }
  // Slim `_encryptFor` projection, as MindooDB's `projectRecipients`: who the
  // document is shared with and whether that entry is still active, without
  // the signing keys and fingerprints of the full entries.
  if ((setup?.includeRecipients ?? true) && !isExcluded("_encryptFor")) {
    const encryptFor = data._encryptFor;
    if (encryptFor && typeof encryptFor === "object" && !Array.isArray(encryptFor)) {
      const projected: Record<string, Record<string, unknown>> = {};
      for (const [id, entry] of Object.entries(encryptFor as Record<string, unknown>)) {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        const raw = entry as Record<string, unknown>;
        const info: Record<string, unknown> = { kind: raw.kind === "device" ? "device" : "user" };
        if (typeof raw.label === "string") info.label = raw.label;
        for (const key of ["addedAt", "removedAt"]) {
          if (typeof raw[key] === "number" && Number.isFinite(raw[key])) info[key] = raw[key];
        }
        projected[id] = info;
      }
      if (Object.keys(projected).length > 0) fields._encryptFor = projected;
    }
  }
  return fields;
}

/**
 * Summary fields as a document: explicitly included dot-paths
 * (`"meta.owner"`) are expanded into nested objects, as the host does
 * before projecting summary rows.
 */
function mockSummaryDocument(
  data: Record<string, unknown>,
  setup: MindooDBAppSummarySetup | null | undefined,
): Record<string, unknown> {
  const doc: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(extractMockSummaryFields(data, setup))) {
    const parts = key.split(".");
    let current = doc;
    for (const part of parts.slice(0, -1)) {
      const next = current[part];
      if (next !== null && typeof next === "object" && !Array.isArray(next)) {
        current = next as Record<string, unknown>;
      } else {
        const created: Record<string, unknown> = {};
        current[part] = created;
        current = created;
      }
    }
    current[parts[parts.length - 1]] = value;
  }
  return doc;
}

/**
 * Keeps a mock view navigator current like a host navigator: a write to
 * one of its databases marks it stale and fires `onDidUpdate` (coalesced,
 * after the write), and the next call rebuilds the view from the current
 * documents. Rebuilding resets the cursor position. The stats carry no
 * counts — the mock does not diff views.
 *
 * `filling` counts for a view opened `asIs`: it starts empty, and each step
 * brings the next documents.
 */
function createLiveMockViewNavigator(
  initial: MindooDBAppViewNavigator,
  rebuild: () => Promise<MindooDBAppViewNavigator | null>,
  subscribe: (onChange: () => void) => () => void,
  filling: MockViewFilling,
): MindooDBAppViewNavigator {
  let inner = initial;
  let stale = false;
  let pendingNotify: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<(stats: MindooDBAppViewUpdateStats) => void>();
  const unsubscribe = subscribe(() => {
    stale = true;
    if (pendingNotify) return;
    pendingNotify = setTimeout(() => {
      pendingNotify = null;
      for (const listener of listeners) listener({ addedCount: 0, removedCount: 0 });
    }, 0);
  });
  const current = async () => {
    if (stale) {
      stale = false;
      inner = (await rebuild()) ?? inner;
    }
    return inner;
  };
  return new Proxy({} as MindooDBAppViewNavigator, {
    get(_target, property) {
      if (property === "then") return undefined;
      if (property === "onDidUpdate") {
        return (listener: (stats: MindooDBAppViewUpdateStats) => void) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        };
      }
      if (property === "isComplete") return () => filling.isComplete();
      const changed = () => {
        stale = true;
        for (const listener of listeners) listener({ addedCount: 0, removedCount: 0 });
      };
      if (property === "updateView") {
        return async () => {
          const isBehind = !filling.isComplete();
          const update = filling.step();
          if (isBehind) changed();
          return update;
        };
      }
      if (property === "refresh") {
        return async (options?: MindooDBAppViewUpdateOptions) => {
          await filling.run(options, changed);
          return await (await current()).refresh();
        };
      }
      return async (...args: unknown[]) => {
        if (property === "dispose") {
          unsubscribe();
          listeners.clear();
          if (pendingNotify) clearTimeout(pendingNotify);
        }
        const navigator = await current();
        const member = (navigator as unknown as Record<PropertyKey, unknown>)[property];
        return typeof member === "function" ? member.apply(navigator, args) : member;
      };
    },
  });
}

/** So many documents a step of the mock's views has. */
const MOCK_VIEW_STEP = 100;

type MockViewFilling = {
  /** The view shows the first so many documents. */
  limit(): number;
  isComplete(): boolean;
  step(): MindooDBAppViewUpdate;
  /** Everything, with progress, until it is complete or stopped. */
  run(options: MindooDBAppViewUpdateOptions | undefined, changed?: () => void): Promise<void>;
};

function createMockViewFilling(count: () => number, source: string): MockViewFilling {
  let limit = 0;
  let isComplete = false;
  const step = (): MindooDBAppViewUpdate => {
    const total = count();
    limit = isComplete ? total : Math.min(total, limit + MOCK_VIEW_STEP);
    isComplete ||= limit === total;
    return { phase: "view", source, processed: limit, total, done: isComplete };
  };
  return {
    limit: () => (isComplete ? Infinity : limit),
    isComplete: () => isComplete,
    step,
    async run({ onProgress, signal } = {}, changed = () => {}) {
      const throwIfStopped = () => {
        if (signal?.aborted) throw new DOMException("The update of the view was stopped.", "AbortError");
      };
      throwIfStopped();
      let isOver = isComplete;
      if (isOver) onProgress?.(step());
      while (!isOver) {
        const update = step();
        isOver = update.done;
        changed();
        onProgress?.(update);
        if (isOver) break;
        // As in Haven, others get their turn between the steps.
        await new Promise((resolve) => setTimeout(resolve, 0));
        throwIfStopped();
      }
    },
  };
}

function projectMockFields(
  data: Record<string, unknown>,
  fields: string[] | undefined,
): Record<string, unknown> {
  return fields
    ? Object.fromEntries(fields.map((field) => [field, getFieldValue(data, field)]))
    : structuredClone(data);
}

function mockLastModified(document: MockStoredDocument): number {
  return document.updatedAt ? Date.parse(document.updatedAt) || 0 : 0;
}

/**
 * Nested lookups in the mock host.
 *
 * Mirrors the core engine closely enough that a test written against the
 * mock keeps passing against Haven: same join rules (exactly one parent
 * equality per slot), same cardinality behaviour, same error messages.
 */

/** Maximum include nesting the host allows, counting the query's own `include` as level 1. */
const MOCK_MAX_INCLUDE_DEPTH = 3;
/** Related rows per parent when a `"many"` slot does not set a limit. */
const MOCK_DEFAULT_INCLUDE_LIMIT = 200;

/** Looks another mocked database up by its logical id. */
type MockIncludeDatabaseResolver = (
  databaseId: string,
) => Map<string, MockStoredDocument> | undefined;

/** One parent row an include slot is hydrated for. */
type MockIncludeParent = {
  row: MindooDBAppQueryRow;
  docId: string;
  /** The parent's full document data — join keys are read here, not from the projected fields. */
  data: Record<string, unknown>;
};

/** What a join equality reads on one side. */
type MockJoinSide = { kind: "docId" } | { kind: "field"; path: string };

type MockJoinPlan = {
  child: MockJoinSide;
  parent: MockJoinSide;
  /** The conjuncts that do not mention the parent, applied while scanning. */
  residualFilter: MindooDBAppBooleanExpression | null;
};

function mockIncludeFilter(
  include: MindooDBAppQueryInclude,
): MindooDBAppBooleanExpression | undefined {
  return typeof include.filter === "string"
    ? parseMindooDBFormulaBooleanExpression(include.filter)
    : include.filter;
}

function flattenMockConjuncts(expression: MindooDBAppExpression): MindooDBAppExpression[] {
  return expression.kind === "operation" && expression.op === "and"
    ? expression.args.flatMap((arg) => flattenMockConjuncts(arg))
    : [expression];
}

/** Whether an expression reads anything from the parent row. */
function mockReferencesParent(expression: MindooDBAppExpression): boolean {
  if (expression.kind === "parent") {
    return true;
  }
  if (expression.kind === "operation") {
    return (
      expression.op === "parentDocId" ||
      expression.args.some((arg) => mockReferencesParent(arg))
    );
  }
  if (expression.kind === "if") {
    return [expression.condition, expression.whenTrue, expression.whenFalse].some((part) =>
      mockReferencesParent(part),
    );
  }
  if (expression.kind === "let") {
    return (
      Object.values(expression.bindings).some((value) => mockReferencesParent(value)) ||
      mockReferencesParent(expression.result)
    );
  }
  return false;
}

function mockChildJoinSide(expression: MindooDBAppExpression): MockJoinSide | null {
  if (expression.kind === "field") {
    return { kind: "field", path: expression.path };
  }
  if (expression.kind === "operation" && expression.op === "docId") {
    return { kind: "docId" };
  }
  return null;
}

function mockParentJoinSide(expression: MindooDBAppExpression): MockJoinSide | null {
  if (expression.kind === "parent") {
    return { kind: "field", path: expression.path };
  }
  if (expression.kind === "operation" && expression.op === "parentDocId") {
    return { kind: "docId" };
  }
  return null;
}

function combineMockConjuncts(
  conjuncts: MindooDBAppExpression[],
): MindooDBAppBooleanExpression | null {
  if (conjuncts.length === 0) {
    return null;
  }
  if (conjuncts.length === 1) {
    return conjuncts[0] as MindooDBAppBooleanExpression;
  }
  return {
    kind: "operation",
    op: "and",
    args: conjuncts,
  } as MindooDBAppBooleanExpression;
}

/** Reduces a slot to the one join equality the mock executes, plus the parent-free rest. */
function planMockInclude(
  label: string,
  include: MindooDBAppQueryInclude,
  filter: MindooDBAppBooleanExpression | undefined,
): MockJoinPlan {
  if (include.localKey !== undefined) {
    if (filter && mockReferencesParent(filter)) {
      throw new Error(
        `Include "${label}" combines localKey with a filter that also references the parent document. ` +
          "Use either localKey or a parent join condition, not both.",
      );
    }
    return {
      child: { kind: "docId" },
      parent: { kind: "field", path: include.localKey },
      residualFilter: filter ?? null,
    };
  }

  const conjuncts = flattenMockConjuncts(filter!);
  const parentConjuncts = conjuncts.filter((conjunct) => mockReferencesParent(conjunct));
  const parentFree = conjuncts.filter((conjunct) => !mockReferencesParent(conjunct));

  if (parentConjuncts.length === 0) {
    throw new Error(
      `Include "${label}" cannot be joined because it does not reference the parent document. ` +
        'Add the join condition v.eq(v.field("<child field>"), v.parentDocId()) (or use localKey).',
    );
  }
  if (parentConjuncts.length > 1) {
    throw new Error(
      `Include "${label}" cannot be joined because it references the parent document in ` +
        `${parentConjuncts.length} separate conditions. ` +
        "Exactly one parent equality can be used as the join key.",
    );
  }

  const join = parentConjuncts[0];
  if (join.kind !== "operation" || join.op !== "eq" || join.args.length !== 2) {
    throw new Error(
      `Include "${label}" cannot be joined because the condition referencing the parent is not an ` +
        `equality: ${formatMindooDBFormulaExpression(join)}. ` +
        'Only v.eq(v.field("<child field>"), v.parentDocId()) and friends can be used as the join key.',
    );
  }

  const [left, right] = join.args;
  const sides =
    mockJoinSides(left, right) ?? mockJoinSides(right, left) ?? null;
  if (!sides) {
    throw new Error(
      `Include "${label}" cannot be joined because the join equality compares ` +
        `${formatMindooDBFormulaExpression(join)}. ` +
        "One side must read the related document (v.field(...) or v.docId()), " +
        "the other the parent (v.parent(...) or v.parentDocId()).",
    );
  }
  return { ...sides, residualFilter: combineMockConjuncts(parentFree) };
}

function mockJoinSides(
  childCandidate: MindooDBAppExpression,
  parentCandidate: MindooDBAppExpression,
): Pick<MockJoinPlan, "child" | "parent"> | null {
  const child = mockChildJoinSide(childCandidate);
  const parent = mockParentJoinSide(parentCandidate);
  return child && parent ? { child, parent } : null;
}

/** A join value may be a list, in which case every element joins on its own. */
function mockJoinValues(value: unknown): unknown[] {
  if (value === undefined || value === null) {
    return [];
  }
  return (Array.isArray(value) ? value : [value]).filter(
    (item) => item !== undefined && item !== null,
  );
}

function validateMockInclude(
  slot: string,
  label: string,
  include: MindooDBAppQueryInclude,
  depth: number,
): void {
  if (slot.trim() === "") {
    throw new Error("Include slot names must not be empty.");
  }
  if (depth > MOCK_MAX_INCLUDE_DEPTH) {
    throw new Error(
      `Include "${label}" nests ${depth} levels deep, more than the maximum of ${MOCK_MAX_INCLUDE_DEPTH}.`,
    );
  }
  if (include.cardinality !== "one" && include.cardinality !== "many") {
    throw new Error(
      `Include "${label}" needs an explicit cardinality of "one" or "many" ` +
        `(got ${JSON.stringify(include.cardinality)}).`,
    );
  }
  if (include.localKey === undefined && include.filter === undefined) {
    throw new Error(
      `Include "${label}" needs a localKey or a filter to relate documents to the parent row.`,
    );
  }
  if (include.localKey !== undefined && include.localKey.trim() === "") {
    throw new Error(`Include "${label}" has an empty localKey.`);
  }
  if (include.cardinality === "one") {
    if (include.sortBy !== undefined) {
      throw new Error(
        `Include "${label}" has cardinality "one", which resolves to a single row — sortBy is meaningless there.`,
      );
    }
    if (include.limit !== undefined) {
      throw new Error(
        `Include "${label}" has cardinality "one", which resolves to a single row — limit is meaningless there.`,
      );
    }
  }
  if (include.limit !== undefined && (!Number.isFinite(include.limit) || include.limit < 0)) {
    throw new Error(`Include "${label}" has an invalid limit (${include.limit}).`);
  }
  for (const sortKey of include.sortBy ?? []) {
    if (sortKey.special === "textScore") {
      throw new Error(
        `Include "${label}" sorts by textScore, but includes have no text clause to score against.`,
      );
    }
    if (sortKey.special === "distance") {
      throw new Error(`Include "${label}" sorts by distance, but includes have no geo clause.`);
    }
    if (sortKey.special === "nearness") {
      throw new Error(
        `Include "${label}" sorts by nearness, but includes have no near clause to compare with.`,
      );
    }
  }
}

/** One related document that survived the scan of a slot. */
type MockIncludeCandidate = {
  docId: string;
  data: Record<string, unknown>;
  row: MindooDBAppQueryRow;
  sortValues: unknown[];
};

/**
 * Hydrates one level of include slots onto already-paged parent rows: one
 * scan of the target database per slot, never one query per parent row.
 */
function hydrateMockIncludes(params: {
  includes: Record<string, MindooDBAppQueryInclude>;
  parents: MockIncludeParent[];
  parentDatabaseId: string;
  parentDocuments: Map<string, MockStoredDocument>;
  resolveDatabase?: MockIncludeDatabaseResolver;
  depth: number;
  slotPath: string;
}): void {
  const { includes, parents, parentDocuments, resolveDatabase, depth, slotPath } = params;

  for (const [slot, include] of Object.entries(includes)) {
    const label = slotPath ? `${slotPath}.${slot}` : slot;
    validateMockInclude(slot, label, include, depth);

    const filter = mockIncludeFilter(include);
    const plan = planMockInclude(label, include, filter);

    const childDatabaseId = include.databaseId ?? params.parentDatabaseId;
    let childDocuments = parentDocuments;
    if (include.databaseId !== undefined) {
      const resolved = resolveDatabase?.(include.databaseId);
      if (!resolved) {
        throw new Error(
          `Include "${label}" refers to the database "${include.databaseId}", which this app is not mapped to.`,
        );
      }
      childDocuments = resolved;
    }

    if (parents.length === 0) {
      continue;
    }

    const parentsByKey = new Map<unknown, MockIncludeParent[]>();
    for (const parent of parents) {
      const parentValue =
        plan.parent.kind === "docId"
          ? parent.docId
          : getFieldValue(parent.data, plan.parent.path);
      for (const key of mockJoinValues(parentValue)) {
        const bucket = parentsByKey.get(key);
        if (bucket) {
          bucket.push(parent);
        } else {
          parentsByKey.set(key, [parent]);
        }
      }
    }

    const sortBy = include.sortBy ?? [];
    const childrenByKey = new Map<unknown, MockIncludeCandidate[]>();
    if (parentsByKey.size > 0) {
      for (const document of childDocuments.values()) {
        if (document.isDeleted || document.inaccessible) {
          continue;
        }
        const childValue =
          plan.child.kind === "docId"
            ? document.id
            : getFieldValue(document.data, plan.child.path);
        const matchedKeys = mockJoinValues(childValue).filter((key) => parentsByKey.has(key));
        if (matchedKeys.length === 0) {
          continue;
        }
        const context = {
          doc: document.data,
          values: {},
          origin: childDatabaseId,
          docId: document.id,
          variables: {},
        };
        if (
          plan.residualFilter &&
          !mockExpressionToBoolean(evaluateExpression(plan.residualFilter, context))
        ) {
          continue;
        }
        const candidate: MockIncludeCandidate = {
          docId: document.id,
          data: document.data,
          row: {
            docId: document.id,
            fields: projectMockFields(document.data, include.fields),
            lastModified: mockLastModified(document),
          },
          sortValues: sortBy.map((key) =>
            key.expression
              ? evaluateExpression(key.expression, context)
              : getFieldValue(document.data, key.field ?? ""),
          ),
        };
        for (const key of matchedKeys) {
          const bucket = childrenByKey.get(key);
          if (bucket) {
            bucket.push(candidate);
          } else {
            childrenByKey.set(key, [candidate]);
          }
        }
      }
    }

    const childParents = attachMockIncludeSlot(
      slot,
      label,
      include,
      plan,
      parents,
      childrenByKey,
      sortBy,
    );

    if (include.include && childParents.length > 0) {
      hydrateMockIncludes({
        includes: include.include,
        parents: childParents,
        parentDatabaseId: childDatabaseId,
        parentDocuments: childDocuments,
        resolveDatabase,
        depth: depth + 1,
        slotPath: label,
      });
    }
  }
}

/**
 * Writes the grouped children into `row.includes[slot]` and returns them as
 * the parent bindings of the next nesting level. Every attachment is its own
 * row object, so a nested slot of one parent never shows up on another.
 */
function attachMockIncludeSlot(
  slot: string,
  label: string,
  include: MindooDBAppQueryInclude,
  plan: MockJoinPlan,
  parents: MockIncludeParent[],
  childrenByKey: Map<unknown, MockIncludeCandidate[]>,
  sortBy: MindooDBAppQuerySortKey[],
): MockIncludeParent[] {
  const limit = include.limit ?? MOCK_DEFAULT_INCLUDE_LIMIT;
  const nextParents: MockIncludeParent[] = [];

  for (const parent of parents) {
    const parentValue =
      plan.parent.kind === "docId"
        ? parent.docId
        : getFieldValue(parent.data, plan.parent.path);
    const seen = new Set<string>();
    const matches: MockIncludeCandidate[] = [];
    for (const key of mockJoinValues(parentValue)) {
      for (const candidate of childrenByKey.get(key) ?? []) {
        if (seen.has(candidate.docId)) {
          continue;
        }
        seen.add(candidate.docId);
        matches.push(candidate);
      }
    }

    const slots: MindooDBAppQueryIncludeSlots = (parent.row.includes ??= {});

    if (include.cardinality === "one") {
      if (matches.length > 1) {
        const sample = matches.slice(0, 3).map((match) => match.docId).join(", ");
        throw new Error(
          `Include "${label}" has cardinality "one", but document "${parent.docId}" matched ` +
            `${matches.length} related documents (${sample}${matches.length > 3 ? ", …" : ""}). ` +
            'Use cardinality "many" if several matches are expected.',
        );
      }
      if (matches.length === 0) {
        slots[slot] = null;
        continue;
      }
      const match = matches[0];
      const row = structuredClone(match.row);
      slots[slot] = row;
      nextParents.push({ row, docId: match.docId, data: match.data });
      continue;
    }

    matches.sort((left, right) => {
      for (let i = 0; i < sortBy.length; i++) {
        const result = compareMockQueryValues(left.sortValues[i], right.sortValues[i]);
        if (result !== 0) {
          return sortBy[i].direction === "descending" ? -result : result;
        }
      }
      return left.docId.localeCompare(right.docId);
    });

    const rows: MindooDBAppQueryRow[] = [];
    for (const candidate of matches.slice(0, limit)) {
      const row = structuredClone(candidate.row);
      rows.push(row);
      nextParents.push({ row, docId: candidate.docId, data: candidate.data });
    }
    slots[slot] = rows;
  }

  return nextParents;
}

function createDefaultViewNavigator(): MindooDBAppViewNavigator {
  const definition: MindooDBAppViewDefinition = {
    title: "Mock View",
    columns: [],
  };
  let expansion: MindooDBAppViewNavigatorExpansionState = {
    expandAllByDefault: false,
    expandLevel: 0,
    entryKeys: [],
  };
  let selection: MindooDBAppViewNavigatorSelectionState = {
    selectAllByDefault: false,
    entryKeys: [],
  };
  const emptyPage: MindooDBAppViewNavigatorPageResult = {
    entries: [],
    nextPosition: null,
    hasMore: false,
  };
  let viewCursor: string | null = null;
  return {
    async getDefinition() {
      return definition;
    },
    async getViewCursor() {
      return viewCursor;
    },
    async refresh() {
      return viewCursor;
    },
    async updateView() {
      return { phase: "view", source: "", processed: 0, total: 0, done: true };
    },
    isComplete: () => true,
    onDidUpdate(_listener) {
      return () => {};
    },
    async getCurrentEntry() {
      return null;
    },
    async gotoFirst() {
      return false;
    },
    async gotoLast() {
      return false;
    },
    async gotoNext() {
      return false;
    },
    async gotoPrev() {
      return false;
    },
    async gotoNextSibling() {
      return false;
    },
    async gotoPrevSibling() {
      return false;
    },
    async gotoParent() {
      return false;
    },
    async gotoFirstChild() {
      return false;
    },
    async gotoLastChild() {
      return false;
    },
    async gotoPos(_position: string) {
      return false;
    },
    async getPos(_position: string) {
      return null;
    },
    async findCategoryEntryByParts(_parts: unknown[]) {
      return null;
    },
    async entriesForward(_options?: MindooDBAppViewNavigatorPageOptions) {
      return emptyPage;
    },
    async entriesBackward(_options?: MindooDBAppViewNavigatorPageOptions) {
      return emptyPage;
    },
    async gotoNextSelected() {
      return false;
    },
    async gotoPrevSelected() {
      return false;
    },
    async select(
      origin: string,
      docId: string,
      selectParentCategories = false,
    ) {
      const key = `${origin}:${docId}`;
      selection = {
        ...selection,
        entryKeys: Array.from(new Set([...selection.entryKeys, key])),
      };
      if (selectParentCategories) {
        selection = {
          ...selection,
          entryKeys: [...selection.entryKeys],
        };
      }
    },
    async deselect(origin: string, docId: string) {
      const key = `${origin}:${docId}`;
      selection = {
        ...selection,
        entryKeys: selection.entryKeys.filter((entry) => entry !== key),
      };
    },
    async selectAllEntries() {
      selection = {
        selectAllByDefault: true,
        entryKeys: [],
      };
    },
    async deselectAllEntries() {
      selection = {
        selectAllByDefault: false,
        entryKeys: [],
      };
    },
    async isSelected(origin: string, docId: string) {
      const key = `${origin}:${docId}`;
      return selection.selectAllByDefault
        ? !selection.entryKeys.includes(key)
        : selection.entryKeys.includes(key);
    },
    async getSelectionState() {
      return selection;
    },
    async setSelectionState(state: MindooDBAppViewNavigatorSelectionState) {
      selection = {
        selectAllByDefault: state.selectAllByDefault,
        entryKeys: [...state.entryKeys],
      };
    },
    async expand(origin: string, docId: string) {
      const key = `${origin}:${docId}`;
      expansion = {
        ...expansion,
        entryKeys: Array.from(new Set([...expansion.entryKeys, key])),
      };
    },
    async collapse(origin: string, docId: string) {
      const key = `${origin}:${docId}`;
      expansion = {
        ...expansion,
        entryKeys: expansion.entryKeys.filter((entry) => entry !== key),
      };
    },
    async expandAll() {
      expansion = {
        expandAllByDefault: true,
        expandLevel: expansion.expandLevel,
        entryKeys: [],
      };
    },
    async collapseAll() {
      expansion = {
        expandAllByDefault: false,
        expandLevel: 0,
        entryKeys: [],
      };
    },
    async expandToLevel(level: number) {
      expansion = {
        ...expansion,
        expandLevel: level,
      };
    },
    async isExpanded(_entryKey: string) {
      return expansion.expandAllByDefault;
    },
    async getExpansionState() {
      return expansion;
    },
    async setExpansionState(state: MindooDBAppViewNavigatorExpansionState) {
      expansion = {
        expandAllByDefault: state.expandAllByDefault,
        expandLevel: state.expandLevel,
        entryKeys: [...state.entryKeys],
      };
    },
    async childEntries(_entryKey: string, _descending?: boolean) {
      return [];
    },
    async childCategories(_entryKey: string, _descending?: boolean) {
      return [];
    },
    async childDocuments(_entryKey: string, _descending?: boolean) {
      return [];
    },
    async childCategoriesByKey(
      _entryKey: string,
      _key: unknown,
      _exact?: boolean,
      _descending?: boolean,
    ) {
      return [];
    },
    async childDocumentsByKey(
      _entryKey: string,
      _key: unknown,
      _exact?: boolean,
      _descending?: boolean,
    ) {
      return [];
    },
    async childCategoriesBetween(
      _entryKey: string,
      _range: MindooDBAppViewNavigatorRangeQuery,
    ) {
      return [];
    },
    async childDocumentsBetween(
      _entryKey: string,
      _range: MindooDBAppViewNavigatorRangeQuery,
    ) {
      return [];
    },
    async getSortedDocIds(
      _descending?: boolean,
    ): Promise<MindooDBAppScopedDocId[]> {
      return [];
    },
    async getSortedDocIdsScoped(
      _entryKey: string,
      _descending?: boolean,
    ): Promise<MindooDBAppScopedDocId[]> {
      return [];
    },
    async dispose() {},
  };
}

/**
 * The view every mocked database has of its siblings. Cross-database
 * `include` slots read their documents through `getDocuments`, and a write
 * anywhere refreshes every database's live queries because a joined row may
 * have changed.
 */
type MockDatabasePeers = {
  getDocuments: MockIncludeDatabaseResolver;
  refreshAllLiveQueries: () => void;
  /** Tells view navigators over `databaseId` that its documents changed. */
  documentsChanged: (databaseId: string) => void;
};

type MockDatabaseMethods = {
  documents?: Partial<MindooDBAppDocumentApi>;
  views?: Partial<MockViewApi>;
  attachments?: Partial<MindooDBAppAttachmentApi>;
  identity?: Partial<MindooDBAppIdentityApi>;
  timestamps?: Partial<MindooDBAppTimestampApi>;
  directory?: Partial<MindooDBAppDirectoryApi>;
  calendar?: Partial<MindooDBAppCalendarApi>;
  activity?: Partial<MindooDBAppActivityApi>;
};

/** `database.activity` of the mock host: serves the events a test seeded (`activity` in the database definition). */
function createMockActivity(events: readonly MindooDBAppActivityEvent[]): MindooDBAppActivityApi {
  const sorted = [...events].sort((a, b) => b.to - a.to || (a.id < b.id ? 1 : -1));
  return {
    async list(options = {}) {
      const limit = Math.max(1, Math.min(200, options.limit ?? 50));
      const matches = sorted.filter(
        (event) =>
          (options.subjectDocId === undefined || event.subjectDocId === options.subjectDocId)
          && (options.since === undefined || event.to >= options.since)
          && (options.includeOwn || !event.actor.isMe),
      );
      const start = options.cursor ? Number(options.cursor) || 0 : 0;
      const page = matches.slice(start, start + limit);
      return {
        events: structuredClone(page),
        nextCursor: start + limit < matches.length ? String(start + limit) : null,
      };
    },
    async getChange(ref) {
      const event = sorted.find((candidate) => candidate.id === ref);
      return event ? structuredClone(event) : null;
    },
  };
}

/** Lower-case hex SHA-256, or `null` where WebCrypto is unavailable. */
async function mockSha256Hex(value: string): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return null;
  }
  const digest = await subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/*
 * Document versions, mocked. The token is the sorted head list, like Haven's;
 * apps must not rely on that. Haven resolves a version against the signed
 * entry DAG; the mock resolves it against the Automerge change graph
 * (`automerge: true`) or, otherwise, the linear revision timeline.
 */
const MOCK_VERSION_PREFIX = "v1.";

function encodeMockDocumentVersion(heads: readonly string[]): string {
  return MOCK_VERSION_PREFIX + [...heads].sort().join(".");
}

function mockDocumentVersion(heads: readonly string[] | undefined): { version?: string } {
  return heads && heads.length > 0 ? { version: encodeMockDocumentVersion(heads) } : {};
}

function decodeMockDocumentVersion(version: unknown): string[] | null {
  if (typeof version !== "string" || !version.startsWith(MOCK_VERSION_PREFIX)) return null;
  const heads = version.slice(MOCK_VERSION_PREFIX.length).split(".").filter(Boolean);
  return heads.length > 0 ? heads : null;
}

/** One node of a mock document's change graph. */
interface MockVersionNode {
  id: string;
  deps: string[];
  timestamp: number;
  authorLabel?: string;
  actor?: string;
  isDeleted?: boolean;
  paths: () => string[];
}

function mockClosure(graph: Map<string, MockVersionNode>, heads: readonly string[]): Set<string> {
  const seen = new Set<string>();
  const stack = [...heads];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const dep of graph.get(id)?.deps ?? []) stack.push(dep);
  }
  return seen;
}

function mockVersionRelation(
  graph: Map<string, MockVersionNode>,
  a: readonly string[] | null,
  b: readonly string[] | null,
): MindooDBAppVersionRelation {
  if (!a || !b || ![...a, ...b].every((id) => graph.has(id))) return "unknown";
  const setA = new Set(a);
  if (setA.size === new Set(b).size && b.every((id) => setA.has(id))) return "equal";
  const closureA = mockClosure(graph, a);
  const closureB = mockClosure(graph, b);
  const aInB = a.every((id) => closureB.has(id));
  const bInA = b.every((id) => closureA.has(id));
  if (aInB && !bInA) return "before";
  if (bInA && !aInB) return "after";
  return aInB ? "equal" : "concurrent";
}

/** Readable field paths of Automerge patches: `chapters[].text`, like MindooDB's. */
function mockPatchPaths(patches: Array<{ action: string; path: Array<string | number> }>): string[] {
  const paths = new Set<string>();
  for (const patch of patches) {
    // A text edit names the character position; the field is what changed.
    const segments =
      (patch.action === "splice" || patch.action === "del") && typeof patch.path.at(-1) === "number"
        ? patch.path.slice(0, -1)
        : patch.path;
    let path = "";
    for (const segment of segments) {
      if (typeof segment === "number") path += "[]";
      else path += path ? `.${segment}` : segment;
    }
    if (path) paths.add(path);
  }
  return [...paths].sort();
}

/** Top-level fields that differ between two plain states (the linear mock). */
function mockChangedFields(
  before: Record<string, unknown> | undefined,
  after: Record<string, unknown> | undefined,
): string[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...keys]
    .filter((key) => JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]))
    .sort();
}

/** One stored state of a mock document. */
interface MockRevision {
  timestamp: number;
  data: Record<string, unknown>;
  heads?: string[];
  isDeleted: boolean;
  authorLabel?: string;
  attachments: MindooDBAppAttachmentInfo[];
}

function mockRevisionId(docId: string, index: number): string {
  return `${docId}@${index}`;
}

function mockRevisionIndex(docId: string, revisionId: string): number {
  const prefix = `${docId}@`;
  return revisionId.startsWith(prefix) ? Number(revisionId.slice(prefix.length)) : -1;
}

/** The tenant directory the mock databases answer `directory.*` from. */
interface MockDirectorySource {
  users: () => readonly string[];
  /** Names by lower-cased username. */
  names: () => ReadonlyMap<string, MindooDBAppDirectoryPerson>;
  gateways: () => MindooDBAppMailGateway[];
  addresses: (usernames: readonly string[]) => MindooDBAppMailAddresses[];
  /** Published busy times, for `calendar.freeBusy`. */
  freeBusy: () => readonly MockFreeBusyPerson[];
}

const EMPTY_DIRECTORY: MockDirectorySource = {
  users: () => [],
  names: () => new Map(),
  gateways: () => [],
  addresses: (usernames) => usernames.map((username) => ({ username, addresses: [] })),
  freeBusy: () => [],
};

/**
 * One database on its own, outside a mock session: Automerge-backed like Haven's,
 * with attachments in memory. Behind `mindoodb-app-sdk/memory` (createMemoryDatabase).
 */
export function createStandaloneMemoryDatabase(info: MindooDBAppDatabaseInfo): MindooDBAppDatabase {
  let created: ReturnType<typeof createDatabaseHandle> | null = null;
  const peers: MockDatabasePeers = {
    getDocuments: (databaseId) => (databaseId === info.id ? created?.documents : undefined),
    refreshAllLiveQueries: () => created?.notifyLiveQueries(),
    documentsChanged: () => {},
  };
  created = createDatabaseHandle(
    { info, automerge: true, methods: { attachments: createFamilyMemberAttachments() } },
    peers,
  );
  return created.handle;
}

function createDatabaseHandle(
  definition: MockMindooDBAppDatabaseDefinition,
  peers: MockDatabasePeers,
  directorySource: MockDirectorySource = EMPTY_DIRECTORY,
  localActor: string = MOCK_AUTOMERGE_LOCAL_ACTOR,
): {
  handle: MindooDBAppDatabase;
  listViewDocuments: () => EvaluatingViewDocument[];
  documents: Map<string, MockStoredDocument>;
  notifyLiveQueries: () => void;
  applyRemoteUpdate: MockApplyRemoteUpdate;
  /** The documents as they stood at `cutoff` (the latest revision before it), for time-travel handles. */
  seedsAt: (cutoff: number) => MockSeedDocument[];
  /** Filing stores of this database (`database.filing(store)`). */
  filing: MockFilingRegistry;
} {
  let createCounter = 0;
  let purgeRequestCounter = 0;
  let changeCounter = 0;
  // Synced replicas (own Automerge actor) must not hand out the same ids, as MindooDB's
  // random ids never do: tag them with the replica.
  const replicaTag = localActor === MOCK_AUTOMERGE_LOCAL_ACTOR ? "" : `-${localActor.slice(0, 6)}`;
  const defaultViewFactory = async () => createDefaultViewNavigator();
  const automergeMode = definition.automerge === true;
  // Changefeed position of every document: bumped on each write, so that in
  // Automerge mode `list({ cursor })` reports what changed after a cursor, as
  // MindooDB's changefeed does (each document once, at its latest change).
  let changeSequence = 0;
  const changedAt = new Map<string, number>();
  // Every write's resulting state per document, oldest first: what
  // listHistory / getAtTimestamp / getAtRevision read, as MindooDB keeps a
  // document's revisions.
  const revisions = new Map<string, MockRevision[]>();
  /** Deposit keys created in this mock database (`documents.createDepositKey`). */
  const mockDepositKeys: MindooDBAppDepositKey[] = [];
  const storedDocuments = new (class extends Map<string, MockStoredDocument> {
    override set(id: string, document: MockStoredDocument) {
      changedAt.set(id, ++changeSequence);
      const timeline = revisions.get(id) ?? [];
      const updatedAt = document.updatedAt ? Date.parse(document.updatedAt) : NaN;
      const previous = timeline[timeline.length - 1]?.timestamp ?? 0;
      timeline.push({
        // Strictly increasing, so a timestamp names one revision.
        timestamp: Math.max(Number.isFinite(updatedAt) ? updatedAt : Date.now(), previous + 1),
        data: structuredClone(document.data),
        heads: document.heads ? [...document.heads] : undefined,
        isDeleted: document.isDeleted,
        authorLabel: document.authorLabel,
        attachments: structuredClone(document.attachments ?? []),
      });
      revisions.set(id, timeline);
      return super.set(id, document);
    }
  })();

  function historicalDocument(
    docId: string,
    index: number,
    timestamp: number,
    revisionId?: string,
  ): MindooDBAppHistoricalDocument {
    const revision = index >= 0 ? revisions.get(docId)?.[index] : undefined;
    if (!revision) {
      return { id: docId, timestamp, state: "missing", data: null, attachments: [], ...(revisionId ? { revisionId } : {}) };
    }
    return {
      id: docId,
      revisionId: revisionId ?? mockRevisionId(docId, index),
      timestamp: revision.timestamp,
      heads: revision.heads ? [...revision.heads] : [],
      ...mockDocumentVersion(revision.heads),
      state: revision.isDeleted ? "deleted" : "exists",
      data: revision.isDeleted ? null : structuredClone(revision.data),
      attachments: structuredClone(revision.attachments),
    };
  }

  /**
   * The change graph of one document: Automerge changes when the document has
   * Automerge bytes, else one node per revision of the linear timeline.
   */
  function versionGraph(docId: string): {
    graph: Map<string, MockVersionNode>;
    order: string[];
    doc?: Automerge.Doc<Record<string, unknown>>;
  } {
    const graph = new Map<string, MockVersionNode>();
    const order: string[] = [];
    const stored = storedDocuments.get(docId);
    const timeline = revisions.get(docId) ?? [];
    if (stored?.automergeBinary) {
      const doc = Automerge.load<Record<string, unknown>>(stored.automergeBinary);
      for (const bytes of Automerge.getAllChanges(doc)) {
        const change = Automerge.decodeChange(bytes);
        // The revision that first showed the change: its author and save time.
        const revision = timeline.find((entry) => entry.heads?.includes(change.hash));
        graph.set(change.hash, {
          id: change.hash,
          deps: [...change.deps],
          timestamp: revision?.timestamp ?? change.time * 1000,
          authorLabel: revision?.authorLabel,
          actor: change.actor,
          paths: () => mockPatchPaths(Automerge.diff(doc, change.deps, [change.hash])),
        });
        order.push(change.hash);
      }
      return { graph, order, doc };
    }
    let previous: MockRevision | undefined;
    for (const revision of timeline) {
      const id = revision.heads?.length === 1 ? revision.heads[0]! : undefined;
      if (id && !graph.has(id)) {
        const before = previous;
        graph.set(id, {
          id,
          deps: before?.heads ? [...before.heads] : [],
          timestamp: revision.timestamp,
          authorLabel: revision.authorLabel,
          isDeleted: revision.isDeleted && before?.isDeleted !== true,
          paths: () => mockChangedFields(before?.data, revision.data),
        });
        order.push(id);
      }
      previous = revision;
    }
    return { graph, order };
  }

  function currentHeads(docId: string): string[] {
    return [...(storedDocuments.get(docId)?.heads ?? [])];
  }

  for (const seed of definition.documents ?? []) {
    const stored: MockStoredDocument = {
      id: seed.id,
      data: structuredClone(seed.data),
      heads: seed.heads ? [...seed.heads] : undefined,
      attachments: seed.attachments ? structuredClone(seed.attachments) : [],
      updatedAt: seed.updatedAt ?? new Date().toISOString(),
      isDeleted: seed.isDeleted ?? false,
      inaccessible: seed.inaccessible ?? false,
      decryptionKeyId: seed.decryptionKeyId,
      authorLabel: seed.authorLabel,
      createdAt: seed.createdAt,
    };
    if (automergeMode) {
      // Fixed actor and time: the same seed gives the same heads in every mock.
      persistMockAutomergeDocument(
        stored,
        createMockAutomergeDocument(seed.data, MOCK_AUTOMERGE_SEED_ACTOR, 0),
      );
    }
    storedDocuments.set(seed.id, stored);
  }

  type MockLiveQuerySubscription = {
    query?: MindooDBAppDocumentQuery;
    onResult: (result: MindooDBAppQueryResult) => void;
    lastResultJson: string;
  };
  const liveQuerySubscriptions = new Set<MockLiveQuerySubscription>();

  /**
   * Re-evaluates this database's live queries and pushes results whose
   * content actually changed — mirroring the host's fingerprint coalescing.
   */
  const refreshLiveQueries = () => {
    for (const subscription of liveQuerySubscriptions) {
      const result = runMockDocumentQuery(
        storedDocuments,
        definition.info.id,
        subscription.query,
        peers.getDocuments,
        summarySetup,
      );
      const resultJson = JSON.stringify(result);
      if (resultJson !== subscription.lastResultJson) {
        subscription.lastResultJson = resultJson;
        subscription.onResult(result);
      }
    }
  };

  /**
   * Called after every mutation. A write here can change a live query of
   * ANY database, because an `include` slot may join this one — so, like
   * the host, all of them are re-evaluated and only changed results push.
   */
  const notifyLiveQueries = () => {
    peers.refreshAllLiveQueries();
    peers.documentsChanged(definition.info.id);
  };

  function mockEncryptForMap(names: string[]): Record<string, { kind: "user" }> {
    const encryptFor: Record<string, { kind: "user" }> = {};
    for (const name of names) {
      const trimmed = name.trim();
      if (trimmed) {
        encryptFor[trimmed] = { kind: "user" };
      }
    }
    return encryptFor;
  }

  function persistEncryptFor(
    docId: string,
    nextEncryptFor: Record<string, { kind: "user"; removedAt?: number }>,
  ) {
    const existing = storedDocuments.get(docId);
    if (!existing || existing.isDeleted) {
      throw new Error(`Recipient mutators require an existing document (${docId})`);
    }
    const raw = existing.data._encryptFor;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error("Recipient mutators require a document created with `recipients`");
    }
    const updatedAt = new Date().toISOString();
    if (automergeMode) {
      return writeAutomergeDocument(
        docId,
        existing,
        Automerge.change(loadMockAutomergeDocument(existing, localActor), (target) => {
          target._encryptFor = hydrateMockAutomergeValues(nextEncryptFor);
        }),
      );
    }
    const updated = {
      id: docId,
      data: { ...existing.data, _encryptFor: nextEncryptFor },
      heads: [`mock-head-${++changeCounter}`],
      attachments: existing.attachments
        ? structuredClone(existing.attachments)
        : [],
      updatedAt,
    };
    storedDocuments.set(docId, {
      ...updated,
      data: structuredClone(updated.data),
      attachments: updated.attachments
        ? structuredClone(updated.attachments)
        : [],
      isDeleted: false,
      automergeBinary: undefined,
      decryptionKeyId: existing.decryptionKeyId,
    });
    notifyLiveQueries();
    return updated;
  }

  /**
   * Stores `automergeDoc` as the new state of `docId` (automerge mode),
   * notifies live queries and returns the document as `update` does.
   */
  function writeAutomergeDocument(
    docId: string,
    existing: MockStoredDocument | undefined,
    automergeDoc: Automerge.Doc<Record<string, unknown>>,
  ): MindooDBAppDocument {
    const stored: MockStoredDocument = {
      ...(existing ?? {}),
      id: docId,
      data: {},
      attachments: existing?.attachments ? structuredClone(existing.attachments) : [],
      updatedAt: new Date().toISOString(),
      isDeleted: false,
      decryptionKeyId: existing?.decryptionKeyId ?? "default",
    };
    persistMockAutomergeDocument(stored, automergeDoc);
    storedDocuments.set(docId, stored);
    notifyLiveQueries();
    return {
      id: docId,
      data: structuredClone(stored.data),
      heads: [...(stored.heads ?? [])],
      attachments: structuredClone(stored.attachments ?? []),
      updatedAt: stored.updatedAt,
      ...mockDecryptionKeyId(stored),
      ...mockDocumentVersion(stored.heads),
    };
  }

  const defaultDocuments: MindooDBAppDocumentApi = {
    async aggregate(request: MindooDBAppAggregateRequest) {
      const { rows, total } = runMockDocumentQuery(
        storedDocuments,
        definition.info.id,
        { filter: request.filter, text: request.text, idPrefix: request.idPrefix, limit: Number.MAX_SAFE_INTEGER },
        peers.getDocuments,
        summarySetup,
      );
      return runMockAggregate(rows, total, request);
    },
    async query<TIncludes extends MindooDBAppQueryIncludeSlots>(
      query?: MindooDBAppDocumentQuery,
    ) {
      return runMockDocumentQuery(
        storedDocuments,
        definition.info.id,
        query,
        peers.getDocuments,
        summarySetup,
      ) as MindooDBAppQueryResult<TIncludes>;
    },
    async liveQuery<TIncludes extends MindooDBAppQueryIncludeSlots>(
      query: MindooDBAppDocumentQuery,
      onResult: (result: MindooDBAppQueryResult<TIncludes>) => void,
    ): Promise<MindooDBAppLiveQuerySubscription> {
      const initial = runMockDocumentQuery(
        storedDocuments,
        definition.info.id,
        query,
        peers.getDocuments,
        summarySetup,
      );
      const subscription: MockLiveQuerySubscription = {
        query,
        onResult: onResult as (result: MindooDBAppQueryResult) => void,
        lastResultJson: JSON.stringify(initial),
      };
      liveQuerySubscriptions.add(subscription);
      onResult(initial as MindooDBAppQueryResult<TIncludes>);
      return {
        refresh: async () => {
          if (!liveQuerySubscriptions.has(subscription)) {
            return;
          }
          const result = runMockDocumentQuery(
            storedDocuments,
            definition.info.id,
            query,
            peers.getDocuments,
            summarySetup,
          );
          subscription.lastResultJson = JSON.stringify(result);
          onResult(result as MindooDBAppQueryResult<TIncludes>);
        },
        dispose: async () => {
          liveQuerySubscriptions.delete(subscription);
        },
      };
    },
    async list(
      query?: MindooDBAppDocumentListQuery,
    ): Promise<MindooDBAppDocumentListResult> {
      const status = query?.status ?? "existing";
      const skip = Math.max(0, query?.skip ?? 0);
      const limit = Math.max(1, query?.limit ?? 50);
      const offset = decodeMockListCursor(query?.cursor) + skip;
      const metadataOnly = query?.metadataOnly ?? false;

      const idPrefix = query?.idPrefix;
      const after = automergeMode ? decodeMockListCursor(query?.cursor) : 0;
      const items = Array.from(storedDocuments.values())
        .filter((document) => !automergeMode || (changedAt.get(document.id) ?? 0) > after)
        .filter((document) => !document.inaccessible)
        .filter((document) =>
          status === "all"
            ? true
            : status === "deleted"
              ? document.isDeleted
              : !document.isDeleted,
        )
        .filter((document) => matchesMockIdPrefix(document.id, idPrefix))
        .filter((document) =>
          metadataOnly ? true : matchesDocumentFilter(document, query?.filter),
        )
        .sort((left, right) =>
          automergeMode
            ? (changedAt.get(left.id) ?? 0) - (changedAt.get(right.id) ?? 0)
            : left.id.localeCompare(right.id),
        );
      const pageStart = automergeMode ? skip : offset;
      const pageDocuments = items.slice(pageStart, pageStart + limit);
      const page = pageDocuments.map((document) => {
        if (metadataOnly) {
          return {
            id: document.id,
            isDeleted: document.isDeleted,
          };
        }
        const projectedData = query?.fields
          ? Object.fromEntries(
              query.fields.map((field) => [
                field,
                getFieldValue(document.data, field),
              ]),
            )
          : document.data;
        return {
          id: document.id,
          data: projectedData,
          attachmentCount: document.attachments?.length ?? 0,
          updatedAt: document.updatedAt,
          isDeleted: status !== "existing" ? document.isDeleted : undefined,
        };
      });
      if (automergeMode) {
        // Changefeed: the cursor is the change position of the last row
        // returned; null when nothing changed after the given cursor.
        const last = pageDocuments[pageDocuments.length - 1];
        return {
          items: page,
          nextCursor: last ? String(changedAt.get(last.id) ?? after) : null,
        };
      }
      const nextCursor =
        offset + page.length < items.length
          ? String(offset + page.length)
          : null;
      return {
        items: page,
        nextCursor,
      };
    },
    async getHeadCursor(): Promise<MindooDBAppDocumentHeadCursorResult> {
      return {
        cursor: String(automergeMode ? changeSequence : storedDocuments.size),
      };
    },
    async listInaccessible(
      query?: MindooDBAppInaccessibleDocumentListQuery,
    ): Promise<MindooDBAppInaccessibleDocumentListResult> {
      const idPrefix = query?.idPrefix;
      const items = Array.from(storedDocuments.values())
        .filter((document) => document.inaccessible)
        .filter((document) => matchesMockIdPrefix(document.id, idPrefix))
        .sort((left, right) => left.id.localeCompare(right.id))
        .map((document) => ({
          id: document.id,
          createdAt: document.createdAt ?? document.updatedAt ?? new Date(0).toISOString(),
          decryptionKeyId: document.decryptionKeyId ?? "sealed",
          authorLabel: document.authorLabel,
        }));
      return { items };
    },
    async get(_docId: string): Promise<MindooDBAppDocument | null> {
      const document = storedDocuments.get(_docId);
      if (!document || document.isDeleted || document.inaccessible) {
        return null;
      }
      return {
        id: document.id,
        data: structuredClone(document.data),
        heads: document.heads ? [...document.heads] : undefined,
        attachments: document.attachments
          ? structuredClone(document.attachments)
          : [],
        updatedAt: document.updatedAt,
        ...mockDecryptionKeyId(document),
        ...mockDocumentVersion(document.heads),
      };
    },
    async getRichText(docId, path, _options) {
      const document = storedDocuments.get(docId);
      if (!document || document.isDeleted) {
        throw new Error(`Document ${docId} was not found.`);
      }
      return {
        path: [...path],
        heads: document.heads ? [...document.heads] : undefined,
        spans: automergeMode
          ? readMockAutomergeRichText(document, path)
          : structuredClone(readRichTextSpansAtPath(document.data, path)),
      };
    },
    // Mock cursors store the index they were created at and do not follow
    // later edits; Haven's Automerge-backed cursors do.
    async getTextCursors(docId, path, positions, options) {
      const document = storedDocuments.get(docId);
      if (!document || document.isDeleted) {
        throw new Error(`Document ${docId} was not found.`);
      }
      const text = readMockCursorText(document.data, path);
      return {
        path: [...path],
        heads: options?.heads ? [...options.heads] : [...(document.heads ?? [])],
        cursors: positions.map((position) => {
          if (position === "start") return `${MOCK_CURSOR_PREFIX}0`;
          if (position === "end") return `${MOCK_CURSOR_PREFIX}end`;
          if (typeof position !== "number" || !Number.isFinite(position)) {
            throw new Error('Text cursor positions must be numbers, "start" or "end"');
          }
          return `${MOCK_CURSOR_PREFIX}${Math.max(0, Math.min(Math.trunc(position), text.length))}`;
        }),
      };
    },
    async resolveTextCursors(docId, path, cursors, options) {
      const document = storedDocuments.get(docId);
      if (!document || document.isDeleted) {
        throw new Error(`Document ${docId} was not found.`);
      }
      const text = readMockCursorText(document.data, path);
      return {
        path: [...path],
        heads: options?.heads ? [...options.heads] : [...(document.heads ?? [])],
        positions: cursors.map((cursor) => {
          if (typeof cursor !== "string" || !cursor.startsWith(MOCK_CURSOR_PREFIX)) {
            throw new Error(`Unknown text cursor ${String(cursor)}`);
          }
          const raw = cursor.slice(MOCK_CURSOR_PREFIX.length);
          return raw === "end" ? text.length : Math.min(Number(raw), text.length);
        }),
      };
    },
    async getAutomergeSnapshot(docId, _options) {
      const document = storedDocuments.get(docId);
      if (!document || document.isDeleted) {
        throw new Error(`Document ${docId} was not found.`);
      }
      const automergeDoc = loadMockAutomergeDocument(document);
      return {
        binary: Automerge.save(automergeDoc),
        heads: Automerge.getHeads(automergeDoc),
      };
    },
    async applyAutomergeChanges(docId, patch) {
      const document = storedDocuments.get(docId);
      if (!document || document.isDeleted) {
        throw new Error(`Document ${docId} was not found.`);
      }
      const currentDoc = loadMockAutomergeDocument(document);
      const [mergedDoc] = Automerge.applyChanges(
        currentDoc,
        patch.changes.map((change) => new Uint8Array(change)),
      );
      persistMockAutomergeDocument(document, mergedDoc);
      document.updatedAt = new Date().toISOString();
      // Like every other write: live queries over this document see the change
      // (Word chunk watches rely on it to pick up edits made elsewhere).
      notifyLiveQueries();
      const mergedHeads = document.heads ? [...document.heads] : [];
      let changesSince:
        | {
            sinceHeads: string[];
            changes: Uint8Array[];
          }
        | undefined;
      if (patch.replicaHeads?.length) {
        const missingChanges = Automerge.getChangesSince(
          mergedDoc,
          patch.replicaHeads as Automerge.Heads,
        );
        changesSince = {
          sinceHeads: [...patch.replicaHeads],
          changes: missingChanges.map((change) => cloneBytes(new Uint8Array(change))),
        };
      }
      return {
        document: {
          id: document.id,
          data: structuredClone(document.data),
          heads: mergedHeads,
          attachments: document.attachments
            ? structuredClone(document.attachments)
            : [],
          updatedAt: document.updatedAt,
          ...mockDecryptionKeyId(document),
        ...mockDocumentVersion(document.heads),
        },
        heads: mergedHeads,
        changesSince,
      };
    },
    async applyAutomergeChangesBatch(items) {
      const results = [];
      for (const item of items) {
        results.push(await this.applyAutomergeChanges(item.docId, item.patch));
      }
      return results;
    },
    async create(input) {
      // Honor caller-provided ids: when `input.id` is present and a document
      // already exists, return the existing document (mirrors MindooDB's
      // idempotent create). Otherwise create a new document with the supplied
      // id, falling back to a generated `doc-<counter>` id when none is given.
      // `idPrefix` mirrors the host's generated-id semantics with a
      // deterministic, sortable 22-char suffix.
      if (input.id !== undefined && input.idPrefix !== undefined) {
        throw new Error("documents.create: id and idPrefix are mutually exclusive");
      }
      // Mirrors the host's validation; the mock has no store-entry granularity,
      // so the flag is otherwise a no-op here.
      if (input.assumeUniqueId && input.id === undefined) {
        throw new Error("documents.create: assumeUniqueId requires a caller-provided id");
      }
      const callerId =
        typeof input.id === "string" && input.id.length > 0 ? input.id : null;
      if (callerId) {
        const existing = storedDocuments.get(callerId);
        if (existing) {
          if (existing.isDeleted) {
            existing.isDeleted = false;
            existing.updatedAt = new Date().toISOString();
            if (!automergeMode) {
              existing.heads = [`mock-head-${++changeCounter}`];
            }
            // Re-store it so the changefeed reports the undelete.
            storedDocuments.set(callerId, existing);
            notifyLiveQueries();
          }
          return {
            id: existing.id,
            data: structuredClone(existing.data),
            heads: existing.heads ? [...existing.heads] : undefined,
            attachments: existing.attachments
              ? structuredClone(existing.attachments)
              : [],
            updatedAt: existing.updatedAt,
            ...mockDecryptionKeyId(existing),
            ...mockDocumentVersion(existing.heads),
          };
        }
      }
      let id: string;
      if (callerId) {
        id = callerId;
      } else if (typeof input.idPrefix === "string" && input.idPrefix.length > 0) {
        createCounter += 1;
        id = `${input.idPrefix}_${String(createCounter).padStart(22, "0")}${replicaTag}`;
      } else {
        createCounter += 1;
        id = `doc-${createCounter}${replicaTag}`;
      }
      const createdAt = new Date().toISOString();
      if (
        Array.isArray(input.recipients) &&
        input.recipientOptions?.includeSelf === false &&
        input.recipients.every((name) => name.trim().length === 0)
      ) {
        throw new Error(
          "recipients: [] with includeSelf: false would produce a document nobody can read",
        );
      }
      const encryptFor = Array.isArray(input.recipients)
        ? { _encryptFor: mockEncryptForMap(input.recipients) }
        : {};
      if (input.groupKeyDocId !== undefined) {
        // Like MindooDB: the group document must be a sealed document of this
        // database. The mock does not model membership, so every caller "is" one.
        if (input.recipients !== undefined || input.decryptionKeyId !== undefined) {
          throw new Error("groupKeyDocId is mutually exclusive with recipients and decryptionKeyId");
        }
        const group = storedDocuments.get(input.groupKeyDocId);
        if (!group || group.isDeleted || !group.data._encryptFor) {
          throw new Error(
            `group document "${input.groupKeyDocId}" does not exist in this database or was not created with recipients`,
          );
        }
      }
      const createKeyId =
        input.groupKeyDocId !== undefined ? `$sealed:${input.groupKeyDocId}` : input.decryptionKeyId ?? "default";
      if (automergeMode) {
        const stored: MockStoredDocument = {
          id,
          data: {},
          attachments: [],
          updatedAt: createdAt,
          isDeleted: false,
          decryptionKeyId: createKeyId,
        };
        persistMockAutomergeDocument(
          stored,
          createMockAutomergeDocument(
            { ...(input.set ?? {}), ...encryptFor },
            localActor,
          ),
        );
        storedDocuments.set(id, stored);
        notifyLiveQueries();
        return {
          id,
          data: structuredClone(stored.data),
          heads: [...(stored.heads ?? [])],
          attachments: [],
          updatedAt: createdAt,
          ...mockDecryptionKeyId(stored),
      ...mockDocumentVersion(stored.heads),
        };
      }
      const created = {
        id,
        data: {
          ...(readMockTypedValues(input.set ?? {}) as Record<string, unknown>),
          ...encryptFor,
        },
        heads: [`mock-head-${++changeCounter}`],
        attachments: [],
        updatedAt: createdAt,
      };
      const stored: MockStoredDocument = {
        ...created,
        data: structuredClone(created.data),
        attachments: [],
        isDeleted: false,
        decryptionKeyId: createKeyId,
      };
      storedDocuments.set(created.id, stored);
      notifyLiveQueries();
      return {
        ...created,
        ...mockDecryptionKeyId(stored),
      ...mockDocumentVersion(stored.heads),
      };
    },
    async createMany(inputs) {
      // Mirrors the host's bulk semantics: sequential creates over the same
      // idempotent logic, returning only the ids in input order.
      const ids: string[] = [];
      for (const input of inputs) {
        const created = await defaultDocuments.create(input);
        ids.push(created.id);
      }
      return { ids };
    },
    async update(docId, patch) {
      const updatedAt = new Date().toISOString();
      const existing = storedDocuments.get(docId);
      if (automergeMode) {
        const current = existing?.automergeBinary
          ? loadMockAutomergeDocument(existing, localActor)
          : createMockAutomergeDocument(existing?.data ?? {}, localActor);
        return writeAutomergeDocument(docId, existing, applyMockAutomergeUpdate(current, patch));
      }
      const updated = {
        id: docId,
        data: applyDocumentUpdatePatch(existing?.data ?? {}, patch),
        heads: [`mock-head-${++changeCounter}`],
        attachments: existing?.attachments
          ? structuredClone(existing.attachments)
          : [],
        updatedAt,
      };
      const stored: MockStoredDocument = {
        ...updated,
        data: structuredClone(updated.data),
        attachments: updated.attachments
          ? structuredClone(updated.attachments)
          : [],
        isDeleted: false,
        automergeBinary: undefined,
        decryptionKeyId: existing?.decryptionKeyId ?? "default",
      };
      storedDocuments.set(docId, stored);
      notifyLiveQueries();
      return { ...updated, ...mockDecryptionKeyId(stored), ...mockDocumentVersion(stored.heads) };
    },
    async updateMany(updates) {
      // Mirrors the host: missing, deleted and unreadable documents are skipped.
      const changed = new Set<string>();
      const skipped = new Set<string>();
      for (const { docId, patch } of updates) {
        const existing = storedDocuments.get(docId);
        if (!existing || existing.isDeleted || existing.inaccessible) {
          skipped.add(docId);
          continue;
        }
        await defaultDocuments.update(docId, patch);
        changed.add(docId);
      }
      return { changed: [...changed], skipped: [...skipped] };
    },
    async addRecipients(docId, recipients, options) {
      const existing = storedDocuments.get(docId);
      const current =
        existing?.data._encryptFor &&
        typeof existing.data._encryptFor === "object" &&
        !Array.isArray(existing.data._encryptFor)
          ? { ...(existing.data._encryptFor as Record<string, { kind: "user"; removedAt?: number; historyFrom?: number }>) }
          : null;
      if (!current) {
        throw new Error("Recipient mutators require a document created with `recipients`");
      }
      for (const name of recipients) {
        const trimmed = name.trim();
        if (!trimmed) {
          continue;
        }
        const key = Object.keys(current).find(
          (entry) => entry.trim().toLowerCase() === trimmed.toLowerCase(),
        );
        if (key) {
          delete current[key].removedAt;
        } else {
          // The mock keeps no key generations: `historyFrom` only marks the
          // reader, as the host does (there it is the first epoch they hold).
          current[trimmed] =
            options?.history === "none" ? { kind: "user", historyFrom: 2 } : { kind: "user" };
        }
      }
      return persistEncryptFor(docId, current);
    },
    async revealHistory(docId, recipients) {
      const existing = storedDocuments.get(docId);
      const current =
        existing?.data._encryptFor &&
        typeof existing.data._encryptFor === "object" &&
        !Array.isArray(existing.data._encryptFor)
          ? structuredClone(existing.data._encryptFor as Record<string, { kind: "user"; historyFrom?: number }>)
          : null;
      if (!current) {
        throw new Error("Recipient mutators require a document created with `recipients`");
      }
      const reveal = new Set(recipients.map((name) => name.trim().toLowerCase()).filter(Boolean));
      for (const key of Object.keys(current)) {
        if (reveal.has(key.trim().toLowerCase())) delete current[key].historyFrom;
      }
      return persistEncryptFor(docId, current);
    },
    async removeRecipients(docId, recipients) {
      const existing = storedDocuments.get(docId);
      const current =
        existing?.data._encryptFor &&
        typeof existing.data._encryptFor === "object" &&
        !Array.isArray(existing.data._encryptFor)
          ? { ...(existing.data._encryptFor as Record<string, { kind: "user"; removedAt?: number }>) }
          : {};
      const drop = new Set(
        recipients.map((name) => name.trim().toLowerCase()).filter(Boolean),
      );
      for (const key of Object.keys(current)) {
        if (drop.has(key.trim().toLowerCase())) {
          delete current[key];
        }
      }
      return persistEncryptFor(docId, current);
    },
    async setRecipients(docId, recipients, options) {
      if (options?.includeSelf === false && recipients.every((name) => name.trim().length === 0)) {
        throw new Error(
          "recipients: [] with includeSelf: false would produce a document nobody can read",
        );
      }
      return persistEncryptFor(docId, mockEncryptForMap(recipients));
    },
    async createDepositKey(groupDocId: string) {
      const group = storedDocuments.get(groupDocId);
      if (!group || group.isDeleted || !group.data._encryptFor) {
        throw new Error(`group document "${groupDocId}" does not exist in this database or was not created with recipients`);
      }
      // A fake key pair: the mock seals nothing, depositors only need a stable public half.
      const fingerprint = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join(":");
      const info = {
        docId: `dkey_${fingerprint.replace(/:/g, "")}`,
        groupDocId,
        publicKeyPem: `-----BEGIN PUBLIC KEY-----\nMOCK${fingerprint.replace(/:/g, "")}\n-----END PUBLIC KEY-----`,
        fingerprint,
        createdAt: Date.now(),
      };
      mockDepositKeys.push(info);
      return { ...info };
    },
    async listDepositKeys(groupDocId?: string) {
      return mockDepositKeys
        .filter((key) => !groupDocId || key.groupDocId === groupDocId)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((key) => ({ ...key }));
    },
    async delete(_docId: string) {
      const existing = storedDocuments.get(_docId);
      if (existing) {
        storedDocuments.set(_docId, {
          ...existing,
          isDeleted: true,
          updatedAt: new Date().toISOString(),
        });
        notifyLiveQueries();
      }
      return { ok: true as const };
    },
    async deleteMany(docIds: string[]) {
      // Mirrors the host's idempotent bulk semantics: missing or
      // already-deleted documents are skipped.
      for (const docId of docIds) {
        await defaultDocuments.delete(docId);
      }
      return { ok: true as const };
    },
    async requestPurge(docIds: string[]) {
      // Mirrors the host: personal databases only, deleted documents only. The
      // mock has no server, so the documents go right away (Haven removes them
      // once the server accepted the request).
      if (definition.personal !== true) {
        throw mockBridgeError(
          "not-personal-database",
          `Purge requests are only for personal databases, not ${definition.info.id}`,
        );
      }
      const ids = [...new Set(docIds.filter((id) => typeof id === "string" && id.length > 0))];
      if (ids.length === 0) {
        throw mockBridgeError("invalid-argument", "No document ids to purge");
      }
      for (const id of ids) {
        if (storedDocuments.get(id)?.isDeleted !== true) {
          throw mockBridgeError("not-deleted", `Document ${id} is not deleted; delete it before purging`);
        }
      }
      for (const id of ids) {
        storedDocuments.delete(id);
        revisions.delete(id);
        changedAt.delete(id);
      }
      notifyLiveQueries();
      purgeRequestCounter += 1;
      return { ok: true as const, requestId: `purgereq_${String(purgeRequestCounter).padStart(22, "0")}` };
    },
    async undelete(_docId: string) {
      const existing = storedDocuments.get(_docId);
      if (existing) {
        storedDocuments.set(_docId, {
          ...existing,
          isDeleted: false,
          heads: automergeMode ? existing.heads : [`mock-head-${++changeCounter}`],
          updatedAt: new Date().toISOString(),
        });
        notifyLiveQueries();
      }
      return { ok: true as const };
    },
    async undeleteMany(docIds) {
      const changed: string[] = [];
      const skipped: string[] = [];
      for (const docId of new Set(docIds)) {
        const existing = storedDocuments.get(docId);
        if (!existing?.isDeleted || existing.inaccessible) {
          skipped.push(docId);
          continue;
        }
        await defaultDocuments.undelete(docId);
        changed.push(docId);
      }
      return { changed, skipped };
    },
    async canCreate(): Promise<MindooDBAppAccessDecision> {
      return { allowed: true, reason: "allowed (test host)", tier: "tier1" };
    },
    async canChange(_docId: string): Promise<MindooDBAppAccessDecision> {
      return { allowed: true, reason: "allowed (test host)", tier: "tier1" };
    },
    async canDelete(_docId: string): Promise<MindooDBAppAccessDecision> {
      return { allowed: true, reason: "allowed (test host)", tier: "tier1" };
    },
    async canUndelete(_docId: string): Promise<MindooDBAppAccessDecision> {
      return { allowed: true, reason: "allowed (test host)", tier: "tier1" };
    },
    async getDefaultCreateKeyId(): Promise<string> {
      return "default";
    },
    async listCreateKeys(): Promise<MindooDBAppCreateKeyInfo[]> {
      return [{ keyId: "default", isDefault: true }];
    },
    async listHistory(
      docId: string,
    ): Promise<MindooDBAppDocumentHistoryEntry[]> {
      const timeline = revisions.get(docId) ?? [];
      return timeline
        .map((revision, index) => ({
          revisionId: mockRevisionId(docId, index),
          timestamp: revision.timestamp,
          ...(revision.heads ? { heads: [...revision.heads] } : {}),
          ...mockDocumentVersion(revision.heads),
          publicKey: revision.authorLabel ?? "mock-user",
          ...(revision.authorLabel ? { identityLabel: revision.authorLabel } : {}),
          isDeleted: revision.isDeleted,
          isCurrent: index === timeline.length - 1,
          ...(index > 0 ? { dependencyIds: [mockRevisionId(docId, index - 1)] } : {}),
        }))
        .reverse();
    },
    async getAtTimestamp(
      docId: string,
      timestamp: number,
    ): Promise<MindooDBAppHistoricalDocument> {
      const timeline = revisions.get(docId) ?? [];
      let index = -1;
      timeline.forEach((revision, position) => {
        if (revision.timestamp <= timestamp) index = position;
      });
      return historicalDocument(docId, index, timestamp);
    },
    async getAtRevision(
      docId: string,
      revisionId: string,
      revisionOptions?: { phase?: "before" | "after" },
    ): Promise<MindooDBAppHistoricalDocument> {
      const index = mockRevisionIndex(docId, revisionId);
      return historicalDocument(docId, revisionOptions?.phase === "before" ? index - 1 : index, Date.now(), revisionId);
    },
    async getAtHeads(
      docId: string,
      _headIds: string[],
    ): Promise<MindooDBAppHistoricalDocument> {
      return {
        id: docId,
        timestamp: Date.now(),
        heads: [],
        state: "missing",
        data: null,
        attachments: [],
      };
    },
    async getAtVersion(docId: string, version: string): Promise<MindooDBAppHistoricalDocument> {
      const heads = decodeMockDocumentVersion(version);
      const missing: MindooDBAppHistoricalDocument = {
        id: docId,
        timestamp: Date.now(),
        heads: [],
        state: "missing",
        data: null,
        attachments: [],
      };
      if (!heads) return missing;
      const { graph, doc } = versionGraph(docId);
      if (!heads.every((id) => graph.has(id))) return missing;
      // A saved revision with exactly these heads also knows deletion and attachments.
      const timeline = revisions.get(docId) ?? [];
      const wanted = encodeMockDocumentVersion(heads);
      for (let index = timeline.length - 1; index >= 0; index -= 1) {
        const revisionHeads = timeline[index]!.heads;
        if (revisionHeads?.length && encodeMockDocumentVersion(revisionHeads) === wanted) {
          return historicalDocument(docId, index, timeline[index]!.timestamp);
        }
      }
      if (!doc) return missing;
      const newest = Math.max(...heads.map((id) => graph.get(id)!.timestamp));
      return {
        id: docId,
        timestamp: newest,
        heads: [...heads],
        version: wanted,
        state: "exists",
        data: projectMockAutomergeValue(Automerge.view(doc, heads)) as Record<string, unknown>,
        attachments: [],
      };
    },
    async compareVersions(docId: string, a: string, b?: string): Promise<MindooDBAppVersionRelation> {
      const { graph } = versionGraph(docId);
      const headsB = b === undefined ? currentHeads(docId) : decodeMockDocumentVersion(b);
      return mockVersionRelation(graph, decodeMockDocumentVersion(a), headsB && headsB.length > 0 ? headsB : null);
    },
    async changesSince(
      docId: string,
      version: string,
      changeOptions?: { details?: boolean },
    ): Promise<MindooDBAppVersionChanges> {
      const { graph, order } = versionGraph(docId);
      const current = currentHeads(docId);
      const since = decodeMockDocumentVersion(version);
      const relation = mockVersionRelation(graph, since, current.length > 0 ? current : null);
      const result: MindooDBAppVersionChanges = {
        currentVersion: encodeMockDocumentVersion(current),
        relation,
        changes: [],
      };
      if (!since || relation === "unknown" || relation === "equal") return result;
      const known = mockClosure(graph, since);
      const reachable = mockClosure(graph, current);
      for (const id of order) {
        if (known.has(id) || !reachable.has(id)) continue;
        const node = graph.get(id)!;
        const ancestors = mockClosure(graph, [id]);
        const change: MindooDBAppVersionChange = {
          revisionId: id,
          timestamp: node.timestamp,
          publicKey: node.authorLabel ?? node.actor ?? "mock-user",
          ...(node.authorLabel ? { identityLabel: node.authorLabel } : {}),
          concurrent: !since.every((head) => ancestors.has(head)),
          ...(node.isDeleted ? { isDeleted: true } : {}),
          ...(changeOptions?.details ? { paths: node.paths() } : {}),
        };
        result.changes.push(change);
      }
      return result;
    },
    async listVerification(): Promise<MindooDBAppRevisionVerification[]> {
      return [];
    },
  };

  /**
   * Signing, mocked.
   *
   * The signature is deterministic filler, not Ed25519 — a test host has no
   * identity key, and pretending otherwise would let a test "verify" something
   * that never held. Supply `methods.identity` when a test needs real bytes.
   *
   * The render-digest check *is* real, because that is the branch apps get
   * wrong: an app whose preview and statement disagree must see the same
   * refusal here that Haven would give it.
   */
  const defaultIdentity: MindooDBAppIdentityApi = {
    async signStatement(input) {
      if (input.preview.svg != null && input.preview.renderDigest != null) {
        const actual = await mockSha256Hex(input.preview.svg);
        if (actual != null && actual !== input.preview.renderDigest) {
          return { ok: false, reason: "render-mismatch" };
        }
      }
      return {
        ok: true,
        signature: `mock-signature-${input.statement.byteLength}`,
        publicKey: MOCK_SIGNING_PUBLIC_KEY_PEM,
        fingerprint: "0".repeat(64),
        domain: input.domain,
        signedAt: Date.now(),
      };
    },
  };

  /**
   * Timestamping, mocked. The token is not a parseable `TimeStampResp`; a test
   * that verifies tokens should use a recorded fixture instead.
   */
  const defaultTimestamps: MindooDBAppTimestampApi = {
    async rfc3161(input) {
      return {
        token: `mock-timestamp-token-${input.digest.byteLength}`,
        providerId: input.providerId ?? "mock",
        providerName: "Mock TSA (test host)",
        transport: "direct",
        genTime: Date.now(),
        rootInPublicTrustStores: false,
      };
    },
    async listProviders() {
      return [
        {
          id: "mock",
          name: "Mock TSA (test host)",
          qualified: false,
          rootInPublicTrustStores: false,
          browserReachable: true,
        },
      ];
    },
  };

  const defaultDirectory: MindooDBAppDirectoryApi = {
    async excerpt(publicKeys) {
      return publicKeys.map((signingPublicKey) => ({
        signingPublicKey,
        fingerprint: "0".repeat(64),
        status: "unknown" as const,
      }));
    },
    listUsers: (async (options?: MindooDBAppListUsersOptions) =>
      options
        ? pageUsers(directorySource.users(), options)
        : [...directorySource.users()]) as MindooDBAppDirectoryApi["listUsers"],
    // Names from `directoryPeople`; without them like a host whose directory has no names entered.
    async lookupUsers(usernames) {
      const names = directorySource.names();
      return usernames.map((username) => ({ ...names.get(username.toLowerCase()), username }));
    },
    async searchUsers(options) {
      const names = directorySource.names();
      const people = directorySource
        .users()
        .map((username) => ({ ...names.get(username.toLowerCase()), username }));
      return searchDirectoryPeople(people, options);
    },
    async mailGateways() {
      return directorySource.gateways();
    },
    async mailAddressesFor(usernames) {
      return directorySource.addresses(usernames);
    },
  };

  // From the `freeBusy` option: everyone else is "unknown", like a member who never published.
  const defaultCalendar: MindooDBAppCalendarApi = {
    async freeBusy(request) {
      return answerFreeBusyFromMock(directorySource.freeBusy(), request);
    },
    async colleagueEvents(request) {
      return answerColleagueEventsFromMock(directorySource.freeBusy(), request);
    },
    async sharedCalendars() {
      return answerSharedCalendarsFromMock(directorySource.freeBusy());
    },
  };

  // Like a host without group keys: apps keep sealing per document; delegations live in memory.
  const mockDelegations = new Map<string, MindooDBAppMailDelegation>();
  /** Secured links of the mock host (in memory; no tickets, no server). */
  const mockSecureLinks = new Map<string, MindooDBAppSecureLink>();
  const mockSecret = () => "K7Q29X";
  const createMockSecureLink = (
    kind: "message" | "files",
    accountId: string,
    subject: string,
    input: { expiresAt: string; uses: "once" | "multi"; secret: { kind: "generated" | "shared" | "password"; value?: string; hint?: string } },
  ): MindooDBAppSecureLinkCreated => {
    const id = `mock${mockSecureLinks.size + 1}${Date.now().toString(36)}`;
    const url = `https://haven-ext.mindoodb.com/${kind === "message" ? "read" : "upload"}#v1.mock-${id}`;
    const link: MindooDBAppSecureLink = {
      id,
      kind,
      accountId,
      subject,
      url,
      createdAt: new Date().toISOString(),
      expiresAt: input.expiresAt,
      uses: input.uses,
      secretKind: input.secret.kind,
      ...(input.secret.hint ? { hint: input.secret.hint } : {}),
      revoked: false,
      expired: false,
      status: { signIns: 0, deliveries: 0, failedAttempts: 0, locked: false },
    };
    mockSecureLinks.set(id, link);
    return {
      link: structuredClone(link),
      url,
      secret: input.secret.kind === "generated" ? mockSecret() : String(input.secret.value ?? ""),
    };
  };
  /** Guest folders of the mock host (in memory; no tickets, no server). */
  const mockGuestFolders = new Map<string, { folder: MindooDBAppGuestFolder; content: MindooDBAppGuestFolderContent }>();
  const defaultGuestFolders: MindooDBAppGuestFolderApi = {
    async policy() {
      return { enabled: true, maxLifetimeDays: 365, maxBytes: 50 * 1024 * 1024 };
    },
    async create(input) {
      if (!/^[a-z0-9]{1,40}$/.test(input.folderId)) throw new Error("folderId must be 1 to 40 lowercase letters and digits.");
      if (mockGuestFolders.has(input.folderId)) throw new Error(`Guest folder ${input.folderId} exists already.`);
      const ticket = `mock${input.folderId}`;
      const folder: MindooDBAppGuestFolder = {
        folderId: input.folderId,
        displayName: input.displayName,
        url: `https://haven-ext.mindoodb.com/folder#v1.mock-${input.folderId}`,
        createdAt: new Date().toISOString(),
        createdBy: "mock-user",
        expiresAt: input.expiresAt,
        secretKind: input.secret.kind,
        ...(input.secret.hint ? { hint: input.secret.hint } : {}),
        revoked: false,
        expired: false,
        ...(input.upload === false ? {} : { uploadPrefix: `memo_t${ticket}` }),
        status: { signIns: 0, deliveries: 0, failedAttempts: 0, locked: false },
      };
      mockGuestFolders.set(input.folderId, { folder, content: { fields: structuredClone(input.fields), attachments: input.attachments ?? [] } });
      return { folder: structuredClone(folder), url: folder.url, secret: input.secret.kind === "generated" ? mockSecret() : String(input.secret.value ?? "") };
    },
    async update(folderId, content) {
      const entry = mockGuestFolders.get(folderId);
      if (!entry) throw new Error(`Guest folder ${folderId} was not found.`);
      entry.content = { fields: structuredClone(content.fields), attachments: content.attachments ?? [] };
    },
    async list() {
      return [...mockGuestFolders.values()].reverse().map((entry) => structuredClone(entry.folder));
    },
    async revoke(folderId) {
      const entry = mockGuestFolders.get(folderId);
      if (entry) entry.folder.revoked = true;
    },
    async setSecret(folderId, secret) {
      const entry = mockGuestFolders.get(folderId);
      if (!entry) throw new Error(`Guest folder ${folderId} was not found.`);
      entry.folder.secretKind = secret.kind;
      if (entry.folder.status) entry.folder.status = { ...entry.folder.status, locked: false, failedAttempts: 0 };
      return { secret: secret.kind === "generated" ? mockSecret() : String(secret.value ?? "") };
    },
    async setTeam() {},
  };
  const defaultMail: MindooDBAppMailApi = {
    async groups() {
      return { supported: false };
    },
    async delegations() {
      return [...mockDelegations.values()].map((entry) => structuredClone(entry));
    },
    async setDelegation(request) {
      const key = request.username.toLowerCase();
      const entry = mockDelegations.get(key) ?? { grant: `grant_${key}`, username: request.username, rights: {}, accounts: {} };
      const prefixes = { mail: "mmail_", calendar: "mcal_", contacts: "mcon_" } as const;
      for (const [kind, right] of Object.entries(request.rights) as Array<[keyof typeof prefixes, string | null]>) {
        const account = (entry.accounts[request.accountId] ??= {});
        if (right) {
          account[kind] = right as "read" | "edit";
          entry.rights[prefixes[kind]] = entry.rights[prefixes[kind]] === "edit" ? "edit" : right;
        } else {
          delete account[kind];
          if (!Object.values(entry.accounts).some((a) => a[kind])) delete entry.rights[prefixes[kind]];
        }
      }
      if (request.send === true) entry.rights.mmailout_ = "send";
      if (request.send === false) delete entry.rights.mmailout_;
      if (Object.keys(entry.rights).length === 0) mockDelegations.delete(key);
      else mockDelegations.set(key, entry);
    },
    async sharedWithMe() {
      return [];
    },
    async teams() {
      return [];
    },
    async secureLinkPolicy() {
      return { enabled: true, maxLifetimeDays: 90, maxBytes: 25 * 1024 * 1024 };
    },
    async createSecureMessage(input) {
      return createMockSecureLink("message", input.accountId, input.draft.subject, input);
    },
    async requestFiles(input) {
      return createMockSecureLink("files", input.accountId, input.subject ?? "", input);
    },
    async secureLinks() {
      return [...mockSecureLinks.values()].reverse().map((link) => structuredClone(link));
    },
    async revokeSecureLink(id) {
      const link = mockSecureLinks.get(id);
      if (link) link.revoked = true;
    },
    async setSecureLinkSecret(id, secret) {
      const link = mockSecureLinks.get(id);
      if (!link) throw new Error(`Secure link ${id} was not found.`);
      link.secretKind = secret.kind;
      if (link.status) link.status = { ...link.status, locked: false, failedAttempts: 0 };
      return { secret: secret.kind === "generated" ? mockSecret() : String(secret.value ?? "") };
    },
  };

  const defaultViews: MockViewApi = {
    async create(_input: MindooDBAppCreateViewNavigatorInput) {
      return await defaultViewFactory();
    },
    async open(_viewId: string) {
      return await defaultViewFactory();
    },
  };

  const defaultAttachments: MindooDBAppAttachmentApi = {
    // Pins see the attachments the database really lists (memory store or app override).
    ...createMockAttachmentPins({
      storage: () => definition.info.attachmentStorage,
      list: (docId) => databaseHandle.attachments.list(docId),
    }),
    async list(
      _docId: string,
      _options?: { timestamp?: number; revisionId?: string },
    ) {
      return [];
    },
    async remove(_docId: string, _attachmentName: string) {
      return { ok: true as const };
    },
    async openReadStream(
      _docId: string,
      _attachmentName: string,
      _options?: { timestamp?: number; revisionId?: string },
    ) {
      return createDefaultReadableAttachmentStream();
    },
    async openWriteStream(
      _docId: string,
      _attachmentName: string,
      _contentType?: string,
    ) {
      return createDefaultWritableAttachmentStream();
    },
    async scan(_docId: string, options) {
      return {
        ok: true,
        attachment: {
          attachmentId: "scan-attachment-1",
          fileName: options?.defaultFileName ?? "scan.jpg",
          mimeType: options?.mimeType ?? "image/jpeg",
          size: 0,
        },
      };
    },
    async preparePreviewSession(
      _docId: string,
      _attachmentName: string,
      _options?: { timestamp?: number; revisionId?: string },
    ) {
      return {
        sessionId: "preview-session-1",
        previewUrl: "about:blank",
      };
    },
    async openPreview(
      _docId: string,
      _attachmentName: string,
      _options?: { timestamp?: number; revisionId?: string },
    ) {
      return { ok: true as const };
    },
    // The mock session replaces this with one that records the send (`mock.apps.sent()`).
    async sendToApp() {
      return { status: "unavailable" as const, message: "This mock database is not part of a session." };
    },
    async extractText(input) {
      const format = input.format ?? "markdown";
      const text = new TextDecoder("utf-8", { fatal: false }).decode(input.bytes);
      return {
        text,
        handled: true,
        format,
        engine: "mock-utf-8",
      };
    },
  };

  const methods: MockDatabaseMethods = definition.methods ?? {};
  let fulltextSetup: MindooDBAppFulltextSetup | null =
    definition.fulltextSetup ?? null;
  let extractionSetup: MindooDBAppExtractionSetup | null =
    definition.extractionSetup ?? null;
  let summarySetup: MindooDBAppSummarySetup | null =
    definition.summarySetup ?? null;

  const filing = new MockFilingRegistry(
    definition.info.id,
    () => peers.documentsChanged(definition.info.id),
    (databaseId, docId) => {
      const document = peers.getDocuments(databaseId)?.get(docId);
      if (!document?.isDeleted || document.inaccessible) return null;
      const at = document.updatedAt ? Date.parse(document.updatedAt) : NaN;
      return Number.isFinite(at) ? at : 0;
    },
  );
  const databaseHandle: MindooDBAppDatabase = {
    filing: (store: string) => filing.api(store),
    async info() {
      return {
        ...definition.info,
        capabilities: [...definition.info.capabilities],
      };
    },
    documents: withValidatedCreateIds({
      ...defaultDocuments,
      ...methods.documents,
    }),
    attachments: {
      ...defaultAttachments,
      ...methods.attachments,
    },
    identity: {
      ...defaultIdentity,
      ...methods.identity,
    },
    timestamps: {
      ...defaultTimestamps,
      ...methods.timestamps,
    },
    directory: {
      ...defaultDirectory,
      ...methods.directory,
    },
    calendar: {
      ...defaultCalendar,
      ...methods.calendar,
    },
    activity: {
      ...createMockActivity(definition.activity ?? []),
      ...methods.activity,
    },
    mail: {
      ...defaultMail,
      ...(methods as { mail?: Partial<MindooDBAppMailApi> }).mail,
    },
    guestFolders: {
      ...defaultGuestFolders,
      ...(methods as { guestFolders?: Partial<MindooDBAppGuestFolderApi> }).guestFolders,
    },
    async getFulltextSetup() {
      return fulltextSetup === null ? null : { ...fulltextSetup };
    },
    async setFulltextSetup(config) {
      fulltextSetup = config === null ? null : { ...config };
    },
    async getExtractionSetup() {
      return extractionSetup === null ? null : { ...extractionSetup };
    },
    async setExtractionSetup(config) {
      extractionSetup = config === null ? null : { ...config };
    },
    async getSummarySetup() {
      return summarySetup === null ? null : structuredClone(summarySetup);
    },
    async setSummarySetup(config) {
      summarySetup = config === null ? null : structuredClone(config);
    },
  };

  return {
    handle: databaseHandle,
    filing,
    listViewDocuments: () =>
      Array.from(storedDocuments.values())
        .filter((document) => !document.isDeleted && !document.inaccessible)
        .map((document) => ({
          origin: definition.info.id,
          docId: document.id,
          data: structuredClone(document.data),
          createdAt: document.updatedAt ?? null,
        })),
    documents: storedDocuments,
    notifyLiveQueries: refreshLiveQueries,
    seedsAt(cutoff) {
      const seeds: MockSeedDocument[] = [];
      for (const [id, timeline] of revisions) {
        const stored = storedDocuments.get(id);
        if (stored?.inaccessible) continue;
        let revision: MockRevision | undefined;
        for (const entry of timeline) if (entry.timestamp < cutoff) revision = entry;
        if (!revision || revision.isDeleted) continue;
        seeds.push({
          id,
          data: structuredClone(revision.data),
          updatedAt: new Date(revision.timestamp).toISOString(),
          ...(revision.authorLabel ? { authorLabel: revision.authorLabel } : {}),
          ...(revision.heads ? { heads: [...revision.heads] } : {}),
          attachments: structuredClone(revision.attachments),
        });
      }
      return seeds;
    },
    async applyRemoteUpdate(docId, input, options) {
      const existing = storedDocuments.get(docId);
      if (!existing || existing.isDeleted) {
        throw new Error(`Document ${docId} was not found.`);
      }
      if (!automergeMode || !existing.automergeBinary) {
        // Plain JSON mock: no history to merge with, so this is a normal update.
        return await defaultDocuments.update(docId, input);
      }
      const current = loadMockAutomergeDocument(existing, localActor);
      // The device's copy already stands at `json.baseHeads` (plus its own earlier
      // changes), so the JSON patch applies to that state as a plain change.
      const remote = applyMockAutomergeUpdate(
        forkMockAutomergeDocument(
          current,
          input.json?.baseHeads,
          options?.actor ?? MOCK_AUTOMERGE_REMOTE_ACTOR,
        ),
        input.json ? { ...input, json: { ...input.json, baseHeads: undefined } } : input,
      );
      return writeAutomergeDocument(docId, existing, Automerge.merge(current, remote));
    },
  };
}

type MockSessionState = {
  /** Opens (or reuses) a read-only handle of `databaseId` as of `cutoff`; returns its binding id. */
  openSnapshot: (databaseId: string, cutoff: number) => string;
  getLaunchContext: () => MindooDBAppLaunchContext;
  setLaunchContext: (
    patch?: Partial<MindooDBAppLaunchContext>,
  ) => MindooDBAppLaunchContext;
  listDatabaseInfos: () => MindooDBAppDatabaseInfo[];
  setDatabases: (definitions: MockMindooDBAppDatabaseDefinition[]) => void;
  listFamily: (family: string) => MindooDBAppFamilyDatabase[];
  openFamily: (family: string, memberId: string) => MindooDBAppFamilyDatabase;
  subscribeFamily: (family: string, memberId: string) => MindooDBAppFamilyDatabase;
  unsubscribeFamily: (family: string, memberId: string, removeLocalCopy: boolean) => void;
  onFamilyChange: (listener: (change: MindooDBAppFamilyChange) => void) => () => void;
  setCapabilities: (databaseId: string, capabilities: MindooDBAppCapability[]) => void;
  setEnforceCapabilities: (enforce: boolean) => void;
  getEnforceCapabilities: () => boolean;
  setDirectoryUsers: (users: readonly string[]) => void;
  getDirectoryUsers: () => string[];
  setDirectoryPeople: (people: readonly MindooDBAppDirectoryPerson[]) => void;
  setMailGateways: (configs: readonly MindooDBAppMailGatewayConfig[]) => void;
  setFreeBusy: (people: readonly MockFreeBusyPerson[]) => void;
  /** Document stores by database id, for `syncMockReplicas`. */
  replicaStores: () => Map<string, Map<string, MockStoredDocument>>;
  /** After a sync wrote into a store: live queries refresh as after any write. */
  notifyReplicaChange: (databaseId: string) => void;
  getDatabase: (databaseId: string) => MindooDBAppDatabase;
  applyRemoteUpdate: (
    databaseId: string,
    docId: string,
    input: MindooDBAppUpdateDocumentInput,
    options?: MockRemoteUpdateOptions,
  ) => Promise<MindooDBAppDocument>;
  getLicensedProducts: () => string[];
  getMediaGateway: () => MindooDBAppMediaGateway | null;
  getEventGateway: () => MindooDBAppEventGateway | null;
  getDevice: () => MindooDBAppDeviceInfo;
  proposedApps: MindooDBAppProposeAppInput[];
  requestedDatabases: MindooDBAppRequestDatabasesInput[];
  openedSettings: MindooDBAppOpenSettingsInput[];
  keyCalls: Array<{ method: "status" | "create"; keyId: string }>;
  openedHavenViews: MindooDBAppHavenView[];
  createViewNavigator: (
    input: MindooDBAppCreateViewNavigatorInput,
  ) => Promise<MindooDBAppViewNavigator>;
  queryAcross: MindooDBAppSession["queryAcross"];
  openViewNavigator: (
    viewId: string,
    options?: MindooDBAppViewNavigatorOpenOptions,
  ) => Promise<MindooDBAppViewNavigator>;
  bridge: MindooDBAppBridge;
  session: MindooDBAppSession;
  emitThemeChange: (theme: MindooDBAppHostTheme) => void;
  emitViewportChange: (viewport: MindooDBAppViewport) => void;
  isEdgeToEdge: () => boolean;
  getFloatingRequest: () => MindooDBAppFloatingInput | null;
  setFloatingShown: (floating: boolean) => void;
  emitDocumentsReverted: (event: MindooDBAppDocumentsRevertedEvent) => void;
  emitUiPreferencesChange: (uiPreferences: MindooDBAppUiPreferences) => void;
  emitLocaleChange: (locale: string) => void;
  emitBeforeClose: () => Promise<void>;
  setHostFocused: (focused: boolean) => void;
  resolveDrag: (result: MindooDBAppDragStartResult) => void;
  getDragProfile: () => MindooDBAppDragProfile | null;
  emitIncomingContent: (input: MockIncomingContentInput) => Promise<MindooDBAppIncomingResult>;
  listReminders: () => MindooDBAppReminder[];
  setLocalFilesState: (state: MindooDBAppLocalFilesState) => void;
  setLocalFilesAvailable: (bytes: number | null) => void;
  listLocalFiles: () => MindooDBAppLocalFileInfo[];
  getAccountRequests: () => MindooDBAppAccountRequestInput[];
  getAccountGrants: () => Record<string, MindooDBAppAccountScope[]>;
  emitReminderOpened: (id: string, action?: "open" | "done") => Promise<void>;
  emitActionInvoked: (id: string, text?: string) => Promise<void>;
  runBackgroundTask: (kind: string, timeoutMs?: number) => Promise<{ ok: boolean; error?: string }>;
  links: ReturnType<typeof createMockLinks>;
  sendApps: ReturnType<typeof createMockSendApps>;
  shelf: ReturnType<typeof createMockShelf>;
  clipboard: ReturnType<typeof createMockClipboard>;
  menusController: MockMenusController;
  live: ReturnType<typeof createMockLive>;
  guests: ReturnType<typeof createMockGuests>;
  transfer: ReturnType<typeof createMockTransfer>;
  ink: ReturnType<typeof createMockInk>;
  getPdfSignRequests: () => MindooDBAppPdfSignInput[];
  setPdfSignOutcome: (outcome: MockPdfSignOutcome) => void;
  getShareRequests: () => MockShareRequest[];
  setShareOutcome: (outcome: MockShareOutcome) => void;
  getPrintRequests: () => MindooDBAppShareFilePayload[];
  setPrintOutcome: (outcome: MockPrintOutcome) => void;
  embedHost: ReturnType<typeof createMockEmbedHost>;
};

/**
 * What the mock answers to `session.pdf.sign`: `"signed"` (default) returns the
 * bytes unchanged with a mock signer, as if the user signed — a test host has
 * no certificate, and a fake signature would let a test "verify" something that
 * never held. The other values answer `ok: false` with that reason.
 */
export type MockPdfSignOutcome = "signed" | "declined" | "unsupported" | "invalid";

/** What the mock answers to `session.files.share`: `"share"` (default) as if the user shared. */
export type MockShareOutcome = "share" | "download" | "cancelled" | "unsupported";

/** What the mock answers to `session.files.print`: `"unsupported"` (default, like a browser) or as if printed. */
export type MockPrintOutcome = "printed" | "cancelled" | "unsupported";

/** One `session.files.share` call the mock received. */
export interface MockShareRequest {
  files: MindooDBAppShareFilePayload[];
  title?: string;
}

const MOCK_PDF_SIGNER = Object.freeze({
  commonName: "Test Signer",
  subject: "CN=Test Signer, O=MindooDB test host",
  issuerCommonName: "Test Signer",
  validFrom: "2026-01-01T00:00:00.000Z",
  validTo: "2036-01-01T00:00:00.000Z",
  fingerprintSha256: "0".repeat(64),
  selfSigned: true,
});

function createMockSessionState(
  options: CreateMockMindooDBAppSessionOptions = {},
): MockSessionState {
  let launchContext = createDefaultLaunchContext(options.launchContext);
  // Resolved lazily: the database handles are built further down.
  const embedHost = createMockEmbedHost(
    options,
    (databaseId) => {
      const database = databaseHandles.get(databaseId);
      if (!database) {
        throw new Error(`Unknown test database: ${databaseId}`);
      }
      return database;
    },
    () => [...databaseHandles.keys()],
  );
  const themeListeners = new Set<(theme: MindooDBAppHostTheme) => void>();
  let incomingHandler: MindooDBAppIncomingContentHandler | null = null;
  const mockReminders = new Map<string, MindooDBAppReminder>();
  const mockSendApps = createMockSendApps();
  const mockShelf = createMockShelf();
  const mockClipboard = createMockClipboard();
  const mockLinks = createMockLinks({
    appId: () => launchContext.appId,
    tenantId: () => launchContext.tenantId,
    hasDatabase: (databaseId) => databaseInfos.some((info) => info.id === databaseId),
  });
  const mockLive = createMockLive({
    username: () => launchContext.user.username,
    tenantId: () => launchContext.tenantId,
    requireLive: (databaseId) => requireCapability(databaseId, "live"),
  });
  const mockGuests = createMockGuests({
    requireLive: (databaseId) => requireCapability(databaseId, "live"),
  });
  const mockTransfer = createMockTransfer({
    username: () => launchContext.user.username,
    tenantId: () => launchContext.tenantId,
  });
  const mockLocalFiles = createMockLocalFiles(options.localFiles);
  const mockInk = createMockInk(options.ink);
  const mockMediaGateway: MindooDBAppMediaGateway | null = options.mediaGateway ?? null;
  const mockEventGateway: MindooDBAppEventGateway | null = options.eventGateway ?? null;
  const mockDevice: MindooDBAppDeviceInfo = options.device ?? {
    id: "mock-device",
    label: "Test device",
    platform: "browser",
  };
  const mockAccounts = new Map((options.accounts ?? []).map((account) => [account.id, account]));
  const accountGrants = new Map<string, MindooDBAppAccountScope[]>();
  const accountRequests: MindooDBAppAccountRequestInput[] = [];
  function grantedMockAccount(accountId: string): MockMailAccount {
    const account = mockAccounts.get(accountId);
    if (!account || !accountGrants.has(accountId)) {
      throw mockAccountError("forbidden", "This app has no access to that account.");
    }
    return account;
  }
  const pdfSignRequests: MindooDBAppPdfSignInput[] = [];
  let pdfSignOutcome: MockPdfSignOutcome = "signed";
  const shareRequests: MockShareRequest[] = [];
  let shareOutcome: MockShareOutcome = "share";
  const printRequests: MindooDBAppShareFilePayload[] = [];
  let printOutcome: MockPrintOutcome = "unsupported";
  let actionHandler: MindooDBAppActionInvokedHandler | null = null;
  const pendingActionRuns: MindooDBAppActionInvoked[] = [];
  const backgroundTaskHandlers = new Map<string, MindooDBAppBackgroundTaskHandler>();
  const backgroundTaskWaiters: Array<() => void> = [];
  let backgroundRunCounter = 0;
  let reminderHandler: MindooDBAppReminderOpenedHandler | null = null;
  const pendingReminderTaps: MindooDBAppReminderOpened[] = [];
  const pendingIncoming: Array<() => void> = [];
  let incomingCounter = 0;
  const hostFocusListeners = new Set<(focused: boolean) => void>();
  let hostFocused = false;
  let edgeToEdge = false;
  let floatingRequest: MindooDBAppFloatingInput | null = null;
  const floatingListeners = new Set<(floating: boolean) => void>();
  const revertedListeners = new Set<(event: MindooDBAppDocumentsRevertedEvent) => void>();
  const viewportListeners = new Set<(viewport: MindooDBAppViewport) => void>();
  const uiPreferencesListeners = new Set<
    (uiPreferences: MindooDBAppUiPreferences) => void
  >();
  const localeListeners = new Set<(locale: string) => void>();
  const beforeCloseListeners = new Set<() => void | Promise<void>>();
  const databaseHandles = new Map<string, MindooDBAppDatabase>();
  const databaseViewDocumentLists = new Map<string, () => EvaluatingViewDocument[]>();
  const databaseDocumentStores = new Map<string, Map<string, MockStoredDocument>>();
  const databaseFilings = new Map<string, MockFilingRegistry>();
  const databaseLiveQueryRefreshers = new Map<string, () => void>();
  const databaseRemoteUpdaters = new Map<string, MockApplyRemoteUpdate>();
  const databaseDefinitions = new Map<string, MockMindooDBAppDatabaseDefinition>();
  const databaseSeedsAt = new Map<string, (cutoff: number) => MockSeedDocument[]>();
  /** Time-travel handles by binding id (`<id>@tt:<cutoff>`), built from the revisions as of the cutoff. */
  const snapshotHandles = new Map<string, MindooDBAppDatabase>();

  /** What `openDatabase(id, { timeTravelDate })` returns, as Haven serves it: read-only, as of the cutoff. */
  const openSnapshot = (databaseId: string, cutoff: number): string => {
    const definition = databaseDefinitions.get(databaseId);
    const live = databaseHandles.get(databaseId);
    const info = databaseInfos.find((entry) => entry.id === databaseId);
    if (!definition || !live || !info) throw new Error(`Unknown test database: ${databaseId}`);
    if (enforceCapabilities && !info.capabilities.includes("history")) {
      throw new MockForbiddenError(`Database "${databaseId}" was not granted the "history" capability (openDatabase with timeTravelDate)`);
    }
    const launchCutoff = launchContext.timeTravelDate;
    if (launchCutoff && cutoff > launchCutoff) {
      throw new MockForbiddenError("A time-travel launch cannot open a database at a later date than the launch date.");
    }
    const key = `${databaseId}@tt:${cutoff}`;
    if (snapshotHandles.has(key)) return key;
    const snapshotInfo: MindooDBAppDatabaseInfo = {
      ...info,
      id: key,
      capabilities: info.capabilities.filter((capability) => ["read", "history", "attachments"].includes(capability)),
      timeTravelDate: cutoff,
    };
    const created = createDatabaseHandle(
      { ...definition, info: snapshotInfo, documents: databaseSeedsAt.get(databaseId)!(cutoff) },
      databasePeers,
      directorySource,
      options.automergeActor ?? MOCK_AUTOMERGE_LOCAL_ACTOR,
    );
    // Attachment bytes are not versioned in the mock: reads go to the live database.
    const handle = guardDatabase({ ...created.handle, attachments: live.attachments }, () => snapshotInfo, () => true);
    snapshotHandles.set(key, handle);
    return key;
  };
  const databasePeers: MockDatabasePeers = {
    getDocuments: (databaseId) => databaseDocumentStores.get(databaseId),
    refreshAllLiveQueries: () => {
      for (const refresh of databaseLiveQueryRefreshers.values()) {
        refresh();
      }
    },
    documentsChanged: (databaseId) => {
      for (const listener of viewChangeListeners) {
        if (listener.databaseIds.includes(databaseId)) listener.onChange();
      }
    },
  };
  const viewChangeListeners = new Set<{ databaseIds: string[]; onChange: () => void }>();
  const databaseViewApis = new Map<string, MockViewApi>();
  /** Views created with createViewNavigator, by id: openViewNavigator opens them again. */
  const sessionViews = new Map<string, MindooDBAppCreateViewNavigatorInput>();
  let activeMenuResolve: ((result: MindooDBAppShowMenuResult) => void) | null =
    null;
  let activeDragResolve: ((result: MindooDBAppDragStartResult) => void) | null =
    null;
  let dragProfile: MindooDBAppDragProfile | null = null;
  let databaseInfos: MindooDBAppDatabaseInfo[] = [];
  const openSealedChannels = new Map<string, string>();
  const proposedApps: MindooDBAppProposeAppInput[] = [];
  const requestedDatabases: MindooDBAppRequestDatabasesInput[] = [];
  const openedSettings: MindooDBAppOpenSettingsInput[] = [];
  const keyCalls: Array<{ method: "status" | "create"; keyId: string }> = [];
  const openedHavenViews: MindooDBAppHavenView[] = [];
  const appStorage = new Map<string, string>(Object.entries(options.storage ?? {}));

  const requireCapability = (
    databaseId: string,
    capability: MindooDBAppCapability,
  ) => {
    const info = databaseInfos.find((entry) => entry.id === databaseId);
    if (!info) {
      throw new Error(`Unknown database "${databaseId}"`);
    }
    if (!info.capabilities.includes(capability)) {
      throw new Error(
        `Database "${databaseId}" was not granted the "${capability}" capability`,
      );
    }
  };

  const drag: MindooDBAppDragApi = {
    async setProfile(profile) {
      dragProfile = profile;
    },
    async start(_input: MindooDBAppDragStartInput) {
      if (activeDragResolve) {
        activeDragResolve({
          action: "cancelled",
          reason: "replaced",
        });
      }
      return await new Promise<MindooDBAppDragStartResult>((resolve) => {
        activeDragResolve = resolve;
      });
    },
    async cancel() {
      activeDragResolve?.({
        action: "cancelled",
        reason: "source_cancelled",
      });
      activeDragResolve = null;
    },
    async reportPointer() {},
    async release() {},
    bindSource() {
      return () => undefined;
    },
  };
  const keys: MindooDBAppKeysApi = {
    async status(keyId) {
      keyCalls.push({ method: "status", keyId });
      // Held by default: most tests are not about the key setup.
      return options.keyStatus?.(keyId) ?? { status: "held", shared: true };
    },
    async create(keyId) {
      keyCalls.push({ method: "create", keyId });
      const current = options.keyStatus?.(keyId) ?? { status: "held", shared: true };
      return options.createKey?.(keyId) ?? { ...current, done: false };
    },
  };

  let activeMenuInput: MindooDBAppShowMenuInput | null = null;
  const menus: MindooDBAppMenuApi = {
    async show(input: MindooDBAppShowMenuInput) {
      if (activeMenuResolve) {
        activeMenuResolve({
          action: "dismissed",
          reason: "replaced",
        });
      }
      activeMenuInput = input;
      return await new Promise<MindooDBAppShowMenuResult>((resolve) => {
        activeMenuResolve = resolve;
      });
    },
    async hide() {
      activeMenuResolve?.({
        action: "dismissed",
        reason: "hide",
      });
      activeMenuResolve = null;
      activeMenuInput = null;
    },
  };

  /** Finds a command item in a (nested) menu. */
  function findMenuItem(items: readonly MindooDBAppMenuItem[], itemId: string): MindooDBAppMenuCommandItem | null {
    for (const item of items) {
      if ("separator" in item) continue;
      if (item.id === itemId) return item;
      const nested = item.items ? findMenuItem(item.items, itemId) : null;
      if (nested) return nested;
    }
    return null;
  }

  const menusController: MockMenusController = {
    current: () => activeMenuInput,
    select(itemId) {
      const input = activeMenuInput;
      const resolve = activeMenuResolve;
      if (!input || !resolve) throw new Error("No menu is open.");
      const item = findMenuItem(input.items, itemId);
      if (!item) throw new Error(`The open menu has no item "${itemId}".`);
      if (item.enabled === false) throw new Error(`The menu item "${itemId}" is disabled.`);
      activeMenuResolve = null;
      activeMenuInput = null;
      resolve({
        action: "selected",
        itemId,
        ...(item.clipboard ? { clipboard: mockClipboard.menuOutcome(item.clipboard, input.clipboard) } : {}),
      });
    },
    dismiss() {
      const resolve = activeMenuResolve;
      activeMenuResolve = null;
      activeMenuInput = null;
      resolve?.({ action: "dismissed", reason: "outside_click" });
    },
  };

  /** Builds the handle, stores and views of one database (also used for family members). */
  function registerDatabase(definition: MockMindooDBAppDatabaseDefinition) {
    const created = createDatabaseHandle(
      definition,
      databasePeers,
      directorySource,
      options.automergeActor ?? MOCK_AUTOMERGE_LOCAL_ACTOR,
    );
    const databaseId = definition.info.id;
    // "Send to …" of an attachment: read from this database, recorded like a send.
    const attachments = created.handle.attachments;
    attachments.sendToApp = async (docId, attachmentName, sendOptions) => {
      const listed = (await attachments.list(docId)).find((entry) => entry.fileName === attachmentName);
      const reader = await attachments.openReadStream(docId, attachmentName);
      const chunks: Uint8Array[] = [];
      try {
        for (let chunk = await reader.read(); chunk !== null; chunk = await reader.read()) chunks.push(chunk);
      } finally {
        await reader.close();
      }
      const data = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.byteLength, 0));
      let offset = 0;
      for (const chunk of chunks) {
        data.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return await mockSendApps.sendFile(
        { name: attachmentName, type: listed?.mimeType ?? "application/octet-stream", data },
        {
          ...(sendOptions?.targetId ? { targetId: sendOptions.targetId } : {}),
          ...(sendOptions?.hints ? { hints: sendOptions.hints } : {}),
          source: { databaseId, docId },
        },
      );
    };
    databaseHandles.set(
      databaseId,
      guardDatabase(
        created.handle,
        () => databaseInfos.find((entry) => entry.id === databaseId) ?? definition.info,
        () => enforceCapabilities,
      ),
    );
    databaseViewDocumentLists.set(definition.info.id, created.listViewDocuments);
    databaseDocumentStores.set(definition.info.id, created.documents);
    databaseFilings.set(definition.info.id, created.filing);
    databaseLiveQueryRefreshers.set(definition.info.id, created.notifyLiveQueries);
    databaseRemoteUpdaters.set(definition.info.id, created.applyRemoteUpdate);
    databaseDefinitions.set(definition.info.id, definition);
    databaseSeedsAt.set(definition.info.id, created.seedsAt);
    const createView = async (input: MindooDBAppCreateViewNavigatorInput) => {
        const filingStores = input.filingStores ?? [];
        for (const joined of filingStores) {
          if (!databaseFilings.has(joined.databaseId)) {
            throw new Error(`Unknown test database for filing store "${joined.name}": ${joined.databaseId}`);
          }
        }
        const documentsOf = (databaseId: string) => databaseViewDocumentLists.get(databaseId)?.() ?? [];
        const filling = createMockViewFilling(
          () => input.databaseIds.reduce((sum, databaseId) => sum + documentsOf(databaseId).length, 0),
          input.databaseIds[0] ?? "",
        );
        const { asIs, onProgress, signal } = input.options ?? {};
        if (!asIs) await filling.run({ onProgress, signal });
        const build = () =>
          createEvaluatingViewNavigator(
            input,
            input.databaseIds.flatMap((databaseId) => {
              const documents = documentsOf(databaseId);
              if (filingStores.length === 0) return documents;
              return documents.map((document) => ({
                ...document,
                foldersOf: (name: string) => {
                  const joined = filingStores.find((entry) => entry.name === name);
                  return joined
                    ? databaseFilings.get(joined.databaseId)!.foldersOf(joined.store, databaseId, document.docId)
                    : [];
                },
              }));
            }).slice(0, filling.limit()),
          );
        const subscribe = (onChange: () => void) => {
          // Filing changes live in the filing databases: listen there too.
          const listener = {
            databaseIds: [...input.databaseIds, ...filingStores.map((entry) => entry.databaseId)],
            onChange,
          };
          viewChangeListeners.add(listener);
          return () => viewChangeListeners.delete(listener);
        };
        const evaluating = await build();
        if (evaluating) {
          return createLiveMockViewNavigator(evaluating, build, subscribe, filling);
        }
        console.warn(
          "[mindoodb-app-sdk/testing] mindoodb peer not available; using empty view navigator. Install mindoodb as a devDependency for evaluating VirtualViews.",
        );
        // Still announce writes, so apps that only listen for view
        // updates (replica watchers) react like they do in Haven.
        return createLiveMockViewNavigator(
          await createDefaultViewNavigator(),
          async () => null,
          subscribe,
          filling,
        );
    };
    databaseViewApis.set(definition.info.id, {
      create: createView,
      // A view configured in the launch context, evaluated over the mock
      // documents of its sources: a fresh navigator per open, with the
      // open options applied, as Haven builds one.
      async open(viewId: string, openOptions?: MindooDBAppViewNavigatorOpenOptions) {
        const configured = launchContext.views.find((view) => view.id === viewId);
        if (!configured) {
          return await createDefaultViewNavigator();
        }
        return await createView({
          databaseIds: configured.sources.map((source) => source.databaseId),
          definition: configuredViewDefinition(configured),
          categorizationStyle: configured.categorizationStyle,
          ...(openOptions ? { options: openOptions } : {}),
        });
      },
      ...(definition.methods?.views ?? {}),
    });
  }

  const setDatabases = (definitions: MockMindooDBAppDatabaseDefinition[]) => {
    databaseHandles.clear();
    databaseViewDocumentLists.clear();
    databaseViewApis.clear();
    databaseDocumentStores.clear();
    databaseLiveQueryRefreshers.clear();
    databaseRemoteUpdaters.clear();
    databaseDefinitions.clear();
    databaseSeedsAt.clear();
    snapshotHandles.clear();
    databaseInfos = definitions.map((definition) => ({
      ...definition.info,
      capabilities: [...definition.info.capabilities],
    }));
    for (const definition of definitions) {
      registerDatabase(definition);
    }
    launchContext = mergeLaunchContext(launchContext, {
      databases: databaseInfos,
    });
    seedFamilies();
  };

  // --- Database families (session.families) ---
  const familyMembers = new Map<string, Map<string, { subscribed: boolean }>>();
  const familyListeners = new Set<(change: MindooDBAppFamilyChange) => void>();

  function familyTemplate(family: string): MockMindooDBAppDatabaseDefinition {
    const template = databaseDefinitions.get(family);
    if (!template || template.info.family !== family || template.info.familyMemberId) {
      throw Object.assign(new Error(`Unknown database family: ${family}`), { code: "database-not-found" });
    }
    return template;
  }

  function familyEntry(family: string, memberId: string): MindooDBAppFamilyDatabase {
    return {
      family,
      memberId,
      databaseId: mindoodbAppFamilyBindingId(family, memberId),
      subscribed: familyMembers.get(family)?.get(memberId)?.subscribed === true,
    };
  }

  function listFamily(family: string): MindooDBAppFamilyDatabase[] {
    familyTemplate(family);
    return [...(familyMembers.get(family)?.keys() ?? [])].sort().map((memberId) => familyEntry(family, memberId));
  }

  function emitFamilyChange(family: string) {
    const change = { family, databases: listFamily(family) };
    familyListeners.forEach((listener) => listener(change));
  }

  /** Registers the member's database the first time (with the template's capabilities). */
  function ensureFamilyMember(family: string, memberId: string) {
    if (!MINDOODB_APP_FAMILY_MEMBER_ID_PATTERN.test(memberId)) {
      throw Object.assign(new Error(`Invalid family member id: ${memberId}`), { code: "invalid-request" });
    }
    const template = familyTemplate(family);
    const databaseId = mindoodbAppFamilyBindingId(family, memberId);
    if (!databaseHandles.has(databaseId)) {
      const attachments = template.methods?.attachments;
      registerDatabase({
        ...template,
        info: {
          ...template.info,
          id: databaseId,
          title: `${template.info.title} · ${memberId}`,
          capabilities: [...template.info.capabilities],
          family,
          familyMemberId: memberId,
        },
        documents: template.familyDocuments?.[memberId] ?? [],
        familyDocuments: undefined,
        ...(attachments && isMemoryAttachments(attachments)
          ? { methods: { ...template.methods, attachments: createFamilyMemberAttachments() } }
          : {}),
      });
      databaseInfos.push({ ...template.info, id: databaseId, title: `${template.info.title} · ${memberId}`, capabilities: [...template.info.capabilities], family, familyMemberId: memberId });
      launchContext = mergeLaunchContext(launchContext, { databases: databaseInfos });
    }
    let members = familyMembers.get(family);
    if (!members) {
      members = new Map();
      familyMembers.set(family, members);
    }
    if (!members.has(memberId)) {
      members.set(memberId, { subscribed: false });
    }
    return members.get(memberId)!;
  }

  function subscribeFamily(family: string, memberId: string): MindooDBAppFamilyDatabase {
    const member = ensureFamilyMember(family, memberId);
    if (!member.subscribed) {
      member.subscribed = true;
      emitFamilyChange(family);
    }
    return familyEntry(family, memberId);
  }

  function unsubscribeFamily(family: string, memberId: string, removeLocalCopy: boolean) {
    familyTemplate(family);
    const members = familyMembers.get(family);
    const member = members?.get(memberId);
    if (!member) return;
    member.subscribed = false;
    if (removeLocalCopy) {
      const databaseId = mindoodbAppFamilyBindingId(family, memberId);
      members!.delete(memberId);
      databaseHandles.delete(databaseId);
      databaseDocumentStores.delete(databaseId);
      databaseDefinitions.delete(databaseId);
      databaseInfos = databaseInfos.filter((info) => info.id !== databaseId);
      launchContext = mergeLaunchContext(launchContext, { databases: databaseInfos });
    }
    emitFamilyChange(family);
  }

  function seedFamilies() {
    familyMembers.clear();
    for (const definition of [...databaseDefinitions.values()]) {
      if (definition.info.family && !definition.info.familyMemberId) {
        for (const memberId of Object.keys(definition.familyDocuments ?? {})) {
          ensureFamilyMember(definition.info.family, memberId).subscribed = true;
        }
      }
    }
  }

  let enforceCapabilities = options.enforceCapabilities ?? false;
  let directoryUsers: string[] = [...(options.directoryUsers ?? [])];
  let directoryNames = new Map<string, MindooDBAppDirectoryPerson>();
  const setDirectoryPeople = (people: readonly MindooDBAppDirectoryPerson[]) => {
    directoryNames = new Map(people.map((person) => [person.username.toLowerCase(), { ...person }]));
    const known = new Set(directoryUsers.map((user) => user.toLowerCase()));
    directoryUsers = [...directoryUsers, ...people.map((person) => person.username).filter((user) => !known.has(user.toLowerCase()))];
  };
  setDirectoryPeople(options.directoryPeople ?? []);
  let mailGatewayConfigs: MindooDBAppMailGatewayConfig[] = [...(options.mailGateways ?? [])];
  let freeBusyPeople: MockFreeBusyPerson[] = [...(options.freeBusy ?? [])];
  const directorySource: MockDirectorySource = {
    users: () => directoryUsers,
    names: () => directoryNames,
    gateways: () => mailGatewaysFromConfigs(mailGatewayConfigs, launchContext.user.username),
    addresses: (usernames) => mailAddressesFromConfigs(mailGatewayConfigs, usernames),
    freeBusy: () => freeBusyPeople,
  };
  const setCapabilities = (databaseId: string, capabilities: MindooDBAppCapability[]) => {
    const entry = databaseInfos.find((info) => info.id === databaseId);
    if (!entry) {
      throw new Error(`Unknown test database: ${databaseId}`);
    }
    entry.capabilities = [...new Set(capabilities)];
    launchContext = mergeLaunchContext(launchContext, { databases: databaseInfos });
  };

  setDatabases(options.databases ?? []);

  const session: MindooDBAppSession = {
    families: {
      async list(family) {
        return listFamily(family);
      },
      async open(family, memberId) {
        const entry = subscribeFamily(family, memberId);
        return await session.openDatabase(entry.databaseId);
      },
      async subscribe(family, memberId) {
        return subscribeFamily(family, memberId);
      },
      async unsubscribe(family, memberId, unsubscribeOptions) {
        unsubscribeFamily(family, memberId, unsubscribeOptions?.removeLocalCopy === true);
      },
      onChange(handler) {
        familyListeners.add(handler);
        return () => {
          familyListeners.delete(handler);
        };
      },
    },
    async getLaunchContext() {
      return mergeLaunchContext(launchContext);
    },
    async openSealedChannel(input) {
      if (options.sealedChannel?.declined) {
        return { ok: false, reason: "declined" };
      }
      requireCapability(input.databaseId, "sealedchannel");
      const channelId = `mock-channel-${openSealedChannels.size + 1}`;
      openSealedChannels.set(channelId, input.baseUrl);
      return {
        ok: true,
        channelId,
        username: options.sealedChannel?.username ?? launchContext.user.username,
        expiresAt: Date.now() + 12 * 60 * 60 * 1000,
      };
    },
    async sealedChannelRequest(input) {
      const baseUrl = openSealedChannels.get(input.channelId);
      if (baseUrl == null) {
        throw new Error(`Unknown sealed channel "${input.channelId}"`);
      }
      const handler = options.sealedChannel?.onRequest;
      if (!handler) {
        throw new Error(
          "sealedChannelRequest is not configured in this test session (pass sealedChannel.onRequest)",
        );
      }
      return (await handler({ baseUrl, path: input.path, payload: input.payload })) as never;
    },
    async closeSealedChannel(channelId) {
      openSealedChannels.delete(channelId);
    },
    async getLicensedProducts() {
      return [...(launchContext.licensedProducts ?? [])];
    },
    async getMediaGateway() {
      return mockMediaGateway ? { ...mockMediaGateway, mediaUrls: [...mockMediaGateway.mediaUrls] } : null;
    },
    async getEventGateway() {
      return mockEventGateway ? { ...mockEventGateway } : null;
    },
    async getDevice() {
      return { ...mockDevice };
    },
    async openHavenView(view) {
      openedHavenViews.push(view);
    },
    async openSettings(input) {
      openedSettings.push({ target: input.target, ...(input.keyId ? { keyId: input.keyId } : {}) });
      // Opened by default: the host only shows a page, the user changes things there.
      return options.openSettings?.(input) ?? { status: "opened" };
    },
    async requestDatabases(input) {
      requestedDatabases.push({ ...(input?.databaseIds ? { databaseIds: [...input.databaseIds] } : {}) });
      // Declining by default, like proposeApp: a human has to approve.
      return options.requestDatabases?.(input ?? {}) ?? { status: "declined", granted: [] };
    },
    async proposeApp(input) {
      proposedApps.push({ ...input });
      // Declining by default: in the real host a human has to approve, so a test
      // that never says otherwise should see the answer it would get if nobody did.
      const outcome = options.proposeApp?.(input);
      return outcome ?? { ok: false, reason: "declined" };
    },
    async listDatabases() {
      return databaseInfos.map((entry) => ({
        ...entry,
        capabilities: [...entry.capabilities],
      }));
    },
    async openDatabase(databaseId: string, openOptions?: MindooDBAppOpenDatabaseOptions) {
      const cutoff = openOptions?.timeTravelDate instanceof Date ? openOptions.timeTravelDate.getTime() : openOptions?.timeTravelDate;
      if (cutoff !== undefined && cutoff !== null) return snapshotHandles.get(openSnapshot(databaseId, cutoff))!;
      const database = databaseHandles.get(databaseId);
      if (!database) {
        throw new Error(`Unknown test database: ${databaseId}`);
      }
      return database;
    },
    async queryAcross(sources, query) {
      // Every source queried unpaged, merged by sort values, document id and origin, then paged (host parity).
      if (sources.length === 0) {
        throw new Error("A query across databases needs at least one source database.");
      }
      if ((query as MindooDBAppDocumentQuery | undefined)?.related) {
        throw new Error("Queries across databases do not support related entries: query a source with documents.query() for those.");
      }
      const sortBy = mockSortKeys(query);
      const origins = new Set<string>();
      let merged: Array<{ row: MindooDBAppQueryRow; nearness?: number; sortValues: unknown[]; origin: string }> = [];
      for (const source of sources) {
        const origin = source.origin ?? source.databaseId;
        if (origins.has(origin)) throw new Error(`Duplicate source origin "${origin}".`);
        origins.add(origin);
        await session.openDatabase(source.databaseId);
        const store = databaseDocumentStores.get(source.databaseId)!;
        const sortValues = new Map<string, unknown[]>();
        const { limit: _limit, offset: _offset, after: _after, fields: _fields, ...unpaged } = query ?? {};
        const result = runMockDocumentQuery(
          store,
          source.databaseId,
          {
            ...unpaged,
            ...(source.filter !== undefined ? { filter: source.filter } : {}),
            ...(source.idPrefix !== undefined ? { idPrefix: source.idPrefix } : {}),
            ...(source.text !== undefined ? { text: source.text } : {}),
            limit: Number.MAX_SAFE_INTEGER,
          },
          databasePeers.getDocuments,
          null,
          sortValues,
        );
        for (const row of result.rows) merged.push({ row, nearness: row.nearness, sortValues: sortValues.get(row.docId) ?? [], origin });
      }
      merged = keepNearest(merged, query?.near);
      const compare = (
        a: { sortValues: unknown[]; id: string; origin: string },
        b: { sortValues: unknown[]; id: string; origin: string },
      ) => {
        for (let i = 0; i < sortBy.length; i++) {
          const result = compareMockQueryValues(a.sortValues[i], b.sortValues[i]);
          if (result !== 0) return sortBy[i].direction === "descending" ? -result : result;
        }
        const byId = a.id.localeCompare(b.id);
        if (byId !== 0) return byId;
        return a.origin < b.origin ? -1 : a.origin > b.origin ? 1 : 0;
      };
      const keyOf = (entry: (typeof merged)[number]) => ({ sortValues: entry.sortValues, id: entry.row.docId, origin: entry.origin });
      merged.sort((a, b) => compare(keyOf(a), keyOf(b)));
      const fingerprint = JSON.stringify(sortBy);
      let remaining = merged;
      if (query?.after !== undefined) {
        const anchor = decodeMockQueryCursor(query.after, fingerprint);
        const [id, origin] = anchor.id.split("\u0000");
        remaining = merged.filter((entry) => compare(keyOf(entry), { sortValues: anchor.sortValues, id, origin }) > 0);
      }
      const offset = Math.max(0, query?.offset ?? 0);
      const limit = Math.max(1, query?.limit ?? 200);
      const page = remaining.slice(offset, offset + limit);
      const last = page[page.length - 1];
      const nextCursor =
        last && remaining.length > offset + page.length
          ? encodeMockQueryCursor(fingerprint, { sortValues: last.sortValues, id: `${last.row.docId}\u0000${last.origin}` })
          : undefined;
      const rows = page.map(({ row, origin }) => ({ ...row, fields: projectMockFields(row.fields, query?.fields), origin }));
      return nextCursor === undefined
        ? { rows, total: merged.length, coverage: "full" }
        : { rows, total: merged.length, coverage: "full", nextCursor };
    },
    async listDocumentsSinceViewCursor() {
      return {
        items: [] as MindooDBAppScopedDocumentSummary[],
        nextCursor: null,
      } satisfies MindooDBAppViewCursorDocumentListResult;
    },
    async createViewNavigator(input) {
      const firstDatabaseId = input.databaseIds[0];
      if (!firstDatabaseId) {
        throw new Error(
          "At least one test database is required for view creation.",
        );
      }
      const api = databaseViewApis.get(firstDatabaseId);
      if (!api) {
        throw new Error(
          `Unknown test database for view creation: ${firstDatabaseId}`,
        );
      }
      const view = await api.create(input);
      const viewId = input.definition.id || crypto.randomUUID();
      sessionViews.set(viewId, input);
      return view;
    },
    // Every open is a navigator of its own with its own options, as in
    // Haven: disposing one leaves the others and later opens working.
    async openViewNavigator(viewId, options) {
      const created = sessionViews.get(viewId);
      if (created) {
        const api = databaseViewApis.get(created.databaseIds[0]!);
        if (api) {
          return await api.create({ ...created, ...(options ? { options } : {}) });
        }
      }
      const sourceDatabaseId = launchContext.views.find(
        (view) => view.id === viewId,
      )?.sources[0]?.databaseId;
      if (!sourceDatabaseId) {
        throw new Error(`Unknown test view: ${viewId}`);
      }
      const api = databaseViewApis.get(sourceDatabaseId);
      if (!api) {
        throw new Error(
          `Unknown test database for view ${viewId}: ${sourceDatabaseId}`,
        );
      }
      return await api.open(viewId, options);
    },
    menus,
    keys,
    drag,
    components: embedHost.components,
    embeds: embedHost.embeds,
    embedding: embedHost.embedding,
    storage: {
      async snapshot(snapshotOptions) {
        const prefixes = snapshotOptions?.prefixes;
        const result: Record<string, string> = {};
        appStorage.forEach((value, key) => {
          if (!prefixes?.length || prefixes.some((prefix) => key.startsWith(prefix))) {
            result[key] = value;
          }
        });
        return result;
      },
      async get(key) {
        return appStorage.get(key) ?? null;
      },
      async set(key, value) {
        appStorage.set(key, value);
      },
      async remove(key) {
        appStorage.delete(key);
      },
      async keys(keysOptions) {
        const prefix = keysOptions?.prefix;
        return [...appStorage.keys()].filter((key) => !prefix || key.startsWith(prefix)).sort();
      },
      async clear(clearOptions) {
        const prefix = clearOptions?.prefix;
        if (!prefix) {
          appStorage.clear();
          return;
        }
        [...appStorage.keys()]
          .filter((key) => key.startsWith(prefix))
          .forEach((key) => appStorage.delete(key));
      },
    },
    onThemeChange(listener) {
      themeListeners.add(listener);
      return () => {
        themeListeners.delete(listener);
      };
    },
    onViewportChange(listener) {
      viewportListeners.add(listener);
      return () => {
        viewportListeners.delete(listener);
      };
    },
    onUiPreferencesChange(listener) {
      uiPreferencesListeners.add(listener);
      return () => {
        uiPreferencesListeners.delete(listener);
      };
    },
    onLocaleChange(listener) {
      localeListeners.add(listener);
      return () => {
        localeListeners.delete(listener);
      };
    },
    onIncomingContent(handler) {
      incomingHandler = handler;
      pendingIncoming.splice(0).forEach((deliver) => deliver());
      return () => {
        if (incomingHandler === handler) {
          incomingHandler = null;
        }
      };
    },
    accounts: {
      async list() {
        return [...accountGrants.entries()].flatMap(([id, scopes]) => {
          const account = mockAccounts.get(id);
          return account ? [mockAccountSummary(account, scopes)] : [];
        });
      },
      async request(input) {
        accountRequests.push({ ...input, scopes: [...input.scopes] });
        const matching = [...mockAccounts.values()].filter((account) => !input.kinds || input.kinds.includes(account.kind));
        // Like Haven: a request for one account offers only that one, when it is there.
        const hinted = input.accountId ? matching.filter((account) => account.id === input.accountId) : [];
        const offered = hinted.length ? hinted : matching;
        if (offered.length === 0 && mockAccounts.size === 0) {
          return { ok: false, reason: "unsupported" };
        }
        const chosen = options.accountRequest
          ? options.accountRequest(input, offered)
          : (input.multiple ? offered : offered.slice(0, 1)).map((account) => account.id);
        if (!chosen || chosen.length === 0) {
          return { ok: false, reason: "declined" };
        }
        const granted: MindooDBAppAccountSummary[] = [];
        for (const id of chosen) {
          const account = mockAccounts.get(id);
          if (!account) {
            continue;
          }
          const scopes = [...new Set([...(accountGrants.get(id) ?? []), ...input.scopes])];
          accountGrants.set(id, scopes);
          granted.push(mockAccountSummary(account, scopes));
        }
        return { ok: true, accounts: granted };
      },
      async release(accountId) {
        accountGrants.delete(accountId);
      },
      async jmapSession(accountId) {
        return grantedMockAccount(accountId).session();
      },
      async jmap(accountId, request) {
        const account = grantedMockAccount(accountId);
        return await account.jmap(request, accountGrants.get(accountId) ?? []);
      },
      async uploadBlob(accountId, input) {
        const account = grantedMockAccount(accountId);
        if (!account.uploadBlob) {
          throw mockAccountError("unsupported", "This mock account cannot take attachments.");
        }
        return await account.uploadBlob(input);
      },
      async downloadBlob(accountId, input) {
        const account = grantedMockAccount(accountId);
        if (!account.downloadBlob) {
          throw mockAccountError("not-found", `Unknown blob ${input.blobId}`);
        }
        return await account.downloadBlob(input);
      },
    },
    localFiles: mockLocalFiles.api,
    links: mockLinks.api,
    apps: mockSendApps.api,
    shelf: mockShelf.api,
    clipboard: mockClipboard.api,
    live: mockLive.api,
    guests: mockGuests.api,
    transfer: mockTransfer.api,
    ink: mockInk.api,
    // The mock has no viewer page: apps show the content themselves (as on an older Haven).
    foreignContent: {
      async show() {
        throw Object.assign(new Error("This Haven has no viewer for foreign content."), { code: "unsupported" });
      },
    },
    reminders: {
      async schedule(request) {
        const at = request.at instanceof Date ? request.at.getTime() : request.at;
        if (!request.id || !request.title || !Number.isFinite(at) || at <= Date.now()) {
          return { status: "invalid", reason: "id, title and a future time are required" };
        }
        const reminder: MindooDBAppReminder = {
          id: request.id,
          title: request.title,
          at,
          ...(request.body ? { body: request.body } : {}),
          ...(request.target ? { target: request.target } : {}),
        };
        mockReminders.set(request.id, reminder);
        return { status: "scheduled", reminder: { ...reminder } };
      },
      async cancel(id) {
        mockReminders.delete(id);
      },
      async list() {
        return [...mockReminders.values()].sort((a, b) => a.at - b.at).map((reminder) => ({ ...reminder }));
      },
      onOpened(handler) {
        reminderHandler = handler;
        pendingReminderTaps.splice(0).forEach((opened) => void handler(opened));
        return () => {
          if (reminderHandler === handler) {
            reminderHandler = null;
          }
        };
      },
    },
    backgroundTasks: {
      onRun(kind, handler) {
        backgroundTaskHandlers.set(kind, handler);
        backgroundTaskWaiters.splice(0).forEach((wake) => wake());
        return () => {
          if (backgroundTaskHandlers.get(kind) === handler) {
            backgroundTaskHandlers.delete(kind);
          }
        };
      },
    },
    actions: {
      onInvoked(handler) {
        actionHandler = handler;
        pendingActionRuns.splice(0).forEach((invoked) => void handler(invoked));
        return () => {
          if (actionHandler === handler) {
            actionHandler = null;
          }
        };
      },
    },
    pdf: {
      async sign(input): Promise<MindooDBAppPdfSignResult> {
        const pdf = input.pdf instanceof Uint8Array ? input.pdf : new Uint8Array(input.pdf as ArrayLike<number>);
        pdfSignRequests.push({ ...input, pdf: pdf.slice() });
        const header = new TextDecoder("latin1").decode(pdf.subarray(0, 1024));
        if (!header.includes("%PDF-") || pdf.byteLength > 100 * 1024 * 1024) {
          return { ok: false, reason: "invalid", message: "Not a PDF, or larger than 100 MB." };
        }
        if (pdfSignOutcome !== "signed") {
          return { ok: false, reason: pdfSignOutcome };
        }
        const signedAt = Date.now();
        return {
          ok: true,
          pdf: pdf.slice(),
          signer: { ...MOCK_PDF_SIGNER },
          ...(input.timestamp === false ? {} : { timestampTime: signedAt }),
          signedAt,
        };
      },
    },
    files: {
      async share(files, options): Promise<MindooDBAppFilesShareResult> {
        let payloads: MindooDBAppShareFilePayload[];
        try {
          payloads = await toShareFilePayloads(files);
        } catch (error) {
          return { ok: false, reason: "invalid", message: error instanceof Error ? error.message : String(error) };
        }
        shareRequests.push({ files: payloads, ...(options?.title ? { title: options.title } : {}) });
        if (shareOutcome === "cancelled" || shareOutcome === "unsupported") {
          return { ok: false, reason: shareOutcome };
        }
        return { ok: true, method: shareOutcome };
      },
      async print(file): Promise<MindooDBAppFilesPrintResult> {
        let payload: MindooDBAppShareFilePayload;
        try {
          payload = await toPrintPayload(file);
        } catch (error) {
          return { ok: false, reason: "invalid", message: error instanceof Error ? error.message : String(error) };
        }
        printRequests.push(payload);
        return printOutcome === "printed" ? { ok: true } : { ok: false, reason: printOutcome };
      },
    },
    onBeforeClose(listener) {
      beforeCloseListeners.add(listener);
      return () => {
        beforeCloseListeners.delete(listener);
      };
    },
    async requestHostFocus() {
      hostFocused = true;
      hostFocusListeners.forEach((listener) => listener(true));
    },
    async hasHostFocus() {
      return hostFocused;
    },
    async setEdgeToEdge(enabled) {
      edgeToEdge = enabled;
      return true;
    },
    async setFloating(input) {
      floatingRequest = input.enabled ? { ...input } : null;
      return true;
    },
    onFloatingChange(listener) {
      floatingListeners.add(listener);
      return () => {
        floatingListeners.delete(listener);
      };
    },
    onDocumentsReverted(listener) {
      revertedListeners.add(listener);
      return () => {
        revertedListeners.delete(listener);
      };
    },
    onHostFocusChange(listener) {
      hostFocusListeners.add(listener);
      return () => {
        hostFocusListeners.delete(listener);
      };
    },
    async notify(input) {
      const id = input.id?.trim() || crypto.randomUUID();
      return { id };
    },
    async disconnect() {
      await options.onDisconnect?.();
    },
  };

  const bridge: MindooDBAppBridge = {
    async connect() {
      return session;
    },
  };

  return {
    listFamily,
    openFamily: subscribeFamily,
    subscribeFamily,
    unsubscribeFamily,
    onFamilyChange(listener) {
      familyListeners.add(listener);
      return () => {
        familyListeners.delete(listener);
      };
    },
    getLaunchContext() {
      return mergeLaunchContext(launchContext);
    },
    setLaunchContext(patch) {
      launchContext = mergeLaunchContext(launchContext, patch);
      return mergeLaunchContext(launchContext);
    },
    listDatabaseInfos() {
      return databaseInfos.map((entry) => ({
        ...entry,
        capabilities: [...entry.capabilities],
      }));
    },
    setDatabases,
    setCapabilities,
    setEnforceCapabilities(enforce) {
      enforceCapabilities = enforce;
    },
    getEnforceCapabilities: () => enforceCapabilities,
    setDirectoryUsers(users) {
      directoryUsers = [...users];
    },
    getDirectoryUsers: () => [...directoryUsers],
    setDirectoryPeople,
    setMailGateways(configs) {
      mailGatewayConfigs = [...configs];
    },
    setFreeBusy(people) {
      freeBusyPeople = [...people];
    },
    replicaStores: () => databaseDocumentStores,
    notifyReplicaChange: (databaseId) => databaseLiveQueryRefreshers.get(databaseId)?.(),
    embedHost,
    openSnapshot,
    getDatabase(databaseId) {
      const database = databaseHandles.get(databaseId) ?? snapshotHandles.get(databaseId);
      if (!database) {
        throw new Error(`Unknown test database: ${databaseId}`);
      }
      return database;
    },
    async applyRemoteUpdate(databaseId, docId, input, updateOptions) {
      const applyRemoteUpdate = databaseRemoteUpdaters.get(databaseId);
      if (!applyRemoteUpdate) {
        throw new Error(`Unknown test database: ${databaseId}`);
      }
      return await applyRemoteUpdate(docId, input, updateOptions);
    },
    getLicensedProducts() {
      return [...(launchContext.licensedProducts ?? [])];
    },
    getMediaGateway() {
      return mockMediaGateway ? { ...mockMediaGateway, mediaUrls: [...mockMediaGateway.mediaUrls] } : null;
    },
    getEventGateway() {
      return mockEventGateway ? { ...mockEventGateway } : null;
    },
    getDevice() {
      return { ...mockDevice };
    },
    proposedApps,
    requestedDatabases,
    openedSettings,
    keyCalls,
    openedHavenViews,
    createViewNavigator: session.createViewNavigator,
    queryAcross: session.queryAcross,
    openViewNavigator: session.openViewNavigator,
    bridge,
    session,
    emitIncomingContent(input) {
      incomingCounter += 1;
      const content = buildMockIncomingContent(input, `mock-delivery-${incomingCounter}`);
      return new Promise<MindooDBAppIncomingResult>((resolve, reject) => {
        const deliver = () => {
          const handler = incomingHandler;
          if (!handler) {
            pendingIncoming.push(deliver);
            return;
          }
          Promise.resolve()
            .then(() => handler(content))
            .then((result) => resolve(result ?? { status: "accepted" }), reject);
        };
        deliver();
      });
    },
    listReminders() {
      return [...mockReminders.values()].map((reminder) => ({ ...reminder }));
    },
    links: mockLinks,
    sendApps: mockSendApps,
    shelf: mockShelf,
    clipboard: mockClipboard,
    menusController,
    live: mockLive,
    guests: mockGuests,
    transfer: mockTransfer,
    ink: mockInk,
    setLocalFilesState(state) {
      mockLocalFiles.setState(state);
    },
    setLocalFilesAvailable(bytes) {
      mockLocalFiles.setAvailable(bytes);
    },
    listLocalFiles() {
      return mockLocalFiles.list();
    },
    getAccountRequests() {
      return accountRequests.map((request) => ({ ...request, scopes: [...request.scopes] }));
    },
    getAccountGrants() {
      return Object.fromEntries([...accountGrants.entries()].map(([id, scopes]) => [id, [...scopes]]));
    },
    getPdfSignRequests() {
      return pdfSignRequests.map((request) => ({ ...request }));
    },
    setPdfSignOutcome(outcome: MockPdfSignOutcome) {
      pdfSignOutcome = outcome;
    },
    getShareRequests() {
      return shareRequests.map((request) => ({ ...request, files: request.files.map((file) => ({ ...file })) }));
    },
    setShareOutcome(outcome: MockShareOutcome) {
      shareOutcome = outcome;
    },
    getPrintRequests() {
      return printRequests.map((request) => ({ ...request }));
    },
    setPrintOutcome(outcome: MockPrintOutcome) {
      printOutcome = outcome;
    },
    async runBackgroundTask(kind, timeoutMs = 5000) {
      // Like Haven: wait for the app to register a handler for the kind, then run it once.
      const until = Date.now() + timeoutMs;
      while (!backgroundTaskHandlers.has(kind)) {
        const left = until - Date.now();
        if (left <= 0) {
          return { ok: false, error: `No handler for background task "${kind}".` };
        }
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, left);
          backgroundTaskWaiters.push(() => {
            clearTimeout(timer);
            resolve();
          });
        });
      }
      backgroundRunCounter += 1;
      try {
        await backgroundTaskHandlers.get(kind)!({ runId: `mock-run-${backgroundRunCounter}`, kind, deadline: until });
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    },
    async emitActionInvoked(id, text) {
      const invoked: MindooDBAppActionInvoked = {
        id,
        source: "shortcut",
        invokedAt: Date.now(),
        ...(text?.trim() ? { text: text.trim() } : {}),
      };
      if (actionHandler) {
        await actionHandler(invoked);
      } else {
        pendingActionRuns.push(invoked);
      }
    },
    async emitReminderOpened(id, action = "open") {
      const reminder = mockReminders.get(id);
      const opened: MindooDBAppReminderOpened = {
        id,
        action,
        ...(reminder?.target ? { target: reminder.target } : {}),
      };
      mockReminders.delete(id);
      if (reminderHandler) {
        await reminderHandler(opened);
      } else {
        pendingReminderTaps.push(opened);
      }
    },
    emitThemeChange(theme) {
      launchContext = mergeLaunchContext(launchContext, { theme });
      themeListeners.forEach((listener) =>
        listener({ ...launchContext.theme }),
      );
    },
    isEdgeToEdge() {
      return edgeToEdge;
    },
    getFloatingRequest() {
      return floatingRequest ? { ...floatingRequest } : null;
    },
    setFloatingShown(floating: boolean) {
      floatingListeners.forEach((listener) => listener(floating));
    },
    emitDocumentsReverted(event) {
      revertedListeners.forEach((listener) => listener(event));
    },
    emitViewportChange(viewport) {
      launchContext = mergeLaunchContext(launchContext, { viewport });
      viewportListeners.forEach((listener) => listener({ ...viewport }));
    },
    emitUiPreferencesChange(uiPreferences) {
      launchContext = mergeLaunchContext(launchContext, { uiPreferences });
      uiPreferencesListeners.forEach((listener) =>
        listener({ ...launchContext.uiPreferences }),
      );
    },
    emitLocaleChange(locale) {
      launchContext = mergeLaunchContext(launchContext, { locale });
      localeListeners.forEach((listener) => listener(launchContext.locale));
    },
    async emitBeforeClose() {
      await Promise.all([...beforeCloseListeners].map(async (listener) => listener()));
    },
    setHostFocused(focused: boolean) {
      hostFocused = focused;
      hostFocusListeners.forEach((listener) => listener(focused));
    },
    resolveDrag(result) {
      activeDragResolve?.(result);
      activeDragResolve = null;
    },
    getDragProfile() {
      return dragProfile;
    },
  };
}

export interface MockSeedDocument {
  id: string;
  data: Record<string, unknown>;
  updatedAt?: string;
  createdAt?: string;
  isDeleted?: boolean;
  /** When true the doc is hidden from `list`/`get` and returned by `listInaccessible`. */
  inaccessible?: boolean;
  /** Key the doc is encrypted with — reported by `get` and by `listInaccessible`. */
  decryptionKeyId?: string;
  authorLabel?: string;
  heads?: string[];
  attachments?: MindooDBAppDocument["attachments"];
}

export interface MockMindooDBAppDatabaseDefinition {
  info: MindooDBAppDatabaseInfo;
  /**
   * A personal database of the user (`mmail_…`, `mcal_…` or a prefix the
   * tenant policy adds): `documents.requestPurge` works here and fails with
   * `not-personal-database` everywhere else. Off by default.
   */
  personal?: boolean;
  methods?: MockDatabaseMethods;
  /** Change-feed events `database.activity` serves (newest first by `to`). */
  activity?: readonly MindooDBAppActivityEvent[];
  /**
   * Documents pre-loaded into the mock database store. Used by
   * `documents.list` / `query` and by the evaluating VirtualView navigator
   * (`session.createViewNavigator`).
   */
  documents?: MockSeedDocument[];
  /**
   * Initial full-text configuration returned by `getFulltextSetup()`.
   * `setFulltextSetup()` overwrites it for the lifetime of the handle.
   * Note the mock evaluates `text` query clauses regardless of this
   * config (see TESTING.md) — it exists so apps can test their setup/
   * bootstrap logic.
   */
  fulltextSetup?: MindooDBAppFulltextSetup | null;
  /**
   * Initial extraction configuration returned by `getExtractionSetup()`.
   * `setExtractionSetup()` overwrites it for the lifetime of the handle.
   * The mock runs no extraction service — this exists so apps can test
   * their setup/bootstrap logic.
   */
  extractionSetup?: MindooDBAppExtractionSetup | null;
  /**
   * Initial summary buffer configuration returned by `getSummarySetup()`.
   * `setSummarySetup()` overwrites it for the lifetime of the handle. Rows
   * of the mock's `query()` and `liveQuery()` carry only the fields this
   * configuration puts into the summary buffer (MindooDB's defaults when
   * unset), so apps notice nested or oversized fields missing from query
   * results the same way they would in Haven.
   */
  summarySetup?: MindooDBAppSummarySetup | null;
  /**
   * Back every document with a real Automerge document, like Haven: `update`
   * applies `set`/`unset`, `json` (at `json.baseHeads`) and `text` patches as
   * Automerge changes, heads are real Automerge heads, and `applyRemoteUpdate`
   * on the controller writes as another device so concurrent edits truly
   * merge. Off by default (plain JSON with `mock-head-N` heads).
   */
  automerge?: boolean;
  /**
   * For a family template (`info.family` set, no `familyMemberId`): seed documents
   * per member id. Each listed member starts subscribed.
   */
  familyDocuments?: Record<string, MockSeedDocument[]>;
}

/** Options of `applyRemoteUpdate`. */
export interface MockRemoteUpdateOptions {
  /**
   * Automerge actor id (hex) of the simulated device. Defaults to one fixed
   * "remote" actor; pass different ids to simulate several devices.
   */
  actor?: string;
}

/**
 * Applies `input` as another device would and merges it into the stored
 * document; see `MockMindooDBAppSessionController.applyRemoteUpdate`.
 */
type MockApplyRemoteUpdate = (
  docId: string,
  input: MindooDBAppUpdateDocumentInput,
  options?: MockRemoteUpdateOptions,
) => Promise<MindooDBAppDocument>;

/**
 * Stands in for the host-owned sealed channel.
 *
 * The mock carries no crypto: Haven does the key exchange and the AES sealing
 * for real, and a test host has no identity key to do it with. What a test can
 * exercise is the shape apps actually depend on — that a declined channel is an
 * ordinary `ok: false`, and that a request round-trips plain JSON.
 */
export interface MockSealedChannelOptions {
  /** When true, `openSealedChannel` resolves `{ ok: false, reason: "declined" }`. */
  declined?: boolean;
  /** Username reported by a successfully opened channel. Defaults to the launch context user. */
  username?: string;
  /** Handles each `sealedChannelRequest`. Without it, requests throw. */
  onRequest?: (input: {
    baseUrl: string;
    path: string;
    payload: unknown;
  }) => MaybePromise<unknown>;
}

/** A mail account for `session.accounts` in tests. */
export interface MockMailAccount {
  id: string;
  kind: MindooDBAppAccountSummary["kind"];
  label: string;
  address: string;
  services: MindooDBAppAccountSummary["services"];
  /** How each part is connected (`summary.sections`); omitted like an older Haven. */
  sections?: MindooDBAppAccountSummary["sections"];
  /** The JMAP session `accounts.jmapSession` returns. */
  session(): MindooDBAppJmapSession;
  /**
   * Answers `accounts.jmap`. Gets the scopes this app holds, so a test can answer
   * like Haven does when a method is not covered (`forbidden`).
   */
  jmap(request: MindooDBAppJmapRequest, scopes: MindooDBAppAccountScope[]): MaybePromise<MindooDBAppJmapResponse>;
  uploadBlob?(input: { name: string; type: string; data: Uint8Array }): MaybePromise<{ blobId: string; type: string; size: number }>;
  downloadBlob?(input: { blobId: string; name?: string; type?: string }): MaybePromise<{ name: string; type: string; data: Uint8Array }>;
}

/** Rejects like Haven's bridge errors: `code` (and `name`) carry the reason. */
function mockBridgeError(code: string, message: string): Error {
  return Object.assign(new Error(message), { name: code, code });
}

/** Rejects like Haven's bridge errors: `code` (and `name`) carry the reason. */
function mockAccountError(code: string, message: string): Error {
  return Object.assign(new Error(message), { name: code, code });
}

function mockAccountSummary(account: MockMailAccount, scopes: MindooDBAppAccountScope[]): MindooDBAppAccountSummary {
  return {
    id: account.id,
    kind: account.kind,
    label: account.label,
    address: account.address,
    scopes: [...scopes],
    services: [...account.services],
    ...(account.sections ? { sections: structuredClone(account.sections) } : {}),
  };
}

export interface CreateMockMindooDBAppSessionOptions {
  launchContext?: Partial<MindooDBAppLaunchContext>;
  /** Start state and free bytes of `session.localFiles` (default: available, 10 GB). */
  localFiles?: { state?: MindooDBAppLocalFilesState; available?: number | null };
  /** `session.ink`: recognition mode and language states (default: native, `de-DE` + `en-US` installed). */
  ink?: MockInkOptions;
  databases?: MockMindooDBAppDatabaseDefinition[];
  onDisconnect?: () => MaybePromise<void>;
  sealedChannel?: MockSealedChannelOptions;
  /**
   * Answer for `session.proposeApp`, standing in for the user's decision in the
   * real host's consent dialog. Omitted means declined.
   */
  proposeApp?: (input: MindooDBAppProposeAppInput) => MindooDBAppProposeAppResult;
  /** What `session.keys.status` answers per key; `held` (shared) by default. */
  keyStatus?: (keyId: string) => MindooDBAppKeyStatusResult;
  /** What `session.keys.create` answers; by default the status with `done: false` (nobody confirmed). */
  createKey?: (keyId: string) => MindooDBAppKeyCreateResult;
  /** What `session.openSettings` answers; `opened` by default. */
  openSettings?: (input: MindooDBAppOpenSettingsInput) => MindooDBAppOpenSettingsResult;
  /** What `session.requestDatabases` answers; declined by default. */
  requestDatabases?: (input: MindooDBAppRequestDatabasesInput) => MindooDBAppRequestDatabasesResult;
  /** Initial contents of `session.storage`. */
  storage?: Record<string, string>;
  /**
   * Reject calls a database was not granted, like Haven does (a `forbidden` error;
   * `documents.canCreate()` and friends answer `allowed: false`). Off by default so
   * existing tests keep passing; turn it on to test how an app handles missing rights.
   */
  enforceCapabilities?: boolean;
  /**
   * Usernames `directory.listUsers()` returns on every database (Haven's directory is
   * tenant-wide), e.g. `generateDirectoryUsers(120)`. A database's own
   * `methods.directory` still wins.
   */
  directoryUsers?: readonly string[];
  /**
   * First, last and display names for `directory.lookupUsers` and
   * `directory.searchUsers`, as an admin entered them in Haven. Their usernames
   * join `directoryUsers`.
   */
  directoryPeople?: readonly MindooDBAppDirectoryPerson[];
  /**
   * MindooMail gateway configuration documents of the tenant. `directory.mailGateways()`
   * and `directory.mailAddressesFor()` answer them as Haven does, with `ownAddresses`
   * and `isDefault` for the launch context's `user.username`.
   */
  mailGateways?: readonly MindooDBAppMailGatewayConfig[];
  /**
   * Busy times members published, for `calendar.freeBusy()` on every database (it is
   * tenant-wide in Haven). People not listed answer `"unknown"`; `state: "unpublished"`
   * answers without times. Busy times are clipped to the asked range and merged, and
   * `computedAt` defaults to the time of the call. `level` and `events` answer
   * `calendar.colleagueEvents()` / `calendar.sharedCalendars()` (calendar sharing).
   */
  freeBusy?: readonly MockFreeBusyPerson[];
  /**
   * Automerge actor (hex) of the app's writes in `automerge: true` databases. Mocks
   * that are synced with each other (`syncMockReplicas`, the test host's two-user
   * mode) need distinct actors, like two devices.
   */
  automergeActor?: string;
  /** What `session.components.list` offers; see `closeEmbed` on the controller. */
  components?: MindooDBAppComponentInfo[];
  /** Called whenever the app opens, moves or closes an embed. */
  onEmbedChange?: (embeds: readonly MockEmbedState[]) => void;
  /**
   * For an app under test that runs as a component: answers its
   * `session.embedding.lookup` (documents a reference may point at), as Haven would
   * from the host's database. No results without it.
   */
  embeddingLookup?: MockEmbedHostOptions["embeddingLookup"];
  /**
   * Plays the user for `session.embeds.requestAccess`: returns the pairs allowed of
   * those Haven would ask for. Without it every pair is allowed.
   */
  embedAccess?: MockEmbedHostOptions["embedAccess"];
  /** Plays the components for `embed.inspect` and save checks (see `MockEmbedHostOptions`). */
  embedInspection?: MockEmbedHostOptions["embedInspection"];
  /** Plays the components for `embed.callTool`. */
  embedTools?: MockEmbedHostOptions["embedTools"];
  /** What `session.getDevice` returns; two mocks with different ids play two devices. */
  device?: MindooDBAppDeviceInfo;
  /** What `session.getMediaGateway` returns; none by default. */
  mediaGateway?: MindooDBAppMediaGateway | null;
  /**
   * What `session.getEventGateway` returns; none by default. Build the
   * addresses with `eventSiteOrigin` to play a shared gateway; set
   * `gatewayUsername` (canonical, `CN=events-gateway/O=acme`) to play a host
   * that names the gateway's directory user.
   */
  eventGateway?: MindooDBAppEventGateway | null;
  /**
   * Mail accounts the user has connected in Haven, for `session.accounts`. None are
   * granted at the start; `accounts.request` grants them (see `accountRequest`).
   */
  accounts?: MockMailAccount[];
  /**
   * Plays the user in Haven's account dialog: the account ids to grant, or `null` to
   * decline. Default: the first offered account (all of them with `multiple`).
   */
  accountRequest?: (input: MindooDBAppAccountRequestInput, offered: MockMailAccount[]) => string[] | null;
  /** Plays the components for `embed.export`. */
  embedExport?: MockEmbedHostOptions["embedExport"];
  /** Plays the components for `embed.request`. */
  embedMessages?: MockEmbedHostOptions["embedMessages"];
  /** For an app under test that runs as a component: plays its host for `embedding.request`. */
  embeddingMessages?: MockEmbedHostOptions["embeddingMessages"];
  /** For an app under test that runs as a component: the host's variables at start. */
  embeddingVariables?: MockEmbedHostOptions["embeddingVariables"];
  /** Plays the user when a save check found only warnings; default: save anyway. */
  confirmSaveWarnings?: MockEmbedHostOptions["confirmSaveWarnings"];
  /** For an app under test that runs as a component: its host's checks (`embedding.validate`). */
  embeddingValidation?: MockEmbedHostOptions["embeddingValidation"];
  /**
   * Answer `embeds.open` with a `container` like a current Haven: with this page
   * for the SDK to frame (e.g. `about:blank`). Without it the host behaves like an
   * older Haven and the component is laid over the container.
   */
  embedFrameUrl?: string;
}

/**
 * Test usernames in Haven's canonical form: `CN=Test User 001/O=Test`, …
 * Enough of them (e.g. 120) exercise the paging of `directory.listUsers({ … })`.
 */
export function generateDirectoryUsers(
  count: number,
  options: { prefix?: string; organization?: string } = {},
): string[] {
  const prefix = options.prefix ?? "Test User";
  const organization = options.organization ?? "Test";
  const width = String(Math.max(count, 1)).length;
  return Array.from(
    { length: count },
    (_, index) => `CN=${prefix} ${String(index + 1).padStart(width, "0")}/O=${organization}`,
  );
}

/** Haven's menu in tests: what the app asked to show, and the user's choice. */
export interface MockMenusController {
  /** The open menu's request, or `null`. */
  current(): MindooDBAppShowMenuInput | null;
  /** The user picks an item; items with `clipboard` act on {@link MockClipboardController} like Haven. */
  select(itemId: string): void;
  /** The user clicks outside. */
  dismiss(): void;
}

export interface MockMindooDBAppSessionController {
  bridge: MindooDBAppBridge;
  session: MindooDBAppSession;
  getLaunchContext(): MindooDBAppLaunchContext;
  setLaunchContext(
    patch?: Partial<MindooDBAppLaunchContext>,
  ): MindooDBAppLaunchContext;
  getLicensedProducts(): string[];
  /** Every `proposeApp` call the app under test made, in order. */
  proposedApps: MindooDBAppProposeAppInput[];
  /** Every `requestDatabases` call the app under test made, in order. */
  requestedDatabases: MindooDBAppRequestDatabasesInput[];
  /** Every `openSettings` call the app under test made, in order. */
  openedSettings: MindooDBAppOpenSettingsInput[];
  /** Every `keys.status` / `keys.create` call the app under test made, in order. */
  keyCalls: Array<{ method: "status" | "create"; keyId: string }>;
  /** Every `openHavenView` call the app under test made, in order. */
  openedHavenViews: MindooDBAppHavenView[];
  listDatabases(): MindooDBAppDatabaseInfo[];
  setDatabases(definitions: MockMindooDBAppDatabaseDefinition[]): void;
  /**
   * Replaces the capabilities of one mapped database. Takes effect on the next call
   * (with `enforceCapabilities`) and in the launch context; apps that read the
   * capabilities once at start see the change after a reload.
   */
  setCapabilities(databaseId: string, capabilities: MindooDBAppCapability[]): void;
  /** Turns the capability checks on or off (see `enforceCapabilities`). */
  setEnforceCapabilities(enforce: boolean): void;
  /** Replaces the directory's usernames (see `directoryUsers`). */
  setDirectoryUsers(users: readonly string[]): void;
  /** Replaces the directory's names (see `directoryPeople`). */
  setDirectoryPeople(people: readonly MindooDBAppDirectoryPerson[]): void;
  /** Replaces the gateway configuration documents (see `mailGateways`). */
  setMailGateways(configs: readonly MindooDBAppMailGatewayConfig[]): void;
  /** Replaces the published busy times (see `freeBusy`). */
  setFreeBusy(people: readonly MockFreeBusyPerson[]): void;
  /**
   * Writes `input` to a document as another device would, then syncs it in:
   * live queries update like after any write. With `automerge: true` on the
   * database the edit is made by a different Automerge actor on the history
   * up to `input.json.baseHeads` (the current state when omitted) and merged,
   * so it is truly concurrent to app writes at the same heads. Without it, it
   * is a plain update. Bypasses capability checks (it is not the app writing).
   */
  applyRemoteUpdate(
    databaseId: string,
    docId: string,
    input: MindooDBAppUpdateDocumentInput,
    options?: MockRemoteUpdateOptions,
  ): Promise<MindooDBAppDocument>;
  emitThemeChange(theme: MindooDBAppHostTheme): void;
  emitViewportChange(viewport: MindooDBAppViewport): void;
  /** Whether the app asked for {@link MindooDBAppSession.setEdgeToEdge}. */
  isEdgeToEdge(): boolean;
  /** What the app last asked for with {@link MindooDBAppSession.setFloating}, or null. */
  getFloatingRequest(): MindooDBAppFloatingInput | null;
  /** Tells the app that Haven now shows (or no longer shows) it floating. */
  emitFloatingChange(floating: boolean): void;
  /** Tells the app that the user took changes back, see {@link MindooDBAppSession.onDocumentsReverted}. */
  emitDocumentsReverted(event: MindooDBAppDocumentsRevertedEvent): void;
  emitUiPreferencesChange(uiPreferences: MindooDBAppUiPreferences): void;
  emitLocaleChange(locale: string): void;
  /** Runs the app's `onBeforeClose` listeners, as the host does before a teardown. */
  emitBeforeClose(): Promise<void>;
  /** Sets whether this mock launch has host focus and notifies listeners. */
  emitHostFocusChange(focused: boolean): void;
  resolveDrag(result: MindooDBAppDragStartResult): void;
  getDragProfile(): MindooDBAppDragProfile | null;
  /**
   * Hands content to the app as Haven does after the user picked it in the
   * "send to app" picker. Waits until the app registered `onIncomingContent`
   * and resolves with the handler's result.
   */
  emitIncomingContent(input: MockIncomingContentInput): Promise<MindooDBAppIncomingResult>;
  /** Reminders the app scheduled (`session.reminders.schedule`) that were not tapped or cancelled. */
  listReminders(): MindooDBAppReminder[];
  /** What `session.localFiles.state()` answers; other states make every other call fail with it. */
  setLocalFilesState(state: MindooDBAppLocalFilesState): void;
  /** Free bytes `session.localFiles` reports and checks in `create`; null: unknown. */
  setLocalFilesAvailable(bytes: number | null): void;
  /** Files the app keeps through `session.localFiles`, sorted by name. */
  listLocalFiles(): MindooDBAppLocalFileInfo[];
  /** Every `session.accounts.request` input so far, oldest first. */
  getAccountRequests(): MindooDBAppAccountRequestInput[];
  /** Account id → scopes this app holds, as `accounts.request` granted them. */
  getAccountGrants(): Record<string, MindooDBAppAccountScope[]>;
  /**
   * As if the user tapped this reminder (`"open"`) or pressed "Done": delivered
   * to `session.reminders.onOpened` (held until registered).
   */
  emitReminderOpened(id: string, action?: "open" | "done"): Promise<void>;
  /**
   * As if the user ran this `actions` entry from iOS Shortcuts: delivered to
   * `session.actions.onInvoked` (held until registered).
   */
  emitActionInvoked(id: string, text?: string): Promise<void>;
  /**
   * As if Haven ran a background task of this kind (`backgroundTasks` in
   * haven-app.json): waits up to `timeoutMs` for `session.backgroundTasks.onRun`
   * to register a handler, runs it and reports how it ended.
   */
  runBackgroundTask(kind: string, timeoutMs?: number): Promise<{ ok: boolean; error?: string }>;
  /** `session.links`: open a link to the app as the user would, and the links it created. */
  readonly links: MockLinksController;
  /** `session.apps` (sending to other apps): targets to offer, sends made. */
  readonly apps: MockSendAppsController;
  /** Haven's shelf (`session.shelf.pick`): items to put on it, picks the app made. */
  readonly shelf: MockShelfController;
  /** `session.clipboard` and menu items with `clipboard`: status, contents, writes. */
  readonly clipboard: MockClipboardController;
  /** Haven's menu (`session.menus.show`): what is open, and the user's choice. */
  readonly menus: MockMenusController;
  /** `session.live`: messages the app sent, and messages "from others". */
  readonly live: MockLiveController;
  readonly guests: MockGuestsController;
  /** `session.transfer`: availability, pace and the offers of this session. */
  readonly transfer: MockTransferController;
  /** `session.ink`: what recognition answers, language states, download progress. */
  readonly ink: MockInkController;
  /** Every `session.pdf.sign` request so far, oldest first. */
  getPdfSignRequests(): MindooDBAppPdfSignInput[];
  /** What the next `session.pdf.sign` calls answer; see {@link MockPdfSignOutcome}. */
  setPdfSignOutcome(outcome: MockPdfSignOutcome): void;
  /** Every `session.files.share` call so far, oldest first. */
  getShareRequests(): MockShareRequest[];
  /** What the next `session.files.share` calls answer; see {@link MockShareOutcome}. */
  setShareOutcome(outcome: MockShareOutcome): void;
  /** Every `session.files.print` call so far, oldest first. */
  getPrintRequests(): MindooDBAppShareFilePayload[];
  /** What the next `session.files.print` calls answer; see {@link MockPrintOutcome}. */
  setPrintOutcome(outcome: MockPrintOutcome): void;
  /** Embeds the app has open (`session.embeds.open`). */
  listEmbeds(): MockEmbedState[];
  /** Every `session.embeds.requestAccess` input so far, oldest first. */
  getEmbedAccessRequests(): MindooDBAppEmbedAccessInput[];
  /** Closes an embed as Haven does when the component finishes or the user closes it. */
  closeEmbed(embedId: string, reason?: MindooDBAppEmbedCloseReason, result?: unknown): void;
  /** Replaces what `session.components.list` offers. */
  setComponents(components: MindooDBAppComponentInfo[]): void;
  /** For an app under test that runs as a component: its `session.embedding` call. */
  getEmbeddingFinish(): MockEmbeddingFinish | null;
  /** As if the embedded component reported (un)saved changes; the app's embed follows. */
  setEmbedDirty(embedId: string, dirty: boolean): void;
  /** As if the embedded component registered these agent tools (names without prefix). */
  setEmbedAgentTools(embedId: string, names: string[] | null, options?: { enabled?: boolean }): void;
  /** Makes the app's next `embed.save()` fail with this message. */
  failNextEmbedSave(message: string): void;
  /** For an app under test that runs as a component: its last `embedding.setDirty`. */
  getEmbeddingDirty(): boolean | undefined;
  /** For an app under test that runs as a component: asks it to save, as its host would. */
  requestEmbeddingSave(): Promise<void>;
  /**
   * As if the embedded component asked before saving (`embedding.validate`): runs
   * the app's `onBeforeSave` check and resolves as Haven would.
   */
  validateEmbed(embedId: string, options?: { interactive?: boolean }): Promise<MindooDBAppEmbedValidation>;
  /** As if the embedded component saved: the app's `onAfterSave` listeners run. */
  notifyEmbedSaved(embedId: string): void;
  /** What the app asked of this embed's component (`inspect`, `showIssues`, `reveal`, `callTool`). */
  getEmbedRequests(embedId: string): MockEmbedRequest[];
  /** For an app under test that runs as a component: asks it to describe its document, as its host would. */
  requestEmbeddingInspection(request?: MindooDBAppInspectRequest): Promise<MindooDBAppInspectionBase>;
  /** For an app under test that runs as a component: hands it the host's issues. */
  requestEmbeddingShowIssues(issues: MindooDBAppIssue[]): Promise<void>;
  /** For an app under test that runs as a component: asks it to scroll to `anchor`. */
  requestEmbeddingReveal(anchor: MindooDBAppInspectAnchor): Promise<void>;
  /** For an app under test that runs as a component: its `embedding.validate` calls so far. */
  getEmbeddingValidations(): Array<{ interactive: boolean; result: MindooDBAppEmbedValidation }>;
  /** For an app under test that runs as a component: how often it reported a save (`embedding.save`). */
  getEmbeddingSaveCount(): number;
  /** For an app under test that runs as a component: the host changes its variables. */
  requestEmbeddingVariables(variables: MindooDBAppEmbedVariable[]): Promise<void>;
  /** For an app under test that runs as a component: asks it for a file (`embed.export`). */
  requestEmbeddingExport(request: MindooDBAppEmbedExportRequest): Promise<File>;
  /**
   * As if the component sent the app (as a host) a message, `session.embedding.request`;
   * resolves with the answer of the app's `embed.onRequest`.
   */
  sendFromEmbed(embedId: string, message: MindooDBAppEmbedMessage): Promise<unknown>;
  /** For an app under test that runs as a component: its host sends a message (`embed.request`). */
  requestEmbeddingMessage(message: MindooDBAppEmbedMessage): Promise<unknown>;
  /** For an app under test that runs as a component: its `embedding.request` messages so far. */
  getEmbeddingMessages(): MindooDBAppEmbedMessage[];
}

export type { MockEmbeddingFinish, MockEmbedRequest, MockEmbedState } from "./mockEmbeds.js";

/** Content for `emitIncomingContent`. */
export interface MockIncomingContentInput {
  acceptId?: string;
  source?: MindooDBAppIncomingSource;
  items: Array<
    | { file: Blob; path?: string; name?: string }
    | { text: string; path?: string }
    | { url: string; path?: string }
  >;
  /** Content another app sent: its offers by type (`source` defaults to `app`). */
  offers?: Record<string, string>;
  from?: MindooDBAppIncomingSender;
}

function buildMockIncomingContent(input: MockIncomingContentInput, deliveryId: string): MindooDBAppIncomingContent {
  return {
    deliveryId,
    acceptId: input.acceptId ?? "default",
    source: input.source ?? (input.from ? "app" : "picker"),
    ...(input.offers ? { offers: { ...input.offers } } : {}),
    ...(input.from ? { from: { ...input.from } } : {}),
    items: input.items.map((entry, index): MindooDBAppIncomingItem => {
      const itemId = `${deliveryId}-${index + 1}`;
      if ("file" in entry) {
        const name = entry.path ?? entry.name ?? ((entry.file as File).name || `file-${index + 1}`);
        return {
          itemId,
          path: name,
          kind: "file",
          type: entry.file.type || "application/octet-stream",
          size: entry.file.size,
          read: async () => entry.file,
          readText: async () => await entry.file.text(),
        };
      }
      const isUrl = "url" in entry;
      const text = isUrl ? entry.url : entry.text;
      return {
        itemId,
        path: entry.path ?? (isUrl ? "link.url" : "text.txt"),
        kind: isUrl ? "url" : "text",
        type: isUrl ? "text/uri-list" : "text/plain",
        size: new Blob([text]).size,
        text,
        read: async () => new Blob([text], { type: isUrl ? "text/uri-list" : "text/plain" }),
        readText: async () => text,
      };
    }),
  };
}

export {
  createEvaluatingViewNavigator,
  loadMindoodbForTesting,
  type EvaluatingViewDocument,
} from "./evaluatingViewNavigator.js";

/** The mock state behind each controller, for `syncMockReplicas`. */
const replicaStates = new WeakMap<object, MockSessionState>();

type MockReplica = MockMindooDBAppSessionController | FakeBridgeHostController;

function sameMockHeads(a: MockStoredDocument | undefined, b: MockStoredDocument | undefined) {
  const x = a?.heads ?? [];
  const y = b?.heads ?? [];
  return x.length === y.length && x.every((head) => y.includes(head));
}

/**
 * How many documents differ between two mocks (missing on one side, other heads, or
 * deleted on one side only): what `syncMockReplicas` would bring over.
 */
export function mockReplicaDifferences(a: MockReplica, b: MockReplica): number {
  const left = replicaStates.get(a)?.replicaStores();
  const right = replicaStates.get(b)?.replicaStores();
  if (!left || !right) throw new Error("syncMockReplicas: not a mock controller");
  let count = 0;
  for (const [databaseId, docsA] of left) {
    const docsB = right.get(databaseId);
    if (!docsB) continue;
    for (const id of new Set([...docsA.keys(), ...docsB.keys()])) {
      const x = docsA.get(id);
      const y = docsB.get(id);
      if (!x || !y || x.isDeleted !== y.isDeleted || !sameMockHeads(x, y)) count += 1;
    }
  }
  return count;
}

/**
 * Syncs two mocks like two Haven devices: every document of every database both have
 * is merged both ways (Automerge histories with `automerge: true`, so concurrent edits
 * merge as in Haven; otherwise the newer copy wins), deletions spread, and attachments
 * missing on one side are copied. Give the mocks distinct `automergeActor`s. Returns
 * the number of documents that changed on either side.
 */
export async function syncMockReplicas(a: MockReplica, b: MockReplica): Promise<number> {
  const stateA = replicaStates.get(a);
  const stateB = replicaStates.get(b);
  if (!stateA || !stateB) throw new Error("syncMockReplicas: not a mock controller");
  let changed = 0;
  for (const [databaseId, docsA] of stateA.replicaStores()) {
    const docsB = stateB.replicaStores().get(databaseId);
    if (!docsB) continue;
    const touchedA = new Set<string>();
    const touchedB = new Set<string>();
    for (const id of new Set([...docsA.keys(), ...docsB.keys()])) {
      const x = docsA.get(id);
      const y = docsB.get(id);
      if (x && y && x.isDeleted === y.isDeleted && sameMockHeads(x, y)) continue;
      changed += 1;
      let merged: MockStoredDocument;
      if (x?.automergeBinary && y?.automergeBinary) {
        const doc = Automerge.merge(Automerge.load<Record<string, unknown>>(x.automergeBinary), Automerge.load(y.automergeBinary));
        merged = { ...x, ...y, attachments: structuredClone(x.attachments ?? y.attachments ?? []) } as MockStoredDocument;
        persistMockAutomergeDocument(merged, doc);
      } else if (x && y) {
        merged = structuredClone((x.updatedAt ?? "") >= (y.updatedAt ?? "") ? x : y);
      } else {
        merged = structuredClone((x ?? y)!);
      }
      merged.isDeleted = Boolean(x?.isDeleted || y?.isDeleted);
      merged.updatedAt = new Date().toISOString();
      if (!x || !sameMockHeads(x, merged) || x.isDeleted !== merged.isDeleted) {
        docsA.set(id, structuredClone(merged));
        touchedA.add(id);
      }
      if (!y || !sameMockHeads(y, merged) || y.isDeleted !== merged.isDeleted) {
        docsB.set(id, structuredClone(merged));
        touchedB.add(id);
      }
    }
    // attachments, through the attachment API of each side (e.g. createMemoryAttachments)
    const dbA = stateA.getDatabase(databaseId);
    const dbB = stateB.getDatabase(databaseId);
    for (const id of new Set([...docsA.keys()])) {
      if (docsA.get(id)?.isDeleted) continue;
      for (const [from, to, touched] of [
        [dbA, dbB, touchedB],
        [dbB, dbA, touchedA],
      ] as const) {
        const have = new Set((await to.attachments.list(id).catch(() => [])).map((f) => f.fileName));
        for (const file of await from.attachments.list(id).catch(() => [])) {
          if (have.has(file.fileName)) continue;
          const reader = await from.attachments.openReadStream(id, file.fileName);
          const writer = await to.attachments.openWriteStream(id, file.fileName, file.mimeType);
          for (let chunk = await reader.read(); chunk !== null; chunk = await reader.read()) await writer.write(chunk);
          await reader.close();
          await writer.close();
          touched.add(id);
        }
      }
    }
    if (touchedA.size) stateA.notifyReplicaChange(databaseId);
    if (touchedB.size) stateB.notifyReplicaChange(databaseId);
  }
  return changed;
}

export function createMockMindooDBAppSession(
  options: CreateMockMindooDBAppSessionOptions = {},
): MockMindooDBAppSessionController {
  const state = createMockSessionState(options);
  const controller: MockMindooDBAppSessionController = {
    bridge: state.bridge,
    session: state.session,
    getLaunchContext: state.getLaunchContext,
    setLaunchContext: state.setLaunchContext,
    getLicensedProducts: state.getLicensedProducts,
    proposedApps: state.proposedApps,
    requestedDatabases: state.requestedDatabases,
    openedSettings: state.openedSettings,
    keyCalls: state.keyCalls,
    openedHavenViews: state.openedHavenViews,
    listDatabases: state.listDatabaseInfos,
    setDatabases: state.setDatabases,
    setCapabilities: state.setCapabilities,
    setEnforceCapabilities: state.setEnforceCapabilities,
    setDirectoryUsers: state.setDirectoryUsers,
    setDirectoryPeople: state.setDirectoryPeople,
    setMailGateways: state.setMailGateways,
    setFreeBusy: state.setFreeBusy,
    applyRemoteUpdate: state.applyRemoteUpdate,
    emitThemeChange: state.emitThemeChange,
    emitViewportChange: state.emitViewportChange,
    isEdgeToEdge: state.isEdgeToEdge,
    getFloatingRequest: state.getFloatingRequest,
    emitFloatingChange(floating: boolean) {
      state.setFloatingShown(floating);
    },
    emitDocumentsReverted: state.emitDocumentsReverted,
    emitUiPreferencesChange: state.emitUiPreferencesChange,
    emitLocaleChange: state.emitLocaleChange,
    emitBeforeClose: state.emitBeforeClose,
    emitHostFocusChange(focused: boolean) {
      state.setHostFocused(focused);
    },
    resolveDrag: state.resolveDrag,
    getDragProfile: state.getDragProfile,
    emitIncomingContent: state.emitIncomingContent,
    listReminders: state.listReminders,
    setLocalFilesState: state.setLocalFilesState,
    setLocalFilesAvailable: state.setLocalFilesAvailable,
    listLocalFiles: state.listLocalFiles,
    getAccountRequests: state.getAccountRequests,
    getAccountGrants: state.getAccountGrants,
    emitReminderOpened: state.emitReminderOpened,
    emitActionInvoked: state.emitActionInvoked,
    runBackgroundTask: state.runBackgroundTask,
    links: state.links.controller,
    apps: state.sendApps.controller,
    shelf: state.shelf.controller,
    clipboard: state.clipboard.controller,
    menus: state.menusController,
    live: state.live.controller,
    guests: state.guests.controller,
    transfer: state.transfer.controller,
    ink: state.ink.controller,
    getPdfSignRequests: state.getPdfSignRequests,
    setPdfSignOutcome: state.setPdfSignOutcome,
    getShareRequests: state.getShareRequests,
    getPrintRequests: state.getPrintRequests,
    setPrintOutcome: state.setPrintOutcome,
    setShareOutcome: state.setShareOutcome,
    listEmbeds: () => state.embedHost.listEmbeds(),
    getEmbedAccessRequests: () => state.embedHost.getAccessRequests(),
    closeEmbed: (embedId, reason, result) => state.embedHost.closeEmbed(embedId, reason, result),
    setComponents: (components) => state.embedHost.setComponents(components),
    getEmbeddingFinish: () => state.embedHost.getEmbeddingFinish(),
    setEmbedDirty: (embedId, dirty) => state.embedHost.setEmbedDirty(embedId, dirty),
    setEmbedAgentTools: (embedId, names, toolOptions) => state.embedHost.setEmbedAgentTools(embedId, names, toolOptions),
    failNextEmbedSave: (message) => state.embedHost.failNextSave(message),
    getEmbeddingDirty: () => state.embedHost.getEmbeddingDirty(),
    requestEmbeddingSave: () => state.embedHost.requestEmbeddingSave(),
    validateEmbed: (embedId, validateOptions) => state.embedHost.validateEmbed(embedId, validateOptions),
    notifyEmbedSaved: (embedId) => state.embedHost.notifyEmbedSaved(embedId),
    getEmbedRequests: (embedId) => state.embedHost.getEmbedRequests(embedId),
    requestEmbeddingInspection: (request) => state.embedHost.requestEmbeddingInspection(request),
    requestEmbeddingShowIssues: (issues) => state.embedHost.requestEmbeddingShowIssues(issues),
    requestEmbeddingReveal: (anchor) => state.embedHost.requestEmbeddingReveal(anchor),
    getEmbeddingValidations: () => state.embedHost.getEmbeddingValidations(),
    getEmbeddingSaveCount: () => state.embedHost.getEmbeddingSaveCount(),
    requestEmbeddingVariables: (variables) => state.embedHost.requestEmbeddingVariables(variables),
    requestEmbeddingExport: (request) => state.embedHost.requestEmbeddingExport(request),
    sendFromEmbed: (embedId, message) => state.embedHost.sendFromEmbed(embedId, message),
    requestEmbeddingMessage: (message) => state.embedHost.requestEmbeddingMessage(message),
    getEmbeddingMessages: () => state.embedHost.getEmbeddingMessages(),
  };
  replicaStates.set(controller, state);
  return controller;
}

export function createMockMindooDBAppBridge(
  options: CreateMockMindooDBAppSessionOptions = {},
): MockMindooDBAppSessionController {
  return createMockMindooDBAppSession(options);
}

export type FakeBridgeRequestHandler = (
  params: unknown,
  context: {
    host: FakeBridgeHostController;
    request: MindooDBAppBridgeRpcRequest;
    port: MessagePort;
  },
) => MaybePromise<unknown>;

export type FakeBridgePortMessageHandler = (
  message: Exclude<MindooDBAppBridgePortMessage, MindooDBAppBridgeRpcRequest>,
  context: {
    host: FakeBridgeHostController;
    port: MessagePort;
  },
) => MaybePromise<boolean | void>;

/** How the fake host answered one RPC request (see `onResponse`). */
export type FakeBridgeRpcResponse =
  | { ok: true; result: unknown; durationMs: number }
  | { ok: false; error: MindooDBAppBridgeErrorPayload; durationMs: number };

export interface CreateFakeBridgeHostOptions extends CreateMockMindooDBAppSessionOptions, MockAgentHostOptions {
  windowMode?: "parent" | "opener";
  /** Called when the app's agent tools, context or exchange files change, and after each tool call. */
  onAgentChange?: () => void;
  requestHandlers?: Record<string, FakeBridgeRequestHandler>;
  /** Called for every RPC request the app sends, before it is answered. */
  onRequest?: (request: MindooDBAppBridgeRpcRequest) => void;
  /** Called with the answer to every RPC request, right after it was sent. */
  onResponse?: (
    request: MindooDBAppBridgeRpcRequest,
    response: FakeBridgeRpcResponse,
  ) => void;
  onPortMessage?: FakeBridgePortMessageHandler;
}

export interface FakeBridgeHostController {
  bridge: MindooDBAppBridge;
  session: MindooDBAppSession;
  readonly launchId: string;
  readonly requests: ReadonlyArray<MindooDBAppBridgeRpcRequest>;
  /** Every `apps.propose` call the app under test made, in order. */
  readonly proposedApps: ReadonlyArray<MindooDBAppProposeAppInput>;
  /** Every `session.requestDatabases` call the app under test made, in order. */
  readonly requestedDatabases: ReadonlyArray<MindooDBAppRequestDatabasesInput>;
  /** Every `session.openSettings` call the app under test made, in order. */
  readonly openedSettings: ReadonlyArray<MindooDBAppOpenSettingsInput>;
  /** Every `keys.status` / `keys.create` call the app under test made, in order. */
  readonly keyCalls: ReadonlyArray<{ method: "status" | "create"; keyId: string }>;
  /** Every `session.openHavenView` call the app under test made, in order. */
  readonly openedHavenViews: ReadonlyArray<MindooDBAppHavenView>;
  install(): void;
  /**
   * Answers a `mindoodb-app:connect` handshake received some other way than through
   * `install()` — in a real browser, from the app frame's `message` event
   * (`host.acceptConnection(event.data, event.ports)`). Returns `false` for messages
   * that are not a handshake for this launch.
   */
  acceptConnection(message: unknown, transfer?: readonly Transferable[]): boolean;
  dispose(): void;
  emitThemeChange(theme: MindooDBAppHostTheme): void;
  emitViewportChange(viewport: MindooDBAppViewport): void;
  emitUiPreferencesChange(uiPreferences: MindooDBAppUiPreferences): void;
  emitLocaleChange(locale: string): void;
  emitHostFocusChange(focused: boolean): void;
  /** Tells the app that Haven now shows (or no longer shows) it floating. */
  emitFloatingChange(floating: boolean): void;
  /** Tells the app that the user took changes back, see {@link MindooDBAppSession.onDocumentsReverted}. */
  emitDocumentsReverted(event: MindooDBAppDocumentsRevertedEvent): void;
  /** Push a live-query result to connected apps, as the Haven host would. */
  emitQueryResult(subscriptionId: string, result: MindooDBAppQueryResult): void;
  /** Push a navigator view-changed event to connected apps. */
  emitViewChanged(navigatorId: string, stats: MindooDBAppViewUpdateStats): void;
  /**
   * Ask connected apps to flush before teardown, as the Haven host does. Resolves `true`
   * when every port acknowledged and `false` when the grace period ran out.
   */
  requestBeforeClose(timeoutMs?: number): Promise<boolean>;
  postPortMessage(
    message: MindooDBAppBridgePortMessage,
    transfer?: Transferable[],
  ): void;
  setRequestHandler(method: string, handler: FakeBridgeRequestHandler): void;
  clearRequestHandler(method: string): void;
  listDatabases(): MindooDBAppDatabaseInfo[];
  /** See {@link MockMindooDBAppSessionController.setCapabilities}. */
  setCapabilities(databaseId: string, capabilities: MindooDBAppCapability[]): void;
  /** See {@link CreateMockMindooDBAppSessionOptions.enforceCapabilities}. */
  setEnforceCapabilities(enforce: boolean): void;
  getEnforceCapabilities(): boolean;
  /** See {@link CreateMockMindooDBAppSessionOptions.directoryUsers}. */
  setDirectoryUsers(users: readonly string[]): void;
  getDirectoryUsers(): string[];
  /** See {@link CreateMockMindooDBAppSessionOptions.directoryPeople}. */
  setDirectoryPeople(people: readonly MindooDBAppDirectoryPerson[]): void;
  /** See {@link CreateMockMindooDBAppSessionOptions.mailGateways}. */
  setMailGateways(configs: readonly MindooDBAppMailGatewayConfig[]): void;
  /** See {@link CreateMockMindooDBAppSessionOptions.freeBusy}. */
  setFreeBusy(people: readonly MockFreeBusyPerson[]): void;
  /** See {@link MockMindooDBAppSessionController.applyRemoteUpdate}. */
  applyRemoteUpdate(
    databaseId: string,
    docId: string,
    input: MindooDBAppUpdateDocumentInput,
    options?: MockRemoteUpdateOptions,
  ): Promise<MindooDBAppDocument>;
  /** Every `session.pdf.sign` request so far, oldest first. */
  getPdfSignRequests(): MindooDBAppPdfSignInput[];
  /** What the next `session.pdf.sign` calls answer; see {@link MockPdfSignOutcome}. */
  setPdfSignOutcome(outcome: MockPdfSignOutcome): void;
  /** Every `session.files.share` call so far, oldest first. */
  getShareRequests(): MockShareRequest[];
  /** What the next `session.files.share` calls answer; see {@link MockShareOutcome}. */
  setShareOutcome(outcome: MockShareOutcome): void;
  /** Every `session.files.print` call so far, oldest first. */
  getPrintRequests(): MindooDBAppShareFilePayload[];
  /** What the next `session.files.print` calls answer; see {@link MockPrintOutcome}. */
  setPrintOutcome(outcome: MockPrintOutcome): void;
  /** Embeds the app has open (`session.embeds.open`). */
  listEmbeds(): MockEmbedState[];
  /** Every `session.embeds.requestAccess` input so far, oldest first. */
  getEmbedAccessRequests(): MindooDBAppEmbedAccessInput[];
  /** Closes an embed and pushes the `embed-event` to the app. */
  closeEmbed(embedId: string, reason?: MindooDBAppEmbedCloseReason, result?: unknown): void;
  /** For an app under test that runs as a component: its `session.embedding` call. */
  getEmbeddingFinish(): MockEmbeddingFinish | null;
  /** As if the embedded component reported (un)saved changes; pushes the `embed-event`. */
  setEmbedDirty(embedId: string, dirty: boolean): void;
  /**
   * As if the embedded component registered these agent tools (names without prefix);
   * pushes the `embed-event`. `null` or `[]` withdraws them.
   */
  setEmbedAgentTools(embedId: string, names: string[] | null, options?: { enabled?: boolean }): void;
  /** Makes the app's next `embed.save()` fail with this message. */
  failNextEmbedSave(message: string): void;
  /** For an app under test that runs as a component: its last `embedding.setDirty`. */
  getEmbeddingDirty(): boolean | undefined;
  /**
   * For an app under test that runs as a component: pushes the host's save request
   * over the port and resolves or rejects with the app's answer.
   */
  requestEmbeddingSave(): Promise<void>;
  /**
   * As if the embedded component asked before saving (`embedding.validate`): runs
   * the app's `onBeforeSave` check and resolves as Haven would.
   */
  validateEmbed(embedId: string, options?: { interactive?: boolean }): Promise<MindooDBAppEmbedValidation>;
  /** As if the embedded component saved: the app's `onAfterSave` listeners run. */
  notifyEmbedSaved(embedId: string): void;
  /** What the app asked of this embed's component (`inspect`, `showIssues`, `reveal`, `callTool`). */
  getEmbedRequests(embedId: string): MockEmbedRequest[];
  /** For an app under test that runs as a component: asks it to describe its document, as its host would. */
  requestEmbeddingInspection(request?: MindooDBAppInspectRequest): Promise<MindooDBAppInspectionBase>;
  /** For an app under test that runs as a component: hands it the host's issues. */
  requestEmbeddingShowIssues(issues: MindooDBAppIssue[]): Promise<void>;
  /** For an app under test that runs as a component: asks it to scroll to `anchor`. */
  requestEmbeddingReveal(anchor: MindooDBAppInspectAnchor): Promise<void>;
  /** For an app under test that runs as a component: its `embedding.validate` calls so far. */
  getEmbeddingValidations(): Array<{ interactive: boolean; result: MindooDBAppEmbedValidation }>;
  /** For an app under test that runs as a component: how often it reported a save (`embedding.save`). */
  getEmbeddingSaveCount(): number;
  /** For an app under test that runs as a component: the host changes its variables. */
  requestEmbeddingVariables(variables: MindooDBAppEmbedVariable[]): Promise<void>;
  /** For an app under test that runs as a component: asks it for a file (`embed.export`). */
  requestEmbeddingExport(request: MindooDBAppEmbedExportRequest): Promise<File>;
  /**
   * As if the component sent the app (as a host) a message, `session.embedding.request`;
   * resolves with the answer of the app's `embed.onRequest`.
   */
  sendFromEmbed(embedId: string, message: MindooDBAppEmbedMessage): Promise<unknown>;
  /** For an app under test that runs as a component: its host sends a message (`embed.request`). */
  requestEmbeddingMessage(message: MindooDBAppEmbedMessage): Promise<unknown>;
  /** For an app under test that runs as a component: its `embedding.request` messages so far. */
  getEmbeddingMessages(): MindooDBAppEmbedMessage[];
  /**
   * Haven's agent-tool side: the tools and context the app declared, files in the
   * exchange, and `call()` to run a tool as an agent would.
   */
  readonly agent: MockAgentHostController;
  /**
   * Haven's host-owned drag: drop text or files on the app as another app would,
   * and see (and read the files of) the drags the app starts.
   */
  readonly drag: MockDragHostController;
  /** `session.links`: open a link to the app as the user would, and the links it created. */
  readonly links: MockLinksController;
  /** `session.apps` (sending to other apps): targets to offer, sends made. */
  readonly apps: MockSendAppsController;
  /** Haven's shelf (`session.shelf.pick`): items to put on it, picks the app made. */
  readonly shelf: MockShelfController;
  /** `session.clipboard` and menu items with `clipboard`: status, contents, writes. */
  readonly clipboard: MockClipboardController;
  /** Haven's menu (`session.menus.show`): what is open, and the user's choice. */
  readonly menus: MockMenusController;
  /** Content handed to the app over the bridge (`session.onIncomingContent`), with `offers`, `from` and the reply. */
  readonly incoming: MockIncomingBridgeController;
  /** `session.live`: messages the app sent, and messages "from others". */
  readonly live: MockLiveController;
  readonly guests: MockGuestsController;
  /** `session.transfer`: availability, pace and the offers of this session. */
  readonly transfer: MockTransferController;
  /** `session.ink`: what recognition answers, language states, download progress. */
  readonly ink: MockInkController;
}

/** What the fake host's built-in dispatch returns for a method it does not know. */
const NOT_HANDLED = Symbol("not-handled");

export function createFakeBridgeHost(
  options: CreateFakeBridgeHostOptions = {},
): FakeBridgeHostController {
  const state = createMockSessionState(options);
  const customRequestHandlers = new Map(
    Object.entries(options.requestHandlers ?? {}),
  );
  const requests: MindooDBAppBridgeRpcRequest[] = [];
  const connectedPorts = new Set<MessagePort>();
  state.onFamilyChange((change) => {
    connectedPorts.forEach((port) => port.postMessage({ protocol: PROTOCOL, kind: "families-changed", change }));
  });
  state.shelf.onChange(() => {
    connectedPorts.forEach((port) => port.postMessage({ protocol: PROTOCOL, kind: "shelf-changed" }));
  });
  state.shelf.onAvailabilityChange((id, availability) => {
    connectedPorts.forEach((port) => port.postMessage({ protocol: PROTOCOL, kind: "shelf-availability", id, availability }));
  });
  // Open `session.localFiles` writers and readers by handle, as Haven keeps them.
  const localFileHandles = new Map<string, MindooDBAppLocalFileWriter | MindooDBAppLocalFileReader>();
  let nextLocalFileHandle = 0;
  const localFileHandle = <T>(params: Record<string, unknown>): T => {
    const handle = localFileHandles.get(String(params.handle));
    if (!handle) throw localFilesError("closed", "unknown file handle");
    return handle as T;
  };
  const agentHost = createMockAgentHost({
    ...(options.agentToolPrefix !== undefined ? { agentToolPrefix: options.agentToolPrefix } : {}),
    ...(options.agentToolsEnabled !== undefined ? { agentToolsEnabled: options.agentToolsEnabled } : {}),
    ...(options.agentConsent !== undefined ? { agentConsent: options.agentConsent } : {}),
    ...(options.agentInvokeTimeoutMs !== undefined ? { agentInvokeTimeoutMs: options.agentInvokeTimeoutMs } : {}),
    appId: () => state.getLaunchContext().appId,
    embedded: () => Boolean(state.getLaunchContext().embed),
    post(message) {
      // the newest connection is the running app; older ports belong to reloaded frames
      const port = [...connectedPorts].pop();
      if (!port) return false;
      port.postMessage(message);
      return true;
    },
    onChange: () => options.onAgentChange?.(),
  });
  const incomingBridge = createMockIncomingBridge();
  const dragHost = createMockDragHost((message, transfer) => {
    const port = [...connectedPorts].pop();
    if (!port) return false;
    port.postMessage(message, transfer ?? []);
    return true;
  });
  state.embedHost.onClosed((event) => {
    connectedPorts.forEach((port) =>
      port.postMessage({ protocol: PROTOCOL, kind: "embed-event", event: { type: "closed", ...event } }),
    );
  });
  state.embedHost.onDirty((event) => {
    connectedPorts.forEach((port) =>
      port.postMessage({ protocol: PROTOCOL, kind: "embed-event", event: { type: "dirty", ...event } }),
    );
  });
  state.embedHost.onAgentTools((event) => {
    connectedPorts.forEach((port) =>
      port.postMessage({ protocol: PROTOCOL, kind: "embed-event", event: { type: "agentTools", ...event } }),
    );
  });
  state.embedHost.onSaved((event) => {
    connectedPorts.forEach((port) =>
      port.postMessage({ protocol: PROTOCOL, kind: "embed-event", event: { type: "saved", ...event } }),
    );
  });
  /** Requests pushed to the app as a component, waiting for `embedding.respond`. */
  const embeddingRequests = new Map<string, { resolve: (result: unknown) => void; reject: (error: Error) => void }>();
  let embeddingRequestCounter = 0;
  function pushEmbeddingRequest(request: string, params?: Record<string, unknown>) {
    embeddingRequestCounter += 1;
    const requestId = `embedding-request-${embeddingRequestCounter}`;
    return new Promise<unknown>((resolve, reject) => {
      embeddingRequests.set(requestId, { resolve, reject });
      connectedPorts.forEach((port) =>
        port.postMessage({ protocol: PROTOCOL, kind: "embedding-request", requestId, request, ...(params ? { params } : {}) }),
      );
    });
  }
  /** Save checks pushed to the app as a host, waiting for `embeds.respond`. */
  const embedRequests = new Map<string, (result: unknown) => void>();
  const embedMessageRequests = new Map<string, { resolve: (result: unknown) => void; reject: (error: Error) => void }>();
  let embedRequestCounter = 0;
  const beforeCloseWaiters = new Map<string, () => void>();
  let beforeCloseCounter = 0;
  const viewSessions = new Map<string, MindooDBAppViewNavigator>();
  const readStreams = new Map<string, MindooDBAppReadableAttachmentStream>();
  const writeStreams = new Map<string, MindooDBAppWritableAttachmentStream>();
  const liveQueries = new Map<string, MindooDBAppLiveQuerySubscription>();
  const availabilitySubscriptions = new Map<string, MindooDBAppAttachmentAvailabilitySubscription>();
  let viewCounter = 0;
  let streamCounter = 0;
  let liveQueryCounter = 0;
  let previousWindowDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "window",
  );
  let previousWindowValue: unknown =
    typeof window === "undefined" ? undefined : window;
  let installed = false;

  /**
   * Answers one `mindoodb-app:connect` handshake. Shared by the jsdom `install()` path
   * (a fake parent window) and the browser test host (a real `message` event).
   */
  function acceptConnection(
    message: unknown,
    transfer?: readonly Transferable[],
  ): boolean {
    const payload = message as MindooDBAppBridgeConnectMessage | undefined;
    if (
      !payload ||
      payload.protocol !== PROTOCOL ||
      payload.type !== "mindoodb-app:connect"
    ) {
      return false;
    }
    if (payload.launchId !== state.getLaunchContext().launchId) {
      return false;
    }
    const port = transfer?.[0] as MessagePort | undefined;
    if (!port) {
      throw new Error(
        "Expected the bridge connection to transfer a MessagePort.",
      );
    }
    // a new connection is a (re)launched app: its tools and context start over
    if (connectedPorts.size > 0) {
      agentHost.reset("The app was reloaded.");
      state.links.reset();
      state.live.reset();
      state.transfer.reset();
      state.ink.reset();
      dragHost.reset();
    }
    connectedPorts.add(port);
    port.addEventListener("message", (event: MessageEvent<unknown>) => {
      void handlePortMessage(port, event.data);
    });
    port.start();
    const connected: MindooDBAppBridgeConnectedMessage = {
      protocol: PROTOCOL,
      type: "mindoodb-app:connected",
    };
    port.postMessage(connected);
    return true;
  }

  const hostWindow = {
    postMessage(
      message: unknown,
      _targetOrigin?: string,
      transfer?: Transferable[],
    ) {
      acceptConnection(message, transfer);
    },
  };

  function getWindowSearch() {
    return `?mindoodbAppLaunchId=${encodeURIComponent(state.getLaunchContext().launchId)}`;
  }

  function restoreWindow() {
    if (!installed) {
      return;
    }
    connectedPorts.forEach((port) => {
      port.close();
    });
    connectedPorts.clear();
    // `connect()` memoises one session per launch id. Fake hosts reuse the same launch id
    // across tests, so a leftover entry would hand the next host a port into this one.
    releaseMindooDBAppBridgeSessions(state.getLaunchContext().launchId);
    if (previousWindowDescriptor) {
      Object.defineProperty(globalThis, "window", previousWindowDescriptor);
    } else if (previousWindowValue !== undefined) {
      Object.defineProperty(globalThis, "window", {
        value: previousWindowValue,
        configurable: true,
        writable: true,
      });
    } else {
      Reflect.deleteProperty(globalThis, "window");
    }
    installed = false;
  }

  function install() {
    if (installed) {
      return;
    }
    releaseMindooDBAppBridgeSessions(state.getLaunchContext().launchId);
    previousWindowDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      "window",
    );
    previousWindowValue = typeof window === "undefined" ? undefined : window;
    const baseWindow = typeof window === "undefined" ? {} : window;
    const nextWindow = Object.create(baseWindow as object);
    Object.defineProperties(nextWindow, {
      parent: {
        value: options.windowMode === "opener" ? baseWindow : hostWindow,
        configurable: true,
      },
      opener: {
        value: options.windowMode === "opener" ? hostWindow : null,
        configurable: true,
      },
      location: {
        value: {
          search: getWindowSearch(),
        },
        configurable: true,
      },
      setTimeout: {
        value:
          typeof window !== "undefined" &&
          typeof window.setTimeout === "function"
            ? window.setTimeout.bind(window)
            : setTimeout,
        configurable: true,
      },
      clearTimeout: {
        value:
          typeof window !== "undefined" &&
          typeof window.clearTimeout === "function"
            ? window.clearTimeout.bind(window)
            : clearTimeout,
        configurable: true,
      },
    });
    Object.defineProperty(globalThis, "window", {
      value: nextWindow,
      configurable: true,
      writable: true,
    });
    installed = true;
  }

  const viewUpdates = new Map<string, AbortController>();
  /** Runs `work` with the progress and the stop of an app's `updateId`, as Haven does. */
  async function withViewUpdate<T>(
    port: MessagePort,
    params: Record<string, unknown>,
    work: (options: MindooDBAppViewUpdateOptions) => Promise<T>,
  ): Promise<T> {
    if (typeof params.updateId !== "string") return await work({});
    const { updateId } = params;
    const abort = new AbortController();
    viewUpdates.set(updateId, abort);
    try {
      return await work({
        signal: abort.signal,
        onProgress: (progress) =>
          port.postMessage({
            protocol: PROTOCOL,
            kind: "view-update-progress",
            updateId,
            progress,
          } satisfies MindooDBAppBridgeViewUpdateProgressMessage),
      });
    } finally {
      viewUpdates.delete(updateId);
    }
  }

  /** Keeps a navigator for the app and tells it of changes. */
  function registerNavigator(navigator: MindooDBAppViewNavigator) {
    const navigatorId = `navigator-${(viewCounter += 1)}`;
    viewSessions.set(navigatorId, navigator);
    navigator.onDidUpdate((stats) => {
      if (!viewSessions.has(navigatorId)) return;
      const payload: MindooDBAppBridgeViewChangedMessage = {
        protocol: PROTOCOL,
        kind: "view-changed",
        navigatorId,
        stats,
        complete: navigator.isComplete(),
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    });
    return { navigatorId, viewCursor: null, complete: navigator.isComplete() };
  }

  async function resolveViewNavigator(viewId: string) {
    const existing = viewSessions.get(viewId);
    if (existing) {
      return existing;
    }
    const navigator = await state.openViewNavigator(viewId);
    viewSessions.set(viewId, navigator);
    return navigator;
  }

  function postRpcSuccess(
    port: MessagePort,
    requestId: string,
    result: unknown,
  ) {
    port.postMessage({
      protocol: PROTOCOL,
      kind: "success",
      id: requestId,
      result,
    });
  }

  function postRpcError(
    port: MessagePort,
    requestId: string,
    error: MindooDBAppBridgeErrorPayload,
  ) {
    port.postMessage({
      protocol: PROTOCOL,
      kind: "error",
      id: requestId,
      error,
    });
  }

  function postStreamAck(port: MessagePort, streamId: string) {
    port.postMessage({
      protocol: PROTOCOL,
      kind: "stream-ack",
      streamId,
    });
  }

  function postStreamError(
    port: MessagePort,
    streamId: string,
    error: MindooDBAppBridgeErrorPayload,
  ) {
    port.postMessage({
      protocol: PROTOCOL,
      kind: "stream-error",
      streamId,
      error,
    });
  }

  async function handleBuiltinRequest(port: MessagePort, request: MindooDBAppBridgeRpcRequest) {
    const params = request.params as Record<string, unknown>;
    switch (request.method) {
      case "session.getLaunchContext":
        return state.getLaunchContext();
      case "session.getLicensedProducts":
        return state.getLicensedProducts();
      case "session.openHavenView":
        state.openedHavenViews.push(String(params.view ?? "") as MindooDBAppHavenView);
        return { ok: true };
      case "session.getMediaGateway":
        return state.getMediaGateway();
      case "session.getEventGateway":
        return state.getEventGateway();
      case "session.getDevice":
        return state.getDevice();
      case "session.listDatabases":
        return state.listDatabaseInfos();
      case "families.list":
        return state.listFamily(String(params.family));
      case "families.open":
        return state.openFamily(String(params.family), String(params.memberId));
      case "families.subscribe":
        return state.subscribeFamily(String(params.family), String(params.memberId));
      case "families.unsubscribe":
        state.unsubscribeFamily(String(params.family), String(params.memberId), params.removeLocalCopy === true);
        return { ok: true };
      case "session.listDocumentsSinceViewCursor":
        // Same answer as the Level 1 session: the mock has no view cursors.
        return { items: [], nextCursor: null } satisfies MindooDBAppViewCursorDocumentListResult;
      case "session.openDatabase": {
        if (typeof params.timeTravelDate === "number") {
          const databaseId = state.openSnapshot(String(params.databaseId), params.timeTravelDate);
          return { ok: true, databaseId, timeTravelDate: params.timeTravelDate };
        }
        state.getDatabase(String(params.databaseId));
        return { ok: true };
      }
      case "session.createViewNavigator":
        return registerNavigator(
          await withViewUpdate(port, params, (update) =>
            state.createViewNavigator({
              databaseIds: Array.isArray(params.databaseIds) ? params.databaseIds.map((entry) => String(entry)) : [],
              definition: params.definition as MindooDBAppViewDefinition,
              categorizationStyle:
                params.categorizationStyle === "category_then_document"
                  ? "category_then_document"
                  : "document_then_category",
              options: { ...(params.options as MindooDBAppViewNavigatorOpenOptions | undefined), ...update },
              ...(Array.isArray(params.filingStores)
                ? { filingStores: params.filingStores as MindooDBAppCreateViewNavigatorInput["filingStores"] }
                : {}),
            }),
          ),
        );
      case "session.openViewNavigator":
        return registerNavigator(
          await withViewUpdate(port, params, (update) =>
            state.openViewNavigator(String(params.viewId), {
              ...(params.options as MindooDBAppViewNavigatorOpenOptions | undefined),
              ...update,
            }),
          ),
        );
      case "menus.show":
        return await state.session.menus.show(
          request.params as unknown as MindooDBAppShowMenuInput,
        );
      case "menus.hide":
        await state.session.menus.hide();
        return { ok: true };
      case "appStorage.snapshot":
        return await state.session.storage.snapshot({
          prefixes: Array.isArray(params.prefixes) ? params.prefixes.map(String) : undefined,
        });
      case "appStorage.get":
        return await state.session.storage.get(String(params.key));
      case "appStorage.set":
        await state.session.storage.set(String(params.key), String(params.value));
        return null;
      case "appStorage.remove":
        await state.session.storage.remove(String(params.key));
        return null;
      case "appStorage.keys":
        return await state.session.storage.keys({
          prefix: typeof params.prefix === "string" ? params.prefix : undefined,
        });
      case "appStorage.clear":
        await state.session.storage.clear({
          prefix: typeof params.prefix === "string" ? params.prefix : undefined,
        });
        return null;
      case "components.list":
        return {
          components: await state.session.components.list(
            (params.query ?? undefined) as MindooDBAppComponentQuery | undefined,
          ),
        };
      case "embeds.open": {
        const input = params.input as MindooDBAppEmbedOpenInput & { placement?: string };
        const embedId = await state.embedHost.openEmbed(input);
        // The app answers its components' messages over its port (`embed.onRequest`).
        state.embedHost.setEmbedRequestHandler(embedId, (message) => {
          embedRequestCounter += 1;
          const requestId = `embed-request-${embedRequestCounter}`;
          return new Promise((resolve, reject) => {
            embedMessageRequests.set(requestId, { resolve, reject });
            connectedPorts.forEach((port) =>
              port.postMessage({ protocol: PROTOCOL, kind: "embed-request", requestId, embedId, request: "message", params: { message } }),
            );
          });
        });
        const supports = state.embedHost.listEmbeds().find((entry) => entry.embedId === embedId)?.supports ?? [];
        return {
          embedId,
          ...(input.placement === "frame" && options.embedFrameUrl ? { frame: { url: options.embedFrameUrl } } : {}),
          ...(supports.length ? { supports } : {}),
        };
      }
      case "embeds.inspect":
        return await state.embedHost.inspectEmbed(
          String(params.embedId),
          params.request as MindooDBAppInspectRequest | undefined,
        );
      case "embeds.setBeforeSave": {
        const embedId = String(params.embedId);
        state.embedHost.setBeforeSave(
          embedId,
          params.enabled === true
            ? (input) => {
                embedRequestCounter += 1;
                const requestId = `embed-request-${embedRequestCounter}`;
                return new Promise((resolve) => {
                  embedRequests.set(requestId, (result) => resolve(result as { issues: MindooDBAppIssue[] }));
                  connectedPorts.forEach((port) =>
                    port.postMessage({
                      protocol: PROTOCOL,
                      kind: "embed-request",
                      requestId,
                      embedId,
                      request: "beforeSave",
                      params: { inspection: input.inspection, root: input.root },
                    }),
                  );
                });
              }
            : null,
          params.inspect as MindooDBAppInspectRequest | undefined,
        );
        return { ok: true };
      }
      case "embeds.respond": {
        const message = embedMessageRequests.get(String(params.requestId));
        if (message) {
          embedMessageRequests.delete(String(params.requestId));
          if (params.ok === true) {
            message.resolve(params.result);
          } else {
            const error = typeof params.error === "string" ? params.error : "failed";
            message.reject(Object.assign(new Error(error), error === "unsupported" ? { name: "unsupported" } : {}));
          }
          return { ok: true };
        }
        const resolve = embedRequests.get(String(params.requestId));
        embedRequests.delete(String(params.requestId));
        resolve?.(params.ok === true ? params.result : { issues: [] });
        return { ok: true };
      }
      case "embeds.showIssues":
        await state.embedHost.showEmbedIssues(String(params.embedId), params.issues);
        return { ok: true };
      case "embeds.reveal":
        await state.embedHost.revealInEmbed(String(params.embedId), params.anchor);
        return { ok: true };
      case "embeds.callTool":
        return await state.embedHost.callEmbedTool(
          String(params.embedId),
          String(params.name),
          (params.input ?? {}) as Record<string, unknown>,
        );
      case "embeds.setVariables":
        state.embedHost.setEmbedVariables(String(params.embedId), params.variables);
        return { ok: true };
      case "embeds.export":
        return await state.embedHost.exportEmbed(String(params.embedId), params.request);
      case "embeds.request":
        return await state.embedHost.requestEmbed(String(params.embedId), params.message as MindooDBAppEmbedMessagePayload);
      case "embedding.request":
        return await state.embedHost.requestEmbedding(params.message as MindooDBAppEmbedMessagePayload);
      case "embedding.getVariables":
        return { variables: state.embedHost.getEmbeddingVariables() };
      case "embedding.validate":
        return await state.embedHost.validateEmbedding({ interactive: params.interactive !== false });
      case "embedding.saved":
        state.embedHost.recordEmbeddingSaved();
        return { ok: true };
      case "embeds.requestAccess":
        return await state.embedHost.embeds.requestAccess(
          (params.input ?? { components: [] }) as MindooDBAppEmbedAccessInput,
        );
      case "embeds.setRect":
        state.embedHost.setRect(String(params.embedId), params.rect as MindooDBAppEmbedRect);
        return { ok: true };
      case "embeds.setVisible":
        state.embedHost.setVisible(String(params.embedId), params.visible === true);
        return { ok: true };
      case "embeds.close":
        state.embedHost.closeEmbed(String(params.embedId), "closed");
        return { ok: true };
      case "embeds.save":
        await state.embedHost.saveEmbed(String(params.embedId));
        return { ok: true };
      case "embeds.setActive":
        state.embedHost.setActive(String(params.embedId));
        return { ok: true };
      case "embedding.setDirty":
        state.embedHost.setEmbeddingDirty(params.dirty === true);
        return { ok: true };
      case "embedding.lookup":
        return await state.embedHost.embedding.lookup(String(params.field), {
          ...(typeof params.query === "string" ? { query: params.query } : {}),
          ...(Array.isArray(params.docIds) ? { docIds: params.docIds.map(String) } : {}),
          ...(typeof params.limit === "number" ? { limit: params.limit } : {}),
        });
      case "embedding.respond": {
        const pending = embeddingRequests.get(String(params.requestId));
        embeddingRequests.delete(String(params.requestId));
        if (params.ok === true) {
          pending?.resolve(params.result);
        } else {
          const message = typeof params.error === "string" ? params.error : "Save failed.";
          pending?.reject(Object.assign(new Error(message), message === "unsupported" ? { name: "unsupported" } : {}));
        }
        return { ok: true };
      }
      case "embedding.finish":
        state.embedHost.finishEmbedding({
          reason: params.reason === "cancelled" ? "cancelled" : "completed",
          ...(params.result === undefined ? {} : { result: params.result }),
          ...(typeof params.message === "string" ? { message: params.message } : {}),
        });
        return { ok: true };
      case "session.requestHostFocus":
        await state.session.requestHostFocus();
        return null;
      case "session.hasHostFocus":
        return { focused: await state.session.hasHostFocus() };
      case "session.setEdgeToEdge":
        return { enabled: await state.session.setEdgeToEdge(params.enabled === true), viewport: null };
      case "session.watchDocumentsReverted":
        return { ok: true };
      case "session.setFloating":
        return {
          supported: await state.session.setFloating({
            enabled: params.enabled === true,
            ...(typeof params.aspectRatio === "number" ? { aspectRatio: params.aspectRatio } : {}),
          }),
        };
      case "notifications.show":
        return await state.session.notify(
          request.params as unknown as MindooDBAppNotifyInput,
        );
      case "session.disconnect":
        await state.session.disconnect();
        return { ok: true };
      case "sealedChannel.open":
        return await state.session.openSealedChannel(
          params as unknown as MindooDBAppSealedChannelOpenInput,
        );
      case "sealedChannel.request":
        return await state.session.sealedChannelRequest(
          params as unknown as MindooDBAppSealedChannelRequestInput,
        );
      case "sealedChannel.close":
        await state.session.closeSealedChannel(String(params.channelId));
        return { ok: true };
      case "keys.status":
        return await state.session.keys.status(String(params.keyId));
      case "keys.create":
        return await state.session.keys.create(String(params.keyId));
      case "settings.open":
        return await state.session.openSettings(params as unknown as MindooDBAppOpenSettingsInput);
      case "databases.requestDeclared":
        return await state.session.requestDatabases(params as unknown as MindooDBAppRequestDatabasesInput);
      case "apps.propose":
        return await state.session.proposeApp(params as unknown as MindooDBAppProposeAppInput);
      case "localFiles.state":
        return await state.session.localFiles.state();
      case "localFiles.estimate":
        return await state.session.localFiles.estimate();
      case "localFiles.create": {
        const writer = await state.session.localFiles.create(String(params.name), { size: Number(params.size), backup: params.backup === true });
        const handle = `w${(nextLocalFileHandle += 1)}`;
        localFileHandles.set(handle, writer);
        return { handle };
      }
      case "localFiles.write":
        await localFileHandle<MindooDBAppLocalFileWriter>(params).write(params.data as Uint8Array, Number(params.at));
        return { ok: true };
      case "localFiles.close": {
        const info = await localFileHandle<MindooDBAppLocalFileWriter>(params).close();
        localFileHandles.delete(String(params.handle));
        return info;
      }
      case "localFiles.abort":
        await (localFileHandles.get(String(params.handle)) as MindooDBAppLocalFileWriter | undefined)?.abort?.();
        localFileHandles.delete(String(params.handle));
        return { ok: true };
      case "localFiles.open": {
        const reader = await state.session.localFiles.open(String(params.name));
        const handle = `r${(nextLocalFileHandle += 1)}`;
        localFileHandles.set(handle, reader);
        return { handle, size: reader.size };
      }
      case "localFiles.read":
        return await localFileHandle<MindooDBAppLocalFileReader>(params).readMany(params.ranges as Array<[number, number]>);
      case "localFiles.release":
        await (localFileHandles.get(String(params.handle)) as MindooDBAppLocalFileReader | undefined)?.close();
        localFileHandles.delete(String(params.handle));
        return { ok: true };
      case "localFiles.stat":
        return await state.session.localFiles.stat(String(params.name));
      case "localFiles.list":
        return await state.session.localFiles.list(typeof params.prefix === "string" ? params.prefix : undefined);
      case "localFiles.remove":
        await state.session.localFiles.remove(String(params.name));
        return { ok: true };
      case "pdf.sign":
        return await state.session.pdf.sign(params as unknown as MindooDBAppPdfSignInput);
      case "files.share":
        return await state.session.files.share(
          (params.files ?? []) as MindooDBAppShareFilePayload[],
          { title: typeof params.title === "string" ? params.title : undefined },
        );
      case "documents.list":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.list(
            params.query as MindooDBAppDocumentListQuery | undefined,
          );
      case "documents.listInaccessible":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.listInaccessible(
            params.query as MindooDBAppInaccessibleDocumentListQuery | undefined,
          );
      case "documents.getHeadCursor":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getHeadCursor();
      case "database.getFulltextSetup":
        return {
          config: await state
            .getDatabase(String(params.databaseId))
            .getFulltextSetup(),
        };
      case "database.setFulltextSetup":
        await state
          .getDatabase(String(params.databaseId))
          .setFulltextSetup(
            (params.config ?? null) as MindooDBAppFulltextSetup | null,
          );
        return { ok: true };
      case "database.getExtractionSetup":
        return {
          config: await state
            .getDatabase(String(params.databaseId))
            .getExtractionSetup(),
        };
      case "database.setExtractionSetup":
        await state
          .getDatabase(String(params.databaseId))
          .setExtractionSetup(
            (params.config ?? null) as MindooDBAppExtractionSetup | null,
          );
        return { ok: true };
      case "filing.add":
      case "filing.remove":
      case "filing.move":
      case "filing.foldersOf":
      case "filing.contents":
      case "filing.count":
      case "filing.createFolder":
      case "filing.updateFolder":
      case "filing.deleteFolder":
      case "filing.getFolder":
      case "filing.listFolders":
      case "filing.prune": {
        const filing = state.getDatabase(String(params.databaseId)).filing(String(params.store));
        const ref = params.ref as { databaseId?: string; docId: string };
        const folderIds = params.folderIds as string[] | undefined;
        switch (request.method) {
          case "filing.add":
            await filing.add(ref, folderIds ?? []);
            return { ok: true };
          case "filing.remove":
            await filing.remove(ref, folderIds);
            return { ok: true };
          case "filing.move":
            await filing.move(ref, {
              to: params.to as string[],
              ...(params.from ? { from: params.from as string[] } : {}),
            });
            return { ok: true };
          case "filing.foldersOf":
            return { folderIds: await filing.foldersOf(ref) };
          case "filing.contents":
            return await filing.contents(String(params.folderId), {
              limit: params.limit as number | undefined,
              cursor: (params.cursor as string | null | undefined) ?? null,
            });
          case "filing.count":
            return { count: await filing.count(String(params.folderId)) };
          case "filing.createFolder":
            return { folder: await filing.createFolder(params.input as MindooDBAppCreateFolderInput) };
          case "filing.updateFolder":
            await filing.updateFolder(String(params.folderId), (params.changes ?? {}) as Partial<MindooDBAppCreateFolderInput>);
            return { ok: true };
          case "filing.deleteFolder":
            await filing.deleteFolder(String(params.folderId), { keepFiling: params.keepFiling === true });
            return { ok: true };
          case "filing.getFolder":
            return { folder: await filing.getFolder(String(params.folderId)) };
          case "filing.prune":
            return await filing.prune({
              ...(Array.isArray(params.databaseIds) ? { databaseIds: params.databaseIds as string[] } : {}),
              ...(typeof params.gracePeriodMs === "number" ? { gracePeriodMs: params.gracePeriodMs } : {}),
            });
          default:
            return { folders: await filing.listFolders() };
        }
      }
      case "database.getSummarySetup":
        return {
          config: await state
            .getDatabase(String(params.databaseId))
            .getSummarySetup(),
        };
      case "database.setSummarySetup":
        await state
          .getDatabase(String(params.databaseId))
          .setSummarySetup(
            (params.config ?? null) as MindooDBAppSummarySetup | null,
          );
        return { ok: true };
      case "documents.queryAcross":
        return await state.queryAcross(
          params.sources as MindooDBAppQueryAcrossSource[],
          params.query as Omit<MindooDBAppDocumentQuery, "include"> | undefined,
        );
      case "documents.aggregate":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.aggregate(params.request as MindooDBAppAggregateRequest);
      case "documents.query":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.query(
            params.query as MindooDBAppDocumentQuery | undefined,
          );
      case "documents.liveQuery.subscribe": {
        const subscriptionId = `live-query-${(liveQueryCounter += 1)}`;
        let initialResult: MindooDBAppQueryResult | null = null;
        let initialDelivered = false;
        const handle = await state
          .getDatabase(String(params.databaseId))
          .documents.liveQuery(
            params.query as MindooDBAppDocumentQuery,
            (result) => {
              // The first delivery becomes the RPC response; later ones are
              // pushed as `query-result` messages like the Haven host does.
              if (!initialDelivered) {
                initialDelivered = true;
                initialResult = result;
                return;
              }
              const payload: MindooDBAppBridgeQueryResultMessage = {
                protocol: PROTOCOL,
                kind: "query-result",
                subscriptionId,
                result,
              };
              connectedPorts.forEach((port) => port.postMessage(payload));
            },
          );
        liveQueries.set(subscriptionId, handle);
        return { subscriptionId, result: initialResult };
      }
      case "documents.liveQuery.refresh": {
        await liveQueries.get(String(params.subscriptionId))?.refresh();
        return { ok: true };
      }
      case "documents.liveQuery.unsubscribe": {
        const key = String(params.subscriptionId);
        await liveQueries.get(key)?.dispose();
        liveQueries.delete(key);
        return { ok: true };
      }
      case "documents.get":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.get(String(params.docId));
      case "documents.richText.get":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getRichText(
            String(params.docId),
            params.path as Array<string | number>,
          );
      case "documents.textCursors.get":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getTextCursors(
            String(params.docId),
            params.path as Array<string | number>,
            params.positions as MindooDBAppTextCursorPosition[],
            {
              heads: params.heads as string[] | undefined,
              move: params.move as "before" | "after" | undefined,
            },
          );
      case "documents.textCursors.resolve":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.resolveTextCursors(
            String(params.docId),
            params.path as Array<string | number>,
            params.cursors as string[],
            { heads: params.heads as string[] | undefined },
          );
      case "documents.automerge.getSnapshot":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getAutomergeSnapshot(
            String(params.docId),
            { revisionId: params.revisionId as string | undefined },
          );
      case "documents.automerge.applyChanges":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.applyAutomergeChanges(
            String(params.docId),
            params.patch as {
              baseHeads?: string[];
              changes: Uint8Array[];
            },
          );
      case "documents.automerge.applyChangesBatch":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.applyAutomergeChangesBatch(
            (Array.isArray(params.items) ? params.items : []) as Parameters<
              MindooDBAppDatabase["documents"]["applyAutomergeChangesBatch"]
            >[0],
          );
      case "documents.createMany":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.createMany(
            (Array.isArray(params.inputs) ? params.inputs : []) as Parameters<
              MindooDBAppDatabase["documents"]["createMany"]
            >[0],
          );
      case "documents.updateMany":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.updateMany(
            (Array.isArray(params.updates) ? params.updates : []) as Parameters<
              MindooDBAppDatabase["documents"]["updateMany"]
            >[0],
          );
      case "documents.deleteMany":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.deleteMany(Array.isArray(params.docIds) ? params.docIds.map(String) : []);
      case "databases.info":
        return await state.getDatabase(String(params.databaseId)).info();
      case "documents.create":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.create(
            params.input as {
              set: Record<string, unknown>;
              decryptionKeyId?: string;
              id?: string;
              idPrefix?: string;
              assumeUniqueId?: boolean;
            },
          );
      case "documents.update":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.update(
            String(params.docId),
            params.patch as MindooDBAppUpdateDocumentInput,
          );
      case "documents.addRecipients":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.addRecipients(
            String(params.docId),
            Array.isArray(params.recipients) ? params.recipients.map(String) : [],
            params.history === "none" ? { history: "none" } : undefined,
          );
      case "documents.revealHistory":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.revealHistory(
            String(params.docId),
            Array.isArray(params.recipients) ? params.recipients.map(String) : [],
          );
      case "documents.removeRecipients":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.removeRecipients(
            String(params.docId),
            Array.isArray(params.recipients) ? params.recipients.map(String) : [],
          );
      case "documents.createDepositKey": {
        const documents = state.getDatabase(String(params.databaseId)).documents;
        if (!documents.createDepositKey) throw new Error("documents.createDepositKey is not available");
        return await documents.createDepositKey(String(params.groupDocId));
      }
      case "documents.listDepositKeys": {
        const documents = state.getDatabase(String(params.databaseId)).documents;
        if (!documents.listDepositKeys) throw new Error("documents.listDepositKeys is not available");
        return await documents.listDepositKeys(typeof params.groupDocId === "string" && params.groupDocId ? params.groupDocId : undefined);
      }
      case "documents.setRecipients":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.setRecipients(
            String(params.docId),
            Array.isArray(params.recipients) ? params.recipients.map(String) : [],
            params.recipientOptions &&
              typeof params.recipientOptions === "object" &&
              !Array.isArray(params.recipientOptions)
              ? (params.recipientOptions as { includeSelf?: boolean })
              : undefined,
          );
      case "documents.delete":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.delete(String(params.docId));
      case "documents.undelete":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.undelete(String(params.docId));
      case "documents.undeleteMany":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.undeleteMany(Array.isArray(params.docIds) ? params.docIds.map(String) : []);
      case "documents.requestPurge":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.requestPurge(Array.isArray(params.docIds) ? params.docIds.map(String) : []);
      case "documents.canCreate":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.canCreate(
            params.input as {
              decryptionKeyId?: string;
              recipients?: string[];
              recipientOptions?: { includeSelf?: boolean };
            } | undefined,
          );
      case "documents.canChange":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.canChange(String(params.docId));
      case "documents.canDelete":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.canDelete(String(params.docId));
      case "documents.canUndelete":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.canUndelete(String(params.docId));
      case "documents.getDefaultCreateKeyId":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getDefaultCreateKeyId();
      case "documents.listCreateKeys":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.listCreateKeys();
      case "documents.history.list":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.listHistory(String(params.docId));
      case "documents.history.getAtTimestamp":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getAtTimestamp(
            String(params.docId),
            Number(params.timestamp),
          );
      case "documents.history.getAtRevision":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getAtRevision(
            String(params.docId),
            String(params.revisionId),
            params.phase === "before" ? { phase: "before" } : undefined,
          );
      case "documents.history.getAtHeads":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getAtHeads(
            String(params.docId),
            Array.isArray(params.headIds) ? params.headIds.map(String) : [],
          );
      case "documents.history.getAtVersion":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.getAtVersion(String(params.docId), String(params.version));
      case "documents.history.compareVersions":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.compareVersions(
            String(params.docId),
            String(params.a),
            params.b === undefined ? undefined : String(params.b),
          );
      case "documents.history.changesSince":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.changesSince(
            String(params.docId),
            String(params.version),
            params.details === true ? { details: true } : undefined,
          );
      case "documents.history.listVerification":
        return await state
          .getDatabase(String(params.databaseId))
          .documents.listVerification(
            String(params.docId),
            Array.isArray(params.revisionIds)
              ? params.revisionIds.map(String)
              : undefined,
          );
      case "identity.signStatement": {
        const { databaseId: _databaseId, ...input } = params;
        return await state
          .getDatabase(String(params.databaseId))
          .identity.signStatement(
            input as unknown as MindooDBAppSignStatementInput,
          );
      }
      case "timestamps.rfc3161": {
        const { databaseId: _databaseId, ...input } = params;
        return await state
          .getDatabase(String(params.databaseId))
          .timestamps.rfc3161(input as unknown as MindooDBAppTimestampInput);
      }
      case "timestamps.listProviders":
        return await state
          .getDatabase(String(params.databaseId))
          .timestamps.listProviders();
      case "directory.excerpt":
        return await state
          .getDatabase(String(params.databaseId))
          .directory.excerpt(
            Array.isArray(params.publicKeys) ? params.publicKeys.map(String) : [],
          );
      case "activity.list":
        return await state
          .getDatabase(String(params.databaseId))
          .activity.list({
            subjectDocId: typeof params.subjectDocId === "string" ? params.subjectDocId : undefined,
            since: typeof params.since === "number" ? params.since : undefined,
            cursor: typeof params.cursor === "string" ? params.cursor : null,
            limit: typeof params.limit === "number" ? params.limit : undefined,
            includeOwn: params.includeOwn === true,
          });
      case "activity.getChange":
        return await state.getDatabase(String(params.databaseId)).activity.getChange(String(params.ref ?? ""));
      case "directory.lookupUsers":
        return await state
          .getDatabase(String(params.databaseId))
          .directory.lookupUsers(Array.isArray(params.usernames) ? params.usernames.map(String) : []);
      case "directory.searchUsers":
        return await state
          .getDatabase(String(params.databaseId))
          .directory.searchUsers({
            query: typeof params.query === "string" ? params.query : "",
            limit: typeof params.limit === "number" ? params.limit : undefined,
          });
      case "directory.mailGateways":
        return await state.getDatabase(String(params.databaseId)).directory.mailGateways();
      case "directory.mailAddressesFor":
        return await state
          .getDatabase(String(params.databaseId))
          .directory.mailAddressesFor(Array.isArray(params.usernames) ? params.usernames.map(String) : []);
      case "calendar.freeBusy":
        return await state.getDatabase(String(params.databaseId)).calendar.freeBusy({
          usernames: Array.isArray(params.usernames) ? params.usernames.map(String) : [],
          from: String(params.from),
          to: String(params.to),
        });
      case "calendar.colleagueEvents":
        return await state.getDatabase(String(params.databaseId)).calendar.colleagueEvents({
          usernames: Array.isArray(params.usernames) ? params.usernames.map(String) : [],
          from: String(params.from),
          to: String(params.to),
        });
      case "calendar.sharedCalendars":
        return await state.getDatabase(String(params.databaseId)).calendar.sharedCalendars();
      case "mail.groups":
        return await state.getDatabase(String(params.databaseId)).mail.groups(Array.isArray(params.accounts) ? params.accounts.map(String) : []);
      case "mail.delegations":
        return await state.getDatabase(String(params.databaseId)).mail.delegations();
      case "mail.setDelegation":
        return await state.getDatabase(String(params.databaseId)).mail.setDelegation(params as never);
      case "mail.sharedWithMe":
        return await state.getDatabase(String(params.databaseId)).mail.sharedWithMe();
      case "mail.teams":
        return await state.getDatabase(String(params.databaseId)).mail.teams();
      case "guestFolders.policy":
        return await state.getDatabase(String(params.databaseId)).guestFolders.policy();
      case "guestFolders.create":
        return await state.getDatabase(String(params.databaseId)).guestFolders.create(params as never);
      case "guestFolders.update":
        return await state.getDatabase(String(params.databaseId)).guestFolders.update(String(params.folderId), params as never);
      case "guestFolders.list":
        return await state.getDatabase(String(params.databaseId)).guestFolders.list();
      case "guestFolders.revoke":
        return await state.getDatabase(String(params.databaseId)).guestFolders.revoke(String(params.folderId));
      case "guestFolders.setSecret":
        return await state.getDatabase(String(params.databaseId)).guestFolders.setSecret(String(params.folderId), params.secret as never);
      case "guestFolders.setTeam":
        return await state.getDatabase(String(params.databaseId)).guestFolders.setTeam(Array.isArray(params.members) ? params.members.map(String) : []);
      case "mail.secureLinkPolicy":
        return await state.getDatabase(String(params.databaseId)).mail.secureLinkPolicy();
      case "mail.createSecureMessage":
        return await state.getDatabase(String(params.databaseId)).mail.createSecureMessage(params as never);
      case "mail.requestFiles":
        return await state.getDatabase(String(params.databaseId)).mail.requestFiles(params as never);
      case "mail.secureLinks":
        return await state.getDatabase(String(params.databaseId)).mail.secureLinks();
      case "mail.revokeSecureLink":
        return await state.getDatabase(String(params.databaseId)).mail.revokeSecureLink(String(params.id));
      case "mail.setSecureLinkSecret":
        return await state.getDatabase(String(params.databaseId)).mail.setSecureLinkSecret(String(params.id), params.secret as never);
      case "directory.listUsers": {
        const directory = state.getDatabase(String(params.databaseId)).directory;
        const paged =
          params.query !== undefined || params.cursor !== undefined || params.limit !== undefined;
        if (!paged) return await directory.listUsers();
        return await directory.listUsers({
          query: typeof params.query === "string" ? params.query : undefined,
          cursor: typeof params.cursor === "string" ? params.cursor : undefined,
          limit: typeof params.limit === "number" ? params.limit : undefined,
        });
      }
      case "attachments.list":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.list(
            String(params.docId),
            typeof params.revisionId === "string"
              ? { revisionId: params.revisionId }
              : typeof params.timestamp === "number"
                ? { timestamp: params.timestamp }
                : undefined,
          );
      case "attachments.remove":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.remove(
            String(params.docId),
            String(params.attachmentName),
          );
      case "attachments.openReadStream": {
        const stream = await state
          .getDatabase(String(params.databaseId))
          .attachments.openReadStream(
            String(params.docId),
            String(params.attachmentName),
            typeof params.revisionId === "string"
              ? { revisionId: params.revisionId }
              : typeof params.timestamp === "number"
                ? { timestamp: params.timestamp }
                : undefined,
          );
        const streamId = `read-${(streamCounter += 1)}`;
        readStreams.set(streamId, stream);
        return { streamId };
      }
      case "attachments.openWriteStream": {
        const stream = await state
          .getDatabase(String(params.databaseId))
          .attachments.openWriteStream(
            String(params.docId),
            String(params.attachmentName),
            typeof params.contentType === "string"
              ? params.contentType
              : undefined,
          );
        const streamId = `write-${(streamCounter += 1)}`;
        writeStreams.set(streamId, stream);
        return { streamId };
      }
      case "attachments.scanAndWrite":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.scan(String(params.docId), {
            defaultFileName:
              typeof params.defaultFileName === "string"
                ? params.defaultFileName
                : undefined,
            preset:
              typeof params.preset === "string"
                ? (params.preset as MindooDBAppDocumentScanPreset)
                : undefined,
            mimeType:
              params.mimeType === "image/png" ||
              params.mimeType === "image/jpeg" ||
              params.mimeType === "application/pdf"
                ? params.mimeType
                : undefined,
          });
      case "attachments.sendToApp":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.sendToApp(
            String(params.docId),
            String(params.attachmentName),
            {
              ...(typeof params.targetId === "string" ? { targetId: params.targetId } : {}),
              ...(params.hints ? { hints: params.hints as MindooDBAppSendHints } : {}),
            },
          );
      case "attachments.openPreview":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.openPreview(
            String(params.docId),
            String(params.attachmentName),
            typeof params.revisionId === "string"
              ? { revisionId: params.revisionId }
              : typeof params.timestamp === "number"
                ? { timestamp: params.timestamp }
                : undefined,
          );
      case "attachments.pin":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.pin(
            String(params.docId),
            typeof params.attachmentName === "string" ? params.attachmentName : undefined,
          );
      case "attachments.unpin":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.unpin(
            String(params.docId),
            typeof params.attachmentName === "string" ? params.attachmentName : undefined,
          );
      case "attachments.availability":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.availability(Array.isArray(params.refs) ? (params.refs as MindooDBAppAttachmentRef[]) : []);
      case "attachments.listPins":
        return await state.getDatabase(String(params.databaseId)).attachments.listPins();
      case "attachments.availability.subscribe": {
        const subscriptionId = `attachment-availability-${(liveQueryCounter += 1)}`;
        const handle = await state
          .getDatabase(String(params.databaseId))
          .attachments.onAvailabilityChange((availability) => {
            const payload: MindooDBAppBridgeAttachmentAvailabilityMessage = {
              protocol: PROTOCOL,
              kind: "attachment-availability",
              subscriptionId,
              availability,
            };
            connectedPorts.forEach((port) => port.postMessage(payload));
          });
        availabilitySubscriptions.set(subscriptionId, handle);
        return { subscriptionId };
      }
      case "attachments.availability.unsubscribe": {
        const subscriptionId = String(params.subscriptionId);
        await availabilitySubscriptions.get(subscriptionId)?.dispose();
        availabilitySubscriptions.delete(subscriptionId);
        return { ok: true };
      }
      case "attachments.extractText":
        return await state.getDatabase(String(params.databaseId)).attachments.extractText({
          bytes:
            params.bytes instanceof Uint8Array
              ? params.bytes
              : new Uint8Array(
                  params.bytes instanceof ArrayBuffer
                    ? params.bytes
                    : Array.isArray(params.bytes)
                      ? params.bytes
                      : [],
                ),
          mimeType: typeof params.mimeType === "string" ? params.mimeType : "",
          fileName: typeof params.fileName === "string" ? params.fileName : undefined,
          format:
            params.format === "plainText" || params.format === "markdown"
              ? params.format
              : undefined,
          languages: Array.isArray(params.languages)
            ? params.languages.filter((entry): entry is string => typeof entry === "string")
            : undefined,
        });
      case "attachments.preparePreviewSession":
        return await state
          .getDatabase(String(params.databaseId))
          .attachments.preparePreviewSession(
            String(params.docId),
            String(params.attachmentName),
            typeof params.revisionId === "string"
              ? { revisionId: params.revisionId }
              : typeof params.timestamp === "number"
                ? { timestamp: params.timestamp }
                : undefined,
          );
      case "viewNavigators.getDefinition":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).getDefinition();
      case "viewNavigators.refresh": {
        const navigator = await resolveViewNavigator(String(params.navigatorId));
        const viewCursor = await withViewUpdate(port, params, (options) => navigator.refresh(options));
        return { viewCursor, complete: navigator.isComplete() };
      }
      case "viewNavigators.updateView": {
        const navigator = await resolveViewNavigator(String(params.navigatorId));
        const update = await navigator.updateView(Number(params.milliseconds));
        return { viewCursor: null, complete: update.done, state: update };
      }
      case "viewNavigators.cancelUpdate":
        viewUpdates.get(String(params.updateId))?.abort();
        return null;
      case "viewNavigators.current.get":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).getCurrentEntry();
      case "viewNavigators.goto.first":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoFirst();
      case "viewNavigators.goto.last":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoLast();
      case "viewNavigators.goto.next":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoNext();
      case "viewNavigators.goto.prev":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoPrev();
      case "viewNavigators.goto.nextSibling":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoNextSibling();
      case "viewNavigators.goto.prevSibling":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoPrevSibling();
      case "viewNavigators.goto.parent":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoParent();
      case "viewNavigators.goto.firstChild":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoFirstChild();
      case "viewNavigators.goto.lastChild":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoLastChild();
      case "viewNavigators.goto.pos":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoPos(String(params.position));
      case "viewNavigators.pos.get":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).getPos(String(params.position));
      case "viewNavigators.category.findByParts":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).findCategoryEntryByParts(
          Array.isArray(params.parts) ? params.parts : [],
        );
      case "viewNavigators.entries.forward":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).entriesForward(
          params.options as MindooDBAppViewNavigatorPageOptions | undefined,
        );
      case "viewNavigators.entries.backward":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).entriesBackward(
          params.options as MindooDBAppViewNavigatorPageOptions | undefined,
        );
      case "viewNavigators.goto.nextSelected":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoNextSelected();
      case "viewNavigators.goto.prevSelected":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).gotoPrevSelected();
      case "viewNavigators.selection.select":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).select(
          String(params.origin),
          String(params.docId),
          Boolean(params.selectParentCategories),
        );
      case "viewNavigators.selection.deselect":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).deselect(String(params.origin), String(params.docId));
      case "viewNavigators.selection.selectAll":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).selectAllEntries();
      case "viewNavigators.selection.deselectAll":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).deselectAllEntries();
      case "viewNavigators.selection.isSelected":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).isSelected(String(params.origin), String(params.docId));
      case "viewNavigators.selection.get":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).getSelectionState();
      case "viewNavigators.selection.set":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).setSelectionState(
          params.state as MindooDBAppViewNavigatorSelectionState,
        );
      case "viewNavigators.expansion.expand":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).expand(String(params.origin), String(params.docId));
      case "viewNavigators.expansion.collapse":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).collapse(String(params.origin), String(params.docId));
      case "viewNavigators.expansion.expandAll":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).expandAll();
      case "viewNavigators.expansion.collapseAll":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).collapseAll();
      case "viewNavigators.expansion.expandToLevel":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).expandToLevel(Number(params.level));
      case "viewNavigators.expansion.isExpanded":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).isExpanded(String(params.entryKey));
      case "viewNavigators.expansion.get":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).getExpansionState();
      case "viewNavigators.expansion.set":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).setExpansionState(
          params.state as MindooDBAppViewNavigatorExpansionState,
        );
      case "viewNavigators.children.entries":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).childEntries(String(params.entryKey), Boolean(params.descending));
      case "viewNavigators.children.categories":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).childCategories(String(params.entryKey), Boolean(params.descending));
      case "viewNavigators.children.documents":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).childDocuments(String(params.entryKey), Boolean(params.descending));
      case "viewNavigators.children.categoriesByKey":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).childCategoriesByKey(
          String(params.entryKey),
          params.key,
          typeof params.exact === "boolean" ? params.exact : undefined,
          typeof params.descending === "boolean"
            ? params.descending
            : undefined,
        );
      case "viewNavigators.children.documentsByKey":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).childDocumentsByKey(
          String(params.entryKey),
          params.key,
          typeof params.exact === "boolean" ? params.exact : undefined,
          typeof params.descending === "boolean"
            ? params.descending
            : undefined,
        );
      case "viewNavigators.children.categoriesBetween":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).childCategoriesBetween(
          String(params.entryKey),
          params.range as MindooDBAppViewNavigatorRangeQuery,
        );
      case "viewNavigators.children.documentsBetween":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).childDocumentsBetween(
          String(params.entryKey),
          params.range as MindooDBAppViewNavigatorRangeQuery,
        );
      case "viewNavigators.sortedDocIds.get":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).getSortedDocIds(
          typeof params.descending === "boolean"
            ? params.descending
            : undefined,
        );
      case "viewNavigators.sortedDocIds.scoped":
        return await (
          await resolveViewNavigator(String(params.navigatorId))
        ).getSortedDocIdsScoped(
          String(params.entryKey),
          typeof params.descending === "boolean"
            ? params.descending
            : undefined,
        );
      case "viewNavigators.dispose": {
        const key = String(params.navigatorId);
        const navigator = await resolveViewNavigator(key);
        await navigator.dispose();
        viewSessions.delete(key);
        return undefined;
      }
      default:
        return NOT_HANDLED;
    }
  }

  async function handleStreamMessage(
    port: MessagePort,
    message: Exclude<MindooDBAppBridgePortMessage, MindooDBAppBridgeRpcRequest>,
  ) {
    if (message.kind === "stream-read") {
      const stream = readStreams.get(message.streamId);
      if (!stream) {
        throw Object.assign(
          new Error(`Unknown read stream: ${message.streamId}`),
          { name: "stream-not-found" },
        );
      }
      const chunk = await stream.read();
      port.postMessage({
        protocol: PROTOCOL,
        kind: "stream-chunk",
        streamId: message.streamId,
        chunk: chunk ? cloneBytes(chunk).buffer : undefined,
        done: !chunk,
      });
      if (!chunk) {
        readStreams.delete(message.streamId);
      }
      return true;
    }
    if (message.kind === "stream-write") {
      const stream = writeStreams.get(message.streamId);
      if (!stream) {
        throw Object.assign(
          new Error(`Unknown write stream: ${message.streamId}`),
          { name: "stream-not-found" },
        );
      }
      await stream.write(new Uint8Array(message.chunk));
      postStreamAck(port, message.streamId);
      return true;
    }
    if (message.kind === "stream-close") {
      const readStream = readStreams.get(message.streamId);
      if (readStream) {
        await readStream.close();
        readStreams.delete(message.streamId);
        postStreamAck(port, message.streamId);
        return true;
      }
      const writeStream = writeStreams.get(message.streamId);
      if (writeStream) {
        await writeStream.close();
        writeStreams.delete(message.streamId);
        postStreamAck(port, message.streamId);
        return true;
      }
      throw Object.assign(new Error(`Unknown stream: ${message.streamId}`), {
        name: "stream-not-found",
      });
    }
    if (message.kind === "stream-abort") {
      const stream = writeStreams.get(message.streamId);
      if (!stream) {
        throw Object.assign(
          new Error(`Unknown write stream: ${message.streamId}`),
          { name: "stream-not-found" },
        );
      }
      await stream.abort();
      writeStreams.delete(message.streamId);
      postStreamAck(port, message.streamId);
      return true;
    }
    return false;
  }

  async function handlePortMessage(port: MessagePort, rawMessage: unknown) {
    const message = rawMessage as MindooDBAppBridgePortMessage | undefined;
    if (!message || message.protocol !== PROTOCOL) {
      return;
    }
    if (message.kind === "before-close-ack") {
      beforeCloseWaiters.get(message.closeId)?.();
      return;
    }
    if (message.kind === "agent-result") {
      agentHost.handleResult(message);
      return;
    }
    if (dragHost.handleMessage(message)) {
      return;
    }
    if (message.kind === "workspace-focus-requested") {
      state.setHostFocused(true);
      const payload: MindooDBAppBridgeHostFocusChangedMessage = {
        protocol: PROTOCOL,
        kind: "host-focus-changed",
        focused: true,
      };
      port.postMessage(payload);
      return;
    }
    if (message.kind === "request") {
      requests.push(message);
      options.onRequest?.(message);
      const startedAt = performance.now();
      const succeed = (result: unknown) => {
        postRpcSuccess(port, message.id, result);
        options.onResponse?.(message, {
          ok: true,
          result,
          durationMs: performance.now() - startedAt,
        });
      };
      const fail = (error: MindooDBAppBridgeErrorPayload) => {
        postRpcError(port, message.id, error);
        options.onResponse?.(message, {
          ok: false,
          error,
          durationMs: performance.now() - startedAt,
        });
      };
      try {
        const customHandler = customRequestHandlers.get(message.method);
        if (customHandler) {
          const result = await customHandler(message.params, {
            host: controller,
            request: message,
            port,
          });
          succeed(result);
          return;
        }
        const dragResult = await dragHost.dispatch(message.method, message.params);
        if (dragResult) {
          succeed(dragResult.result);
          return;
        }
        const linksResult = await state.links.dispatch(message.method, message.params, (pushed) => {
          port.postMessage(pushed);
          return true;
        });
        if (linksResult) {
          succeed(linksResult.result);
          return;
        }
        const appsResult = await state.sendApps.dispatch(message.method, message.params);
        if (appsResult) {
          succeed(appsResult.result);
          return;
        }
        const shelfResult = await state.shelf.dispatch(message.method, message.params);
        if (shelfResult) {
          succeed(shelfResult.result);
          return;
        }
        const clipboardResult = await state.clipboard.dispatch(message.method, message.params);
        if (clipboardResult) {
          succeed(clipboardResult.result);
          return;
        }
        const incomingResult = await incomingBridge.dispatch(message.method, message.params, (pushed) => {
          port.postMessage(pushed);
          return true;
        });
        if (incomingResult) {
          succeed(incomingResult.result);
          return;
        }
        const inkResult = await state.ink.dispatch(message.method, message.params, (pushed) => {
          port.postMessage(pushed);
          return true;
        });
        if (inkResult) {
          succeed(inkResult.result);
          return;
        }
        const liveResult = await state.live.dispatch(message.method, message.params, (pushed) => {
          port.postMessage(pushed);
          return true;
        });
        if (liveResult) {
          succeed(liveResult.result);
          return;
        }
        const guestsResult = await state.guests.dispatch(message.method, message.params);
        if (guestsResult) {
          succeed(guestsResult.result);
          return;
        }
        const transferResult = await state.transfer.dispatch(message.method, message.params, (pushed) => {
          port.postMessage(pushed);
          return true;
        });
        if (transferResult) {
          succeed(transferResult.result);
          return;
        }
        const agentResult = await agentHost.dispatch(message.method, message.params);
        if (agentResult) {
          succeed(agentResult.result);
          return;
        }
        const builtinResult = await handleBuiltinRequest(port, message);
        if (builtinResult === NOT_HANDLED) {
          // The code a Haven without this method answers with, so the
          // client's fallbacks for older hosts run here too.
          fail({
            code: "method-not-found",
            message: `No fake bridge handler is configured for ${message.method}.`,
          });
          return;
        }
        succeed(builtinResult);
      } catch (error) {
        fail(createBridgeErrorPayload(error));
      }
      return;
    }

    try {
      const handledByCustom = await options.onPortMessage?.(message, {
        host: controller,
        port,
      });
      if (handledByCustom) {
        return;
      }
      const handled = await handleStreamMessage(port, message);
      if (!handled) {
        throw Object.assign(
          new Error(
            `No fake bridge port handler is configured for ${message.kind}.`,
          ),
          {
            name: "unsupported-message",
          },
        );
      }
    } catch (error) {
      const streamId =
        "streamId" in message ? String(message.streamId) : "unknown";
      postStreamError(port, streamId, createBridgeErrorPayload(error));
    }
  }

  const controller: FakeBridgeHostController = {
    bridge: state.bridge,
    session: state.session,
    agent: agentHost.controller,
    links: state.links.controller,
    apps: state.sendApps.controller,
    shelf: state.shelf.controller,
    clipboard: state.clipboard.controller,
    menus: state.menusController,
    incoming: incomingBridge.controller,
    live: state.live.controller,
    guests: state.guests.controller,
    transfer: state.transfer.controller,
    ink: state.ink.controller,
    drag: dragHost.controller,
    get launchId() {
      return state.getLaunchContext().launchId;
    },
    get requests() {
      return requests;
    },
    get proposedApps() {
      return state.proposedApps;
    },
    get requestedDatabases() {
      return state.requestedDatabases;
    },
    get openedSettings() {
      return state.openedSettings;
    },
    get keyCalls() {
      return state.keyCalls;
    },
    get openedHavenViews() {
      return state.openedHavenViews;
    },
    install,
    acceptConnection,
    listDatabases: state.listDatabaseInfos,
    setCapabilities: state.setCapabilities,
    setEnforceCapabilities: state.setEnforceCapabilities,
    getEnforceCapabilities: state.getEnforceCapabilities,
    setDirectoryUsers: state.setDirectoryUsers,
    getDirectoryUsers: state.getDirectoryUsers,
    setDirectoryPeople: state.setDirectoryPeople,
    setMailGateways: state.setMailGateways,
    setFreeBusy: state.setFreeBusy,
    applyRemoteUpdate: state.applyRemoteUpdate,
    getPdfSignRequests: state.getPdfSignRequests,
    setPdfSignOutcome: state.setPdfSignOutcome,
    getShareRequests: state.getShareRequests,
    getPrintRequests: state.getPrintRequests,
    setPrintOutcome: state.setPrintOutcome,
    setShareOutcome: state.setShareOutcome,
    listEmbeds: () => state.embedHost.listEmbeds(),
    getEmbedAccessRequests: () => state.embedHost.getAccessRequests(),
    closeEmbed: (embedId, reason, result) => state.embedHost.closeEmbed(embedId, reason, result),
    getEmbeddingFinish: () => state.embedHost.getEmbeddingFinish(),
    setEmbedDirty: (embedId, dirty) => state.embedHost.setEmbedDirty(embedId, dirty),
    setEmbedAgentTools: (embedId, names, toolOptions) => state.embedHost.setEmbedAgentTools(embedId, names, toolOptions),
    failNextEmbedSave: (message) => state.embedHost.failNextSave(message),
    getEmbeddingDirty: () => state.embedHost.getEmbeddingDirty(),
    async requestEmbeddingSave() {
      await pushEmbeddingRequest("save");
    },
    validateEmbed: (embedId, validateOptions) => state.embedHost.validateEmbed(embedId, validateOptions),
    notifyEmbedSaved: (embedId) => state.embedHost.notifyEmbedSaved(embedId),
    getEmbedRequests: (embedId) => state.embedHost.getEmbedRequests(embedId),
    async requestEmbeddingInspection(request) {
      return (await pushEmbeddingRequest("inspect", { request: request ?? {} })) as MindooDBAppInspectionBase;
    },
    async requestEmbeddingShowIssues(issues) {
      await pushEmbeddingRequest("showIssues", { issues });
    },
    async requestEmbeddingReveal(anchor) {
      await pushEmbeddingRequest("reveal", { anchor });
    },
    getEmbeddingValidations: () => state.embedHost.getEmbeddingValidations(),
    getEmbeddingSaveCount: () => state.embedHost.getEmbeddingSaveCount(),
    async requestEmbeddingVariables(variables) {
      await state.embedHost.requestEmbeddingVariables(variables);
      await pushEmbeddingRequest("variables", { variables: state.embedHost.getEmbeddingVariables() });
    },
    async requestEmbeddingExport(request) {
      return mindooDBAppExportFile((await pushEmbeddingRequest("export", { request })) as MindooDBAppEmbedExportPayload);
    },
    sendFromEmbed: (embedId, message) => state.embedHost.sendFromEmbed(embedId, message),
    async requestEmbeddingMessage(message) {
      return await pushEmbeddingRequest("message", { message: await mindooDBAppEmbedMessagePayload(message) });
    },
    getEmbeddingMessages: () => state.embedHost.getEmbeddingMessages(),
    dispose() {
      restoreWindow();
      connectedPorts.forEach((port) => {
        port.close();
      });
      connectedPorts.clear();
      viewSessions.clear();
      readStreams.clear();
      writeStreams.clear();
      liveQueries.forEach((handle) => {
        void handle.dispose();
      });
      liveQueries.clear();
    },
    emitThemeChange(theme) {
      state.emitThemeChange(theme);
      const payload: MindooDBAppBridgeThemeChangedMessage = {
        protocol: PROTOCOL,
        kind: "theme-changed",
        theme,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    emitViewportChange(viewport) {
      state.emitViewportChange(viewport);
      const payload: MindooDBAppBridgeViewportChangedMessage = {
        protocol: PROTOCOL,
        kind: "viewport-changed",
        viewport,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    emitUiPreferencesChange(uiPreferences) {
      state.emitUiPreferencesChange(uiPreferences);
      const payload: MindooDBAppBridgeUiPreferencesChangedMessage = {
        protocol: PROTOCOL,
        kind: "ui-preferences-changed",
        uiPreferences,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    emitLocaleChange(locale) {
      state.emitLocaleChange(locale);
      const payload: MindooDBAppBridgeLocaleChangedMessage = {
        protocol: PROTOCOL,
        kind: "locale-changed",
        locale,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    emitFloatingChange(floating) {
      state.setFloatingShown(floating);
      const payload: MindooDBAppBridgeFloatingChangedMessage = {
        protocol: PROTOCOL,
        kind: "floating-changed",
        floating,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    emitDocumentsReverted(event) {
      state.emitDocumentsReverted(event);
      const payload: MindooDBAppBridgeDocumentsRevertedMessage = {
        protocol: PROTOCOL,
        kind: "documents-reverted",
        ...event,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    emitHostFocusChange(focused) {
      state.setHostFocused(focused);
      const payload: MindooDBAppBridgeHostFocusChangedMessage = {
        protocol: PROTOCOL,
        kind: "host-focus-changed",
        focused,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    emitQueryResult(subscriptionId, result) {
      const payload: MindooDBAppBridgeQueryResultMessage = {
        protocol: PROTOCOL,
        kind: "query-result",
        subscriptionId,
        result,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    emitViewChanged(navigatorId, stats) {
      const payload: MindooDBAppBridgeViewChangedMessage = {
        protocol: PROTOCOL,
        kind: "view-changed",
        navigatorId,
        stats,
      };
      connectedPorts.forEach((port) => port.postMessage(payload));
    },
    async requestBeforeClose(timeoutMs = 500) {
      if (!connectedPorts.size) {
        return true;
      }
      beforeCloseCounter += 1;
      const closeId = `close-${beforeCloseCounter}`;
      let pending = connectedPorts.size;

      const acknowledged = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(false), timeoutMs);
        beforeCloseWaiters.set(closeId, () => {
          pending -= 1;
          if (pending <= 0) {
            clearTimeout(timer);
            resolve(true);
          }
        });
        const payload: MindooDBAppBridgeBeforeCloseMessage = {
          protocol: PROTOCOL,
          kind: "before-close",
          closeId,
        };
        connectedPorts.forEach((port) => port.postMessage(payload));
      });

      beforeCloseWaiters.delete(closeId);
      return acknowledged;
    },
    postPortMessage(message, transfer = []) {
      connectedPorts.forEach((port) => port.postMessage(message, transfer));
    },
    setRequestHandler(method, handler) {
      customRequestHandlers.set(method, handler);
    },
    clearRequestHandler(method) {
      customRequestHandlers.delete(method);
    },
  };

  replicaStates.set(controller, state);
  return controller;
}
export * from "./browserTestHost";
export {
  createMockAgentHost,
  mockAgentToolPrefix,
  validateMockAgentTools,
  type MockAgentCall,
  type MockAgentCallResult,
  type MockAgentConsent,
  type MockAgentFile,
  type MockAgentHost,
  type MockAgentHostController,
  type MockAgentHostOptions,
} from "./mockAgentTools";
export {
  assertAgentManifest,
  checkAgentManifest,
  type AgentManifestCheckOptions,
  type AgentManifestCheckResult,
} from "./agentManifest";
export { createMemoryAttachments } from "./memoryAttachments";
export { type MockInkAnswer, type MockInkController, type MockInkOptions } from "./mockInk";
export { MOCK_HAVEN_LINK_ORIGIN, MOCK_LINK_TENANT_ID, type MockCreatedLink, type MockLinksController } from "./mockLinks";
export type { MockBridgedIncomingInput, MockIncomingBridgeController, MockSendAppsController, MockSentContent, MockShelfController, MockShelfInput } from "./mockSendApps";
export { type MockLiveController, type MockLiveSent } from "./mockLive";
export { type MockGuestsController } from "./mockGuests";
export { type MockTransferController } from "./mockTransfer";
export type { MockDragFile, MockDragHostController, MockDragProfile, MockStartedDrag } from "./mockDragHost";
export {
  DEFAULT_TEST_HOST_USERS,
  mountTwoUserTestHost,
  type TestHostUser,
  type TwoUserTestHost,
} from "./twoUserTestHost";
export { MockForbiddenError } from "./capabilityGuard";
export type { MockFreeBusyPerson } from "../freeBusy";
