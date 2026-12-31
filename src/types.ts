import type {
  MindooDBAppBooleanExpression,
  MindooDBAppExpression,
  MindooDBAppFilterDefinition,
  MindooDBAppViewCategoryChildrenPageRequest,
  MindooDBAppViewColumn,
  MindooDBAppViewColumnRole,
  MindooDBAppViewDefinition,
  MindooDBAppViewExpansionState,
  MindooDBAppViewExpressionBase,
  MindooDBAppViewExpressionDatePart,
  MindooDBAppViewExpressionOperation,
  MindooDBAppViewFieldExpression,
  MindooDBAppViewIfExpression,
  MindooDBAppViewLetExpression,
  MindooDBAppViewLiteralExpression,
  MindooDBAppViewLookupByPath,
  MindooDBAppViewOperationExpression,
  MindooDBAppViewOriginExpression,
  MindooDBAppViewPageRequest,
  MindooDBAppViewPageResult,
  MindooDBAppViewRow,
  MindooDBAppViewSortDirection,
  MindooDBAppViewTotalMode,
  MindooDBAppViewValueExpressionRef,
  MindooDBAppViewVariableExpression,
} from "mindoodb-view-language";

export type {
  MindooDBAppBooleanExpression,
  MindooDBAppExpression,
  MindooDBAppFilterDefinition,
  MindooDBAppViewCategoryChildrenPageRequest,
  MindooDBAppViewColumn,
  MindooDBAppViewColumnRole,
  MindooDBAppViewDefinition,
  MindooDBAppViewExpansionState,
  MindooDBAppViewExpressionBase,
  MindooDBAppViewExpressionDatePart,
  MindooDBAppViewExpressionOperation,
  MindooDBAppViewFieldExpression,
  MindooDBAppViewIfExpression,
  MindooDBAppViewLetExpression,
  MindooDBAppViewLiteralExpression,
  MindooDBAppViewLookupByPath,
  MindooDBAppViewOperationExpression,
  MindooDBAppViewOriginExpression,
  MindooDBAppViewPageRequest,
  MindooDBAppViewPageResult,
  MindooDBAppViewRow,
  MindooDBAppViewSortDirection,
  MindooDBAppViewTotalMode,
  MindooDBAppViewValueExpressionRef,
  MindooDBAppViewVariableExpression,
} from "mindoodb-view-language";

import type {
  MindooDBAppComponentCategory,
  MindooDBAppComponentChildren,
  MindooDBAppComponentContract,
  MindooDBAppComponentFieldValue,
  MindooDBAppComponentReference,
  MindooDBAppComponentIntent,
  MindooDBAppComponentScope,
  MindooDBAppDefinitionRegistrationPermission,
  MindooDBAppBackgroundTaskKind,
} from "./appDefinition";
import type {
  MindooDBAppEmbedValidation,
  MindooDBAppInspectAnchor,
  MindooDBAppInspectionBase,
  MindooDBAppInspectRequest,
  MindooDBAppIssue,
} from "./inspection";
import type { MindooDBAppAtomicValue } from "./values";
import type {
  MindooDBAppEmbeddingExport,
  MindooDBAppEmbedExportRequest,
  MindooDBAppEmbedTemplate,
  MindooDBAppEmbedVariable,
  MindooDBAppEmbedMessage,
  MindooDBAppEmbedMessagePayload,
} from "./embedExchange";

/** Launch target used by the Haven when opening an app. */
export type MindooDBAppRuntime = "iframe" | "window";

/**
 * How the host delivers the app's assets.
 *
 * - `"external"` — loaded from the app's own origin. Normal web platform behaviour.
 * - `"hosted"` — the host serves the app's build from its own cache into a sandboxed
 *   iframe without `allow-same-origin`. The document then lives in an opaque origin,
 *   where `localStorage`, `sessionStorage`, IndexedDB and service worker registration
 *   are unavailable and throw on access.
 */
export type MindooDBAppHostingMode = "external" | "hosted";

/**
 * Which product the host is: the standard Haven or a customer build of it (a
 * Haven "build profile", e.g. a reduced Haven for one customer with its own
 * name, colours and fixed apps). Read it from
 * {@link MindooDBAppLaunchContext.hostProfile} to adapt texts, styling or
 * logic to the customer environment the app runs in.
 *
 * The profile is fixed for a Haven build: it does not change while the app runs.
 */
export interface MindooDBAppHostProfile {
  /**
   * `""` for the standard Haven, otherwise the profile's id, e.g. `"acme"`.
   * Stable: safe to compare against in app logic.
   */
  id: string;
  /** Product name the user sees, e.g. `"Acme Haven"`. Absent for the standard Haven. */
  name?: string;
  /**
   * Brand colours of the customer build as CSS colours, for apps that adapt
   * their styling instead of shipping a build per customer. Absent when the
   * build keeps Haven's own look. {@link MindooDBAppHostTheme.preset} still
   * names a built-in preset the app knows.
   */
  colors?: {
    /** Main accent (buttons, selection). */
    primary: string;
    /** Text/icon colour on top of `primary`. */
    primaryContrast: string;
  };
  /**
   * The customer's logo as a `data:` URL (hosted apps may only load images from
   * their own origin, `data:` and `blob:`), e.g. for a desktop background.
   * Absent when the build has none.
   */
  logo?: string;
}

/**
 * Haven screens an app can open over itself with
 * {@link MindooDBAppSession.openHavenView}: `"sync"` (sync with servers and
 * devices), `"preferences"` (identity, devices, language and the other settings).
 */
export type MindooDBAppHavenView = "sync" | "preferences";

/** Theme mode currently active in the Haven host UI. */
export type MindooDBAppThemeMode = "light" | "dark";

/** Host theme snapshot exposed to running apps. */
export interface MindooDBAppHostTheme {
  mode: MindooDBAppThemeMode;
  preset: string;
}

/**
 * How far the app's frame reaches under the device's unsafe areas (notch,
 * Dynamic Island, home indicator, rounded corners), in CSS pixels per side.
 */
export interface MindooDBAppSafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Iframe viewport dimensions reported by the Haven host. */
export interface MindooDBAppViewport {
  width: number;
  height: number;
  /**
   * The part of the frame that lies under the device's unsafe areas. Zero on
   * every side unless the app asked for {@link MindooDBAppSession.setEdgeToEdge}
   * and the frame reaches there. Absent on hosts that predate it. The SDK also
   * sets it as CSS variables (`--mindoodb-safe-area-top` and so on).
   */
  safeAreaInsets?: MindooDBAppSafeAreaInsets;
}

/** Host-controlled UI preferences exposed to embedded apps. */
export interface MindooDBAppUiPreferences {
  iosMultitaskingOptimized: boolean;
  /**
   * When `true`, the user asked Haven to reduce interface motion (e.g. over a
   * remote-desktop connection). Apps should disable non-essential transitions
   * and entrance animations to match the host.
   */
  reduceMotion: boolean;
}

/** Saved categorization mode for Haven-managed view mappings delivered at launch time. */
export type MindooDBAppConfiguredViewCategorizationStyle =
  | "document_then_category"
  | "category_then_document";

/** Preferred preview layout for a Haven-managed view mapping. */
export type MindooDBAppConfiguredViewPreviewMode = "tree" | "table";

/** Column role used by Haven-managed view mappings. */
export type MindooDBAppConfiguredViewColumnRole =
  | "category"
  | "sort"
  | "display"
  | "total";

/** Filter authoring mode used by Haven-managed view mappings. */
export type MindooDBAppConfiguredViewFilterMode = "rules" | "formula";

/** Rule match mode used by visual-rule filters. */
export type MindooDBAppConfiguredViewRuleMatchMode = "all" | "any";

/** Visual-rule operator supported by Haven-managed view mappings. */
export type MindooDBAppConfiguredViewRuleOperator =
  | "eq"
  | "neq"
  | "contains"
  | "notContains"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "exists"
  | "notExists";

/** Field/formula authoring modes for Haven-managed view columns. */
export type MindooDBAppConfiguredViewExpressionMode = "field" | "formula";

/** One visual filter rule inside a Haven-managed view mapping. */
export interface MindooDBAppConfiguredViewFilterRule {
  id: string;
  field: string;
  operator: MindooDBAppConfiguredViewRuleOperator;
  value?: string;
}

/** Field-based value expression used by Haven-managed view mappings. */
export interface MindooDBAppConfiguredViewFieldExpression {
  mode: "field";
  field: string;
}

/** Formula-based value expression used by Haven-managed view mappings. */
export interface MindooDBAppConfiguredViewFormulaExpression {
  mode: "formula";
  expression: MindooDBAppExpression;
}

/** Column expression authoring shape used by Haven-managed view mappings. */
export type MindooDBAppConfiguredViewValueExpression =
  | MindooDBAppConfiguredViewFieldExpression
  | MindooDBAppConfiguredViewFormulaExpression;

/** Rule-based filter stored by Haven for app-owned view mappings. */
export interface MindooDBAppConfiguredViewRuleFilterDefinition {
  mode: "rules";
  match: MindooDBAppConfiguredViewRuleMatchMode;
  rules: MindooDBAppConfiguredViewFilterRule[];
}

/** Formula-based filter stored by Haven for app-owned view mappings. */
export interface MindooDBAppConfiguredViewFormulaFilterDefinition {
  mode: "formula";
  expression: MindooDBAppBooleanExpression;
}

/** Full filter authoring shape stored for Haven-managed app view mappings. */
export type MindooDBAppConfiguredViewFilterDefinition =
  | MindooDBAppConfiguredViewRuleFilterDefinition
  | MindooDBAppConfiguredViewFormulaFilterDefinition;

/** Column definition stored for a Haven-managed app view mapping. */
export interface MindooDBAppConfiguredViewColumn {
  id: string;
  title: string;
  name: string;
  role: MindooDBAppConfiguredViewColumnRole;
  expression: MindooDBAppConfiguredViewValueExpression;
  sorting: MindooDBAppViewSortDirection;
  totalMode: MindooDBAppViewTotalMode;
  hidden: boolean;
}

/** One resolved source binding for an app-owned Haven view mapping. */
export interface MindooDBAppResolvedViewSource {
  origin: string;
  databaseId: string;
  title: string;
  targetMode: "local" | "server";
  connectionId?: string;
  tenantId: string;
  databaseName: string;
}

/** Full Haven-managed view mapping delivered to the running application at launch time. */
export interface MindooDBAppResolvedViewDefinition {
  id: string;
  description?: string;
  categorizationStyle: MindooDBAppConfiguredViewCategorizationStyle;
  previewMode: MindooDBAppConfiguredViewPreviewMode;
  sources: MindooDBAppResolvedViewSource[];
  filter: MindooDBAppConfiguredViewFilterDefinition;
  columns: MindooDBAppConfiguredViewColumn[];
}

/** Permission/capability flags exposed for a database binding inside the app session. */
export type MindooDBAppCapability =
  | "read"
  | "create"
  | "update"
  | "delete"
  | "history"
  | "attachments"
  | "views"
  | "sign"
  | "timestamps"
  | "directory"
  | "freebusy"
  | "calendarshare"
  | "maildelegation"
  | "securelinks"
  | "guestfolders"
  | "sealedchannel"
  | "live";

/**
 * Which browser features the host leaves available to the app. `true` means the host
 * does not block the feature; the browser may still ask the user (camera, microphone,
 * location) or require a click (clipboard, popups). `false` means the host blocks it
 * and the user has to enable it for this app in Haven. Each flag matches the app
 * definition field of the same name (`allowCamera` and so on), so an app can ship with
 * the flag already requested.
 */
export interface MindooDBAppBrowserFeatures {
  /** `window.open` and links with `target="_blank"`. Definition field `allowPopups`. */
  popups: boolean;
  /** `getUserMedia` video. Definition field `allowCamera`. */
  camera: boolean;
  /** `getUserMedia` audio. Definition field `allowMicrophone`. */
  microphone: boolean;
  /** `navigator.geolocation`. Definition field `allowGeolocation`. */
  geolocation: boolean;
  /** `navigator.clipboard.writeText` in response to a user gesture. Definition field `allowClipboardWrite`. */
  clipboardWrite: boolean;
  /**
   * `devicemotion`/`deviceorientation` events (accelerometer, gyroscope, magnetometer).
   * iOS still asks the user. Definition field `allowMotion`.
   */
  motion: boolean;
  /**
   * `window.queryLocalFonts` (the user's installed fonts). The browser still asks the
   * user once. Haven allows it for every app; definition field `allowLocalFonts` only
   * matters for hosts that gate it per app. Absent from hosts older than this field.
   */
  localFonts?: boolean;
  /**
   * `navigator.mediaDevices.getDisplayMedia` (sharing a screen or a window). The browser
   * asks the user what to share every time. Definition field `allowScreenCapture`.
   * Absent from hosts older than this field: treat that as blocked.
   */
  screenCapture?: boolean;
  /** `RTCPeerConnection`. Blocked only for hosted apps. Definition field `allowWebRtc`. */
  webRtc: boolean;
  /** `new Worker`, shared and service workers. Blocked only for hosted apps. Definition field `allowWorkers`. */
  workers: boolean;
}

/** Metadata about the current app launch supplied by the Haven host. */
export interface MindooDBAppLaunchContext {
  appId: string;
  appInstanceId: string;
  appVersion?: string;
  launchId: string;
  runtime: MindooDBAppRuntime;
  /**
   * How the host delivers this app. `"hosted"` means the host serves the app's own
   * build from its cache under an opaque origin: `localStorage`/`sessionStorage` throw
   * on access and the app must not register a service worker of its own. `"external"`
   * means the app was loaded from its own origin with the usual web platform storage.
   *
   * Available synchronously before the bridge connects via {@link isHostedBundleRuntime}.
   */
  hosting: MindooDBAppHostingMode;
  theme: MindooDBAppHostTheme;
  viewport: MindooDBAppViewport | null;
  uiPreferences: MindooDBAppUiPreferences;
  /**
   * The host's currently selected UI language as a BCP-47 language tag (e.g.
   * `"en"`, `"de"`). Apps should map this to their own set of supported
   * locales and fall back to their default when the tag is unknown. Subscribe
   * to {@link MindooDBAppSession.onLocaleChange} to react to live changes.
   */
  locale: string;
  tenantId?: string;
  preferredDatabaseId?: string;
  /**
   * Epoch-millisecond cutoff when the host opened app databases in time travel
   * read-only mode. Absent/null means the app is looking at live data.
   */
  timeTravelDate?: number | null;
  user: {
    id: string;
    username: string;
  };
  licensedProducts?: string[];
  /**
   * The product the host is: the standard Haven (`id: ""`) or a customer build
   * of it. See {@link MindooDBAppHostProfile}; `hostProfileId()` reads the
   * id with the fallback for hosts predating this field (treat absence as the
   * standard Haven).
   */
  hostProfile?: MindooDBAppHostProfile;
  /**
   * Permissions granted to the app as a whole rather than to one database — currently
   * only `"proposeapps"`. Read this before offering a feature that needs one: the
   * corresponding bridge call is refused without it, and finding that out after the
   * user has done the work is worse than hiding the button. Per-database permissions
   * live on {@link MindooDBAppDatabaseInfo.capabilities}.
   *
   * Absent on hosts predating this field; treat that as "no registration-level
   * permissions".
   */
  appPermissions?: MindooDBAppDefinitionRegistrationPermission[];
  /**
   * Browser features the host lets this app use. The iframe sandbox, its `allow`
   * attribute and the hosted app CSP are set by the host from the app's registration,
   * and the browser offers no reliable way to read them from inside the frame. Check
   * this in an initial setup to tell the user which switch to turn on in Haven's app
   * settings before a feature fails silently.
   *
   * Absent on hosts predating this field; treat that as unknown and try the feature.
   */
  browserFeatures?: MindooDBAppBrowserFeatures;
  launchParameters: Record<string, string>;
  databases: MindooDBAppDatabaseInfo[];
  views: MindooDBAppResolvedViewDefinition[];
  /**
   * Set when another app embeds this one as a component (see `components` in
   * haven-app.json). The app then has exactly one database, a sandbox holding the
   * document it should open, and should hide navigation that leads elsewhere
   * ("New", "Open"). Absent for ordinary launches.
   */
  embed?: MindooDBAppEmbedContext;
  /**
   * Set when Haven started this launch without a window, only to run a
   * background task of this kind (see `backgroundTasks` in haven-app.json and
   * {@link MindooDBAppBackgroundTasksApi}). Nobody sees the app: load what the
   * task needs, register the handler, and skip the rest of the start (first
   * full sync, timers, prompts). Haven closes the launch after the run.
   * Absent for ordinary launches.
   */
  backgroundTask?: MindooDBAppBackgroundTaskKind;
}

/** What an embedded component launch is for. */
export interface MindooDBAppEmbedContext {
  embedId: string;
  /** `id` of the component in this app's haven-app.json. */
  componentId: string;
  /**
   * `document` (also when missing): the sandbox with the host's document is this
   * launch's only database. `app` (`scope: "app"` components): the app runs with its
   * own databases as usual; `databaseId` and `docId` are empty. Show the part the
   * component stands for, without the app's own navigation around it.
   */
  scope?: MindooDBAppComponentScope;
  intent: "edit" | "view";
  /** The sandbox database; also the only entry of `databases`. Empty for `scope: "app"`. */
  databaseId: string;
  /** The root document to open. Empty for `scope: "app"`. */
  docId: string;
  /** Name of the app that embeds this one, e.g. "CRM". */
  hostAppLabel: string;
  /** Which of the app's own navigation makes sense inside the host. */
  features: {
    /** Creating further root documents. Always false: the host decides what exists. */
    create: boolean;
    /** Opening other documents. Always false: the sandbox only holds this one. */
    open: boolean;
  };
  /**
   * Set when the host wants the new document to start as a copy of a template
   * (`embeds.open({ template })`): the template's root document id in the sandbox.
   * It and its children are there to read only; copy them into `docId` while it is
   * still empty. Absent otherwise.
   */
  template?: { docId: string };
}

/** Attachment metadata returned by the attachment APIs. */
export interface MindooDBAppAttachmentInfo {
  attachmentId: string;
  fileName: string;
  mimeType: string;
  size: number;
}

/** Preview modes supported by the Haven-hosted attachment preview dialog. */
export type MindooDBAppAttachmentPreviewMode =
  | "image"
  | "pdf"
  | "text"
  | "markdown"
  | "docx"
  | "pptx"
  | "spreadsheet"
  | "video"
  | "audio";

/** Optional parameters for opening an attachment preview in Haven. */
export interface MindooDBAppAttachmentPreviewOptions {
  /** Historical snapshot timestamp previously obtained from `documents.history.getAtTimestamp()`. */
  timestamp?: number;
  /** Stable revision id previously obtained from `documents.listHistory()`. */
  revisionId?: MindooDBAppDocumentRevisionId;
}

export type MindooDBAppDocumentScanPreset =
  | "auto"
  | "a4-portrait"
  | "a4-landscape"
  | "letter-portrait"
  | "letter-landscape";

export interface MindooDBAppScanAttachmentOptions {
  defaultFileName?: string;
  preset?: MindooDBAppDocumentScanPreset;
  mimeType?: "image/jpeg" | "image/png" | "application/pdf";
}

export interface MindooDBAppScanAttachmentResult {
  ok: boolean;
  attachment?: MindooDBAppAttachmentInfo | null;
}

/** Resolved Haven preview session prepared for opening in a separate tab or window. */
export interface MindooDBAppAttachmentPreviewSession {
  sessionId: string;
  previewUrl: string;
}

/** Database entry visible to the app during launch and database listing. */
export interface MindooDBAppDatabaseInfo {
  id: string;
  title: string;
  role?: string;
  capabilities: MindooDBAppCapability[];
  /**
   * Set on a member of a database family (`haven-app.json` `family: true`): the
   * family's logical id. {@link familyMemberId} names the member; `id` is then
   * `<family>:<memberId>`. On the family entry itself `family` is set and
   * `familyMemberId` is absent: it is a template the app cannot open directly.
   */
  family?: string;
  /** The member id of a family member, see {@link family}. */
  familyMemberId?: string;
  /**
   * Set on a handle opened with `openDatabase(id, { timeTravelDate })` (and in
   * a time-travel launch): the epoch-millisecond cutoff the handle shows.
   */
  timeTravelDate?: number;
  /**
   * Where this database keeps attachment bytes on this device. Absent on
   * hosts that predate the field; treat that as `"local"`.
   * See {@link MindooDBAppAttachmentStorage}.
   */
  attachmentStorage?: MindooDBAppAttachmentStorage;
}

/**
 * Where a database keeps attachment bytes on this device:
 *
 * - `"local"`: a local replica that syncs all attachments (or does not sync).
 *   Files are on the device once a sync has finished.
 * - `"onDemand"`: a local replica that only keeps the user's own and pinned
 *   attachments; others stay on the server and are fetched when opened. Use
 *   {@link MindooDBAppAttachmentApi.pin} to keep a file available offline.
 * - `"remote"`: the database is opened directly on the server; nothing is
 *   stored on the device and attachments cannot be pinned.
 */
export type MindooDBAppAttachmentStorage = "local" | "onDemand" | "remote";

/**
 * Whether an attachment is on this device:
 *
 * - `"local"`: the whole file is stored on the device.
 * - `"remote"`: only on the server; opening it needs a connection.
 * - `"queued"`: pinned, the download waits for its turn or a connection.
 * - `"downloading"`: pinned, the download is running (see `bytesLocal`).
 * - `"error"`: the last download attempt failed (see `error`); Haven tries
 *   again on the next sync.
 */
export type MindooDBAppAttachmentAvailabilityState =
  | "local"
  | "remote"
  | "queued"
  | "downloading"
  | "error";

/** Availability of one attachment on this device. */
export interface MindooDBAppAttachmentAvailability {
  docId: string;
  attachmentId: string;
  state: MindooDBAppAttachmentAvailabilityState;
  /** Bytes of the file already on the device (equals `size` when `"local"`). */
  bytesLocal: number;
  /** Size of the whole file. */
  size: number;
  /** Pinned by this or another app on this device. */
  pinned: boolean;
  /** Reason of the last failed download when `state` is `"error"`. */
  error?: string;
}

/** Selects attachments for {@link MindooDBAppAttachmentApi.availability}. */
export interface MindooDBAppAttachmentRef {
  docId: string;
  /** Attachment id or file name; omit for every attachment of the document. */
  attachmentName?: string;
}

/** One pin this app holds, from {@link MindooDBAppAttachmentApi.listPins}. */
export interface MindooDBAppAttachmentPin {
  docId: string;
  /** Absent for a document pin, which covers all its attachments, also later ones. */
  attachmentId?: string;
  /** ISO timestamp of the `pin()` call. */
  pinnedAt: string;
}

/** Result of {@link MindooDBAppAttachmentApi.pin}. */
export interface MindooDBAppAttachmentPinResult {
  /**
   * `"local"` when everything the pin covers is already on the device,
   * `"queued"` when Haven downloads it in the background; follow the progress
   * with {@link MindooDBAppAttachmentApi.onAvailabilityChange}.
   */
  state: "local" | "queued";
  /** Total size of the attachments the pin covers. */
  bytes: number;
}

/** Handle returned by {@link MindooDBAppAttachmentApi.onAvailabilityChange}. */
export interface MindooDBAppAttachmentAvailabilitySubscription {
  dispose(): Promise<void>;
}

/** Options for {@link MindooDBAppSession.openDatabase}. */
export interface MindooDBAppOpenDatabaseOptions {
  /**
   * Open the database read-only as it stood at this moment (epoch ms or a
   * `Date`), next to the live handle: documents, summary queries, history and
   * attachments answer as of the cutoff (app-defined views are not available
   * on such a handle), and every write is
   * rejected with `forbidden`. Requires the `history` capability.
   *
   * The first use of a new cutoff builds that moment's summary from the
   * changefeed (about 1.5 s for 1,000 documents with three revisions each on a
   * laptop); later queries on the handle cost what live ones do. Hosts keep a
   * few recent cutoffs open, so stepping back and forth between dates is
   * cheap — snap a date slider to whole days rather than opening a handle per
   * pixel. In a time-travel launch a cutoff later than the launch date is
   * rejected. Hosts without the feature reject the call, so
   * `openDatabase(id, { timeTravelDate })` never silently returns live data.
   */
  timeTravelDate?: number | Date;
}

/** Lightweight document row returned by list operations. */
export interface MindooDBAppDocumentSummary {
  id: string;
  data?: Record<string, unknown>;
  attachmentCount?: number;
  createdAt?: string;
  updatedAt?: string;
  identityLabel?: string;
  publicKeyFingerprint?: string;
  isDeleted?: boolean;
}

/** Fully loaded document returned by `get()`, `create()`, or `update()`. */
export interface MindooDBAppDocument {
  id: string;
  data: Record<string, unknown>;
  /** Current Automerge heads for causal text edit reconciliation. */
  heads?: string[];
  /**
   * Opaque id of exactly the state returned here — see
   * {@link MindooDBAppDocumentVersion}. Store it to pin a state (an approval,
   * a publication) and read that state back with
   * {@link MindooDBAppDocumentHistoryApi.getAtVersion}. Absent on hosts
   * predating document versions.
   */
  version?: MindooDBAppDocumentVersion;
  attachments?: MindooDBAppAttachmentInfo[];
  createdAt?: string;
  updatedAt?: string;
  /**
   * Named shared key the document's payload is encrypted with — the key another
   * user needs access to before they can open it. Absent for person-encrypted
   * documents (`recipients`), where there is no shareable named key, and on
   * hosts predating this field.
   */
  decryptionKeyId?: string;
  /**
   * Set on a document created with {@link MindooDBAppCreateDocumentInput.groupKeyDocId}:
   * the group document whose members can read it. Absent otherwise and on hosts
   * predating group keys.
   */
  groupKeyDocId?: string;
}

/** Opaque persisted id for a document revision in the MindooDB DAG. */
export type MindooDBAppDocumentRevisionId = string;

/**
 * Opaque id of one exact document state: everything that had been written to
 * the document when it was read, and nothing else.
 *
 * Unlike a timestamp, a version also pins down edits made in parallel on other
 * devices. Approve version `v`, and an edit made offline before the approval
 * that reaches this device afterwards is merged into the live document — but
 * {@link MindooDBAppDocumentHistoryApi.getAtVersion} for `v` still returns the
 * state without it, and {@link MindooDBAppDocumentHistoryApi.changesSince}
 * reports it as `concurrent`.
 *
 * Treat it as a string to store and pass back, never to parse: its format
 * belongs to the host. Two equal strings name the same state; to order two
 * different versions use {@link MindooDBAppDocumentHistoryApi.compareVersions}.
 *
 * Store the version of the state the user actually had on screen (from the
 * `get`, `update` or live result that rendered it), not one read again when
 * they press "Approve" — that could be a state they never saw.
 */
export type MindooDBAppDocumentVersion = string;

/**
 * How version `a` relates to version `b` of the same document
 * ({@link MindooDBAppDocumentHistoryApi.compareVersions}):
 * - `equal`: the same state.
 * - `before`: `a` is an earlier state that `b` builds on — everything in `a`
 *   is in `b`, plus later changes.
 * - `after`: the reverse; `b` is an earlier state of `a`.
 * - `concurrent`: each has changes the other lacks (edits in parallel).
 * - `unknown`: a version this device cannot resolve — its changes have not
 *   synced here yet, its history was purged, or it belongs to another document.
 */
export type MindooDBAppVersionRelation = "equal" | "before" | "after" | "concurrent" | "unknown";

/** One change made after a version; see {@link MindooDBAppVersionChanges}. */
export interface MindooDBAppVersionChange {
  /** Same id space as {@link MindooDBAppDocumentHistoryEntry.revisionId}. */
  revisionId: MindooDBAppDocumentRevisionId;
  /** When the author made the change, by the author's device clock. */
  timestamp: number;
  /**
   * When a witnessing server accepted the change (epoch ms), signed by that
   * server; see {@link MindooDBAppRevisionVerification}. Unlike `timestamp` it
   * cannot be set back on an offline device, so use it for deadlines. Absent
   * until the change reached a witness.
   */
  receivedAt?: number;
  publicKey: string;
  publicKeyFingerprint?: string;
  identityLabel?: string;
  /**
   * `false`: written on top of the version (its author had that state).
   * `true`: written without it — an edit made in parallel that was merged in
   * afterwards.
   */
  concurrent: boolean;
  /** The change deleted the document. */
  isDeleted?: boolean;
  /**
   * Fields the change touched, list indexes as `[]` (`"title"`,
   * `"chapters[].text"`). Only with `{ details: true }`.
   */
  paths?: string[];
  /** Set when an AI agent made the change. Only with `{ details: true }`. */
  agent?: MindooDBAppDocumentHistoryAgent;
}

/** Result of {@link MindooDBAppDocumentHistoryApi.changesSince}. */
export interface MindooDBAppVersionChanges {
  /** The document's current version: `changes` lead from the given version to it. */
  currentVersion: MindooDBAppDocumentVersion;
  /** How the given version relates to `currentVersion`. */
  relation: MindooDBAppVersionRelation;
  /**
   * Every change in the current state that the given version lacks, oldest
   * first. Empty for `equal` and `unknown`.
   */
  changes: MindooDBAppVersionChange[];
  /** More changes than the host returns in one call; the oldest are listed. */
  truncated?: boolean;
}

/** One entry in the document history timeline. */
/** How an AI agent made a revision; see {@link MindooDBAppDocumentHistoryEntry.agent}. */
export interface MindooDBAppDocumentHistoryAgent {
  /** `haven-assistant`, `webmcp` (agent in the browser) or `mcp` (agent on this computer). */
  via: string;
  /** Tool the agent called, e.g. `todo_tasks_complete`. */
  tool?: string;
  /** Language model, known for Haven's assistant only. */
  model?: string;
  /** The user confirmed the tool call before it ran. */
  confirmed?: boolean;
}

export interface MindooDBAppDocumentHistoryEntry {
  revisionId: MindooDBAppDocumentRevisionId;
  timestamp: number;
  heads?: string[];
  /** The document's state after this revision; see {@link MindooDBAppDocumentVersion}. */
  version?: MindooDBAppDocumentVersion;
  publicKey: string;
  publicKeyFingerprint?: string;
  identityLabel?: string;
  isDeleted: boolean;
  isCurrent: boolean;
  summary?: string;
  /**
   * Set when an AI agent made this change on the user's behalf (through an app
   * tool or Haven's assistant). The author is still `identityLabel`: show it as
   * "Name (AI agent)". Absent for the user's own changes and on older hosts.
   */
  agent?: MindooDBAppDocumentHistoryAgent;
  /**
   * Named shared key this revision was written with, so a key change along the
   * timeline stays visible. Absent for person-encrypted revisions and on hosts
   * predating this field. See {@link MindooDBAppDocument.decryptionKeyId}.
   */
  decryptionKeyId?: string;
  /**
   * The revisions this one was written on top of — the edges of the signed
   * change graph, in the same id space as {@link revisionId}. More than one id
   * means this revision merged concurrent branches.
   *
   * A timeline is a linearization of that graph, so an id here may name a
   * revision the timeline does not list (a change that left the document state
   * untouched produces no timeline row). Draw only the edges whose endpoints you
   * have; use {@link MindooDBAppDocumentHistoryApi.getAtHeads} to reconstruct
   * state from the full list.
   */
  dependencyIds?: string[];
}

/**
 * Which side of a revision to read: the state it produced (`after`, the
 * default), or the state it was written against (`before`).
 *
 * `before` is a single document even for a revision that merged several
 * branches: it is the merge of all its parents, which is what its author had
 * loaded. For the document's creation there is no prior state, so `before`
 * reports a `missing` snapshot.
 */
export type MindooDBAppRevisionPhase = "before" | "after";

/**
 * The cryptographic record behind one revision, as it sits in the append-only
 * store — what a seal or an audit needs and what {@link MindooDBAppDocumentHistoryEntry}
 * deliberately omits.
 *
 * Nothing here requires the document's decryption key. `metadataSignature`
 * covers the entry id, and an entry id ends in the hash of the *plaintext*
 * Automerge change, so an outsider can attribute every change to a key and
 * order the whole edit DAG while learning nothing about what any change
 * contained.
 *
 * Byte fields are base64 rather than `Uint8Array` because these records are
 * written verbatim into evidence bundles as JSON, and read back years later by
 * a verifier that has no Haven, no tenant and no network.
 */
export interface MindooDBAppRevisionVerification {
  /** Matches `revisionId` in {@link MindooDBAppDocumentHistoryEntry}. */
  revisionId: MindooDBAppDocumentRevisionId;
  /** Store entry id: `<docId>_d_<depsFingerprint>_<automergeChangeHash>`. */
  entryId: string;
  entryType: string;
  docId: string;
  /** Database name the entry lives under; bound into the witness receipt. */
  dbid: string;
  /** SHA-256 of the *encrypted* payload. */
  contentHash: string;
  createdAt: number;
  createdByPublicKey: string;
  decryptionKeyId: string;
  dependencyIds: string[];
  attachmentRefs?: MindooDBAppEntryAttachmentRef[];
  provenance?: MindooDBAppEntryProvenance;
  /** Base64 legacy signature, over the ciphertext only. */
  signature: string;
  /**
   * Base64 signature over the canonical metadata layout, which includes the
   * entry id. Absent on entries written before this field existed — those
   * cannot be bound to a plaintext change at all, and a verifier must report
   * them as unattributable rather than pass them.
   */
  metadataSignature?: string;
  /** Epoch ms at which a witnessing server accepted the entry. */
  receivedAt?: number;
  receivedByPublicKey?: string;
  /** Base64 Ed25519 signature by the witness over the receipt layout. */
  receivedDateSignature?: string;
  receiptScheme?: string;
  entryVersion?: number;
  /**
   * The tenant's trusted witness keys *as of* `receivedAt`. A receipt is only
   * worth something if its signer was trusted when it was made, and that set
   * changes over a tenant's life — so it is resolved at read time and carried
   * along, not left for the verifier to guess.
   */
  trustedWitnessKeys?: string[];
}

/** Attachment reference bound into an entry's metadata signature. */
export interface MindooDBAppEntryAttachmentRef {
  attachmentId: string;
  lastChunkId: string;
  size: number;
}

/** Where a copied entry came from, as recorded in its signed metadata. */
export interface MindooDBAppEntryProvenance {
  sourceTenantId: string;
  sourceDbId: string;
  source: {
    entryType: string;
    id: string;
    docId: string;
    decryptionKeyId: string;
    createdAt: number;
    dependencyIds: string[];
    contentHash: string;
    createdByPublicKey: string;
    attachmentRefs?: MindooDBAppEntryAttachmentRef[];
  };
  /** Base64 signature by the original author. */
  sourceMetadataSignature?: string;
}

/** Historical snapshot returned for a document at a specific timestamp. */
export interface MindooDBAppHistoricalDocument {
  id: string;
  revisionId?: MindooDBAppDocumentRevisionId;
  timestamp: number;
  heads?: string[];
  /** The state returned; see {@link MindooDBAppDocumentVersion}. Absent when `missing`. */
  version?: MindooDBAppDocumentVersion;
  state: "missing" | "deleted" | "exists";
  data: Record<string, unknown> | null;
  attachments?: MindooDBAppAttachmentInfo[];
  attachmentSnapshotRevisionId?: MindooDBAppDocumentRevisionId | null;
}

/** Query options for paging through changefeed-backed document listings in a database. */
export interface MindooDBAppDocumentListQuery {
  /**
   * Opaque changefeed checkpoint previously returned as `nextCursor`.
   * Omit or pass `null` to start from the beginning of the changefeed.
   */
  cursor?: string | null;
  /** Maximum number of matches to return (host default: 50). */
  limit?: number;
  /** Skip this many matching entries after the cursor without loading their bodies. */
  skip?: number;
  /**
   * Deletion-state filter (default `"existing"`). Use `"all"` for derived
   * indexes so deletions become visible and can be removed downstream.
   */
  status?: "all" | "existing" | "deleted";
  /** Return only `{ id, isDeleted }` per row — the fastest listing mode. */
  metadataOnly?: boolean;
  /** Project specific top-level JSON fields into `data` instead of the full document. */
  fields?: string[];
  /** Simple equality filter on top-level document data fields. */
  filter?: Record<string, unknown>;
  /**
   * Restrict the listing to documents whose id matches this prefix. Matching is
   * boundary-aware: an id matches when it equals `idPrefix` exactly or begins
   * with `<idPrefix>_`, mirroring the `<prefix>_<base62>` ids produced by
   * `documents.create({ idPrefix })`. So `"cls"` matches `cls_…` documents but
   * not an unrelated `classroom_…` id.
   *
   * Unlike `filter` (a data-field equality applied *after* each document body is
   * loaded), the id-prefix filter is applied on the changefeed metadata *before*
   * loading — so a content-type prefix listing never ships unrelated document
   * bodies across the bridge. Prefer it over `filter: { type }` when your ids
   * carry a per-type prefix.
   */
  idPrefix?: string;
}

/** Query options for {@link MindooDBAppDocumentApi.listInaccessible}. */
export interface MindooDBAppInaccessibleDocumentListQuery {
  /**
   * Restrict the listing to documents whose id matches this prefix. Matching is
   * the same boundary-aware rule as {@link MindooDBAppDocumentListQuery.idPrefix}.
   */
  idPrefix?: string;
}

/**
 * A document that exists in the local store but the current user cannot open.
 * Built from unsigned `doc_create` (or `doc_snapshot`) metadata — no payload
 * and no CAS access for the app.
 */
export interface MindooDBAppInaccessibleDocument {
  id: string;
  createdAt: string;
  decryptionKeyId: string;
  /** Directory display name of the origin author, when the host can resolve it. */
  authorLabel?: string;
}

/** Result of {@link MindooDBAppDocumentApi.listInaccessible}. */
export interface MindooDBAppInaccessibleDocumentListResult {
  items: MindooDBAppInaccessibleDocument[];
}

/** Paged result returned by `documents.list()`. */
export interface MindooDBAppDocumentListResult {
  items: MindooDBAppDocumentSummary[];
  /**
   * Checkpoint reached by this page — persist it and pass it back as
   * `cursor` to resume. `null` when there were no changes after the
   * supplied cursor.
   */
  nextCursor: string | null;
}

/** Latest known changefeed cursor for a database. */
export interface MindooDBAppDocumentHeadCursorResult {
  cursor: string | null;
}

/** Opaque cursor representing the DB state reflected in a bridge-built view snapshot. */
export interface MindooDBAppViewCursorResult {
  viewCursor: string | null;
}

/** Lightweight document row returned by multi-source view-cursor delta queries. */
export interface MindooDBAppScopedDocumentSummary extends MindooDBAppDocumentSummary {
  origin: string;
  databaseId: string;
}

/** Result returned when querying document changes since a view snapshot cursor. */
export interface MindooDBAppViewCursorDocumentListResult {
  items: MindooDBAppScopedDocumentSummary[];
  nextCursor: string | null;
}

/**
 * Tier of an access-control decision. `tier1` decisions are fully determined by
 * the signer/policy; `tier2` decisions depend on document content rules.
 */
export type MindooDBAppAccessTier = "tier1" | "tier2";

/**
 * Result of a non-throwing write-access prediction (`documents.canCreate`,
 * `canChange`, `canDelete`, `canUndelete`). `allowed === true` means the host
 * predicts the operation would succeed for the current app and identity,
 * accounting for the app's granted capabilities, time-travel read-only mode,
 * and the database's MindooDB write access policy. `reason` is a human-readable
 * explanation suitable for tooltips/audit logs.
 */
export interface MindooDBAppAccessDecision {
  allowed: boolean;
  reason: string;
  tier: MindooDBAppAccessTier;
  matchedRuleId?: string;
}

/**
 * Options for person-bound (`recipients`) encryption.
 *
 * Matches MindooDB `recipientOptions`. The launching user is included as a
 * reader unless {@link includeSelf} is `false`.
 */
/** Options of `documents.addRecipients`. */
/**
 * A deposit key of a key group (MindooDB docs/userkeys.md §6.8): depositors who cannot
 * read the database (a gateway with `doc_deposit`, a guest) seal deliveries to
 * `publicKeyPem` (`recipients: [{ devicePem }]` on their side); the group's members
 * open them, members added later included.
 */
export interface MindooDBAppDepositKey {
  /** Id of the document holding the private half (sealed with the group's key). */
  docId: string;
  /** The key group document whose members open deliveries. */
  groupDocId: string;
  /** Public half (SPKI PEM) depositors seal to. */
  publicKeyPem: string;
  /** Fingerprint of `publicKeyPem`, as the recipient wraps of a delivery carry it. */
  fingerprint: string;
  /** Creation time (ms). */
  createdAt: number;
}

export interface MindooDBAppAddRecipientsOptions {
  /**
   * `"all"` (default): new readers decrypt everything written so far, as far
   * back as the caller can read it.
   * `"none"`: they only read what is written after they were added (existing
   * attachments of the document included, so use it for chats, not for
   * sharing a document).
   */
  history?: "all" | "none";
}

export interface MindooDBAppRecipientOptions {
  /**
   * When `false`, the launching user is not added as a reader. Use this to
   * create a document for someone else (a drop box): `set` still writes the
   * initial values, then only `recipients` can decrypt later. Defaults to
   * `true`. Empty `recipients` with `includeSelf: false` is rejected by the
   * host — it would produce a document nobody can read.
   */
  includeSelf?: boolean;
}

/**
 * Payload used when creating a new document.
 *
 * `set` becomes the initial top-level document state, mirroring the update
 * API's field-assignment language while still creating a brand-new document.
 */
export interface MindooDBAppCreateDocumentInput {
  set: Record<string, unknown>;
  /** Optional named document key. Defaults to `"default"` when omitted. */
  decryptionKeyId?: string;
  /**
   * Usernames to encrypt this new document for (person-bound User-Keys).
   * Mutually exclusive with {@link decryptionKeyId}. The launching user is
   * included by the host unless {@link recipientOptions}.includeSelf is
   * `false`.
   */
  recipients?: string[];
  /** Sealed-create options. Only used when {@link recipients} is set. */
  recipientOptions?: MindooDBAppRecipientOptions;
  /**
   * Encrypt the new document with the key series of a **group document**: a
   * document of the same database created with {@link recipients}. Everyone the
   * group document is sealed to can read it; `addRecipients` / `removeRecipients`
   * on the group document apply to all documents that use it (removing rotates
   * the key, so a removed member cannot read anything written afterwards). This
   * is how a chat keeps one member list for any number of messages.
   *
   * Mutually exclusive with {@link decryptionKeyId} and {@link recipients}. The
   * launching user must be a member of the group document. With a caller-chosen
   * {@link id}, pass {@link assumeUniqueId}.
   */
  groupKeyDocId?: string;
  /**
   * Optional caller-provided document id. When omitted, MindooDB generates a
   * MongoDB-style ObjectId (24 lowercase hex characters). When provided, the id
   * must match `^[a-z][a-z0-9_]*$`: the first character is a lowercase ASCII
   * letter and subsequent characters may be lowercase ASCII letters, ASCII
   * digits, or `_`. Uppercase is rejected because ids end up in on-disk
   * filenames, and those file systems are case-insensitive.
   *
   * If a document with this id already exists locally, MindooDB returns the
   * existing document instead of creating a new one (idempotent create), and
   * the values in `set` are NOT applied. Caller-provided ids are useful for
   * loading a known well-known document directly without first building a
   * view, and for migrations that want to preserve external ids.
   *
   * Documents created with the same caller-provided id on independent replicas
   * share Automerge ancestry, so subsequent edits on either replica still
   * merge correctly when the replicas sync.
   *
   * Mutually exclusive with `idPrefix`.
   */
  id?: string;
  /**
   * Caller assertion that the provided `id` was generated randomly with
   * enough entropy that no other replica can create the same id concurrently
   * (e.g. an app-side `<prefix>_<uuid>` scheme). Only meaningful together
   * with `id`.
   *
   * With this flag the create behaves like the `idPrefix` path: the initial
   * `set` values are baked into the single `doc_create` entry — no
   * deterministic seed change and no follow-up change entry. This halves the
   * store entries for bulk imports whose documents cross-reference each other
   * by pre-generated random ids.
   *
   * WARNING: do NOT set this for fixed/well-known ids (settings singletons
   * etc.) — concurrent creates of the same id would fork instead of converge.
   */
  assumeUniqueId?: boolean;
  /**
   * Optional short prefix (1–10 ASCII-alphanumeric chars, starting with a
   * letter, no `_`) for a host-generated document id. The final id is
   * `<idPrefix>_<22-char-base62(uuidv7)>`, e.g. `cls_0BqXa9yTFn2M4kVzR1sWpq`
   * — unique by construction and time-sortable within the same prefix.
   *
   * Unlike a caller-provided `id`, uniqueness is guaranteed by MindooDB, so
   * the initial `set` values are baked into the single `doc_create` entry (no
   * follow-up change entry). Requires a host with idPrefix support (MindooDB
   * >= 0.0.33).
   *
   * Mutually exclusive with `id`.
   */
  idPrefix?: string;
}

export interface MindooDBAppTextEdit {
  index: number;
  deleteCount: number;
  insert?: string;
}

export interface MindooDBAppTextPatch {
  path: Array<string | number>;
  baseHeads?: string[];
  edits: MindooDBAppTextEdit[];
}

export type MindooDBAppRichTextScalar =
  | string
  | number
  | boolean
  | null;

export interface MindooDBAppRichTextImmutableString {
  type: "immutableString";
  value: string;
}

export type MindooDBAppRichTextMaterializeValue =
  | MindooDBAppRichTextScalar
  | MindooDBAppRichTextImmutableString
  | MindooDBAppRichTextMaterializeValue[]
  | { [key: string]: MindooDBAppRichTextMaterializeValue };

export interface MindooDBAppRichTextTextSpan {
  type: "text";
  value: string;
  marks?: Record<string, MindooDBAppRichTextMaterializeValue>;
}

export interface MindooDBAppRichTextBlockSpan {
  type: "block";
  value: Record<string, MindooDBAppRichTextMaterializeValue>;
}

export type MindooDBAppRichTextSpan =
  | MindooDBAppRichTextTextSpan
  | MindooDBAppRichTextBlockSpan;

export interface MindooDBAppRichTextMarkRange {
  index: number;
  length: number;
  marks: Record<string, MindooDBAppRichTextMaterializeValue>;
}

export interface MindooDBAppRichTextSpliceStep {
  type: "splice";
  index: number;
  deleteCount: number;
  insert?: string;
  marks?: MindooDBAppRichTextMarkRange[];
}

export type MindooDBAppRichTextStep = MindooDBAppRichTextSpliceStep;

export interface MindooDBAppRichTextStepPatch {
  /** Path to the Automerge rich-text field inside the document payload. */
  path: Array<string | number>;
  /** Automerge heads of the document state these positional steps were based on. */
  baseHeads?: string[];
  /** Ordered rich-text positional operations to apply with Automerge splice/mark. */
  steps: MindooDBAppRichTextStep[];
}

export interface MindooDBAppRichTextPatch {
  /** Path to the Automerge rich-text field inside the document payload. */
  path: Array<string | number>;
  /** Automerge heads of the document state this rich-text snapshot was based on. */
  baseHeads?: string[];
  /** Full JSON-safe span snapshot to apply with Automerge `updateSpans`. */
  spans?: MindooDBAppRichTextSpan[];
  /** Ordered snapshots to apply one-by-one so each `updateSpans` diff stays transaction-sized. */
  spansSequence?: MindooDBAppRichTextSpan[][];
  /** Optional Automerge `updateSpans` configuration, kept JSON-safe over the bridge. */
  updateSpansConfig?: Record<string, unknown>;
}

export interface MindooDBAppRichTextSnapshot {
  path: Array<string | number>;
  heads?: string[];
  spans: MindooDBAppRichTextSpan[];
}

/**
 * Where a text cursor should be created: a character index (clamped to the
 * text length), or the start/end of the text.
 */
export type MindooDBAppTextCursorPosition = number | "start" | "end";

/** Options for `documents.getTextCursors()` and `documents.resolveTextCursors()`. */
export interface MindooDBAppTextCursorOptions {
  /**
   * Address the text as it was at these heads (e.g. the `heads` of the
   * document version your editor rendered) instead of the current version.
   */
  heads?: string[];
  /**
   * Only for `getTextCursors()`: where a cursor goes when the character it
   * points at is deleted. `"after"` (default) or `"before"`.
   */
  move?: "before" | "after";
  /** Read a historical revision from `documents.listHistory()` instead. */
  revisionId?: MindooDBAppDocumentRevisionId;
}

/** Result of `documents.getTextCursors()`. */
export interface MindooDBAppTextCursorsResult {
  path: Array<string | number>;
  /** Heads of the document version the positions were read against. */
  heads: string[];
  /** One opaque cursor string per requested position, in request order. */
  cursors: string[];
}

/** Result of `documents.resolveTextCursors()`. */
export interface MindooDBAppTextCursorPositionsResult {
  path: Array<string | number>;
  /** Heads of the document version the cursors were resolved against. */
  heads: string[];
  /** One character index per requested cursor, in request order. */
  positions: number[];
}

export interface MindooDBAppRichTextGetOptions {
  /** Stable revision id previously obtained from `documents.listHistory()`. */
  revisionId?: MindooDBAppDocumentRevisionId;
}

/** Binary Automerge snapshot of the full internal document. */
export interface MindooDBAppAutomergeSnapshot {
  binary: Uint8Array;
  heads: string[];
}

export interface MindooDBAppAutomergeGetOptions {
  /** Stable revision id previously obtained from `documents.listHistory()`. */
  revisionId?: MindooDBAppDocumentRevisionId;
}

/** Raw Automerge change bytes produced by a local replica. */
export interface MindooDBAppAutomergeChangesPatch {
  /** Heads the client had when authoring `changes`; optional, for correlation only. */
  baseHeads?: string[];
  /**
   * Heads of the local replica after authoring `changes`. When provided, the
   * apply response includes `changesSince` for incremental reconciliation.
   */
  replicaHeads?: string[];
  /** Change bytes from `Automerge.getChangesSince`; merged into Haven's current doc. */
  changes: Uint8Array[];
}

/** Incremental catch-up bytes for a local replica after an apply merge. */
export interface MindooDBAppAutomergeChangesSince {
  /** Echo of `replicaHeads` from the request. */
  sinceHeads: string[];
  /** Changes on the merged canonical doc that the replica is missing. */
  changes: Uint8Array[];
}

export interface MindooDBAppAutomergePatchResult {
  document: MindooDBAppDocument;
  heads: string[];
  /**
   * Present when the request included `replicaHeads`. Apply locally with
   * `Automerge.applyChanges` instead of reloading a full snapshot.
   */
  changesSince?: MindooDBAppAutomergeChangesSince;
}

/**
 * Sets the value at `path` inside the document payload.
 *
 * Creates the field if it does not exist, or replaces the existing value.
 * `path` addresses a property using object keys and list indices, for example
 * `["workbook", "worksheetsById", "ws-1", "title"]`.
 *
 * Strings become collaborative text. Use `MindooDBAppValue.atomic()`,
 * `.counter()` or `.timestamp()` for values that need another type; they may
 * also be nested inside objects and arrays.
 */
export interface MindooDBAppJsonSetPatch {
  path: Array<string | number>;
  value: unknown;
}

/**
 * Removes the value at `path` from the document payload.
 *
 * For object properties this deletes the key; for list entries the host
 * decides whether unset is supported and may reject the patch.
 */
export interface MindooDBAppJsonUnsetPatch {
  path: Array<string | number>;
}

/**
 * Inserts one or more values into the list located at `path`.
 *
 * `index` is the insertion point within the current list, where `0` prepends
 * and `list.length` appends. Existing entries at or after `index` shift right.
 */
export interface MindooDBAppJsonListInsertPatch {
  path: Array<string | number>;
  index: number;
  values: unknown[];
}

/**
 * Deletes a contiguous run of entries from the list located at `path`.
 *
 * Removes `deleteCount` entries starting at `index`. Subsequent entries shift
 * left to fill the gap.
 */
export interface MindooDBAppJsonListDeletePatch {
  path: Array<string | number>;
  index: number;
  deleteCount: number;
}

/**
 * Splices text at `path` using Automerge text semantics.
 */
export interface MindooDBAppJsonTextSplicePatch {
  path: Array<string | number>;
  index: number;
  deleteCount: number;
  insert?: string;
}

/**
 * Applies one or more marks to a text range at `path`.
 */
export interface MindooDBAppJsonTextMarkPatch {
  path: Array<string | number>;
  index: number;
  length: number;
  marks: Record<string, MindooDBAppRichTextMaterializeValue>;
}

/**
 * Removes marks from a text range at `path`.
 */
export interface MindooDBAppJsonTextUnmarkPatch {
  path: Array<string | number>;
  index: number;
  length: number;
  names: string[];
}

/**
 * Adds `delta` (negative to decrement) to the counter at `path`.
 *
 * Increments made concurrently on different devices are summed when they
 * merge, so two users who each add 1 end at +2 instead of one overwriting the
 * other, which is what a `set` of a plain number would do. A missing field is
 * initialized as a counter holding `delta`; create shared counters up front
 * with `MindooDBAppValue.counter()` instead, because two devices that create
 * the same counter concurrently keep only one creation. Incrementing a field
 * that holds a plain number (not a counter) is rejected by the host. `delta` must be a
 * safe integer.
 */
export interface MindooDBAppJsonCounterIncrementPatch {
  path: Array<string | number>;
  delta: number;
}

export interface MindooDBAppJsonPatch {
  /**
   * Automerge heads of the document snapshot this JSON patch was authored
   * against. Hosts can use this to apply order-sensitive edits at the original
   * causal version and merge them with concurrent changes.
   */
  baseHeads?: string[];
  set?: MindooDBAppJsonSetPatch[];
  unset?: MindooDBAppJsonUnsetPatch[];
  listInsert?: MindooDBAppJsonListInsertPatch[];
  listDelete?: MindooDBAppJsonListDeletePatch[];
  textSplice?: MindooDBAppJsonTextSplicePatch[];
  textMark?: MindooDBAppJsonTextMarkPatch[];
  textUnmark?: MindooDBAppJsonTextUnmarkPatch[];
  /** Increment collaborative counters. Applied last. */
  counterIncrement?: MindooDBAppJsonCounterIncrementPatch[];
}

/**
 * Sparse patch payload used when updating an existing document.
 *
 * Prefer targeted `set` / `unset` operations over whole-document rewrites so
 * MindooDB can preserve more meaningful change history and Automerge can merge
 * smaller, more intentional updates.
 */
export interface MindooDBAppUpdateDocumentInput {
  /** Top-level fields to assign on the document. */
  set?: Record<string, unknown>;
  /** Top-level fields to remove from the document entirely. */
  unset?: string[];
  /** Granular JSON operations to apply at document paths. */
  json?: MindooDBAppJsonPatch;
  /** Granular text edits to apply at document paths. */
  text?: MindooDBAppTextPatch[];
  /** Rich-text span snapshots to apply at document paths. */
  richText?: MindooDBAppRichTextPatch[];
  /** Rich-text positional steps to apply at document paths. */
  richTextSteps?: MindooDBAppRichTextStepPatch[];
}

/** One document of an `updateMany` call. */
export interface MindooDBAppDocumentUpdate {
  docId: string;
  patch: MindooDBAppUpdateDocumentInput;
}

/** What an `updateMany` or `undeleteMany` call did, by document id. */
export interface MindooDBAppUpdateManyResult {
  /** The changed documents in input order, each once. */
  changed: string[];
  /** Missing, deleted (for `undeleteMany`: not deleted) or unreadable documents. */
  skipped: string[];
}

/** Query used for history lookups at a specific timestamp. */
export interface MindooDBAppHistoryQuery {
  timestamp: number;
}

/** Optional parameters for establishing the app bridge connection. */
export interface MindooDBAppBridgeConnectOptions {
  /**
   * Launch id issued by Haven. Defaults to the `mindoodbAppLaunchId` query
   * parameter that Haven appends to the app URL.
   */
  launchId?: string;
  /**
   * Origin the handshake `postMessage` is sent to (default `"*"`). Pin this
   * to the Haven origin when it is known.
   */
  targetOrigin?: string;
  /** How long to wait for the host to answer the handshake before rejecting (default 10000 ms). */
  connectTimeoutMs?: number;
  /**
   * When `false`, the SDK does not listen for Haven's host keyboard shortcuts
   * (workspace / app drawer). Default is on: the same chords Haven handles
   * on its own pages are reported from inside the iframe.
   */
  hostShortcuts?: boolean;
  /**
   * When `false`, download links stay as they are. Default is on: in Haven's own
   * apps (iOS, Android, desktop; `session.getDevice().platform` other than
   * `"browser"`), a click on `<a download>` with a `blob:` or `data:` URL (also
   * `a.click()`) hands the file to `session.files.share` instead, because a frame
   * there cannot download it. In a browser nothing changes.
   */
  downloadsToShare?: boolean;
}

/** Initial postMessage handshake sent from the app to the Haven. */
export interface MindooDBAppBridgeConnectMessage {
  protocol: "mindoodb-app-bridge";
  type: "mindoodb-app:connect";
  launchId: string;
}

/** Handshake acknowledgement returned by the Haven host. */
export interface MindooDBAppBridgeConnectedMessage {
  protocol: "mindoodb-app-bridge";
  type: "mindoodb-app:connected";
}

/** Handshake error returned when the Haven host rejects a launch. */
export interface MindooDBAppBridgeHandshakeErrorMessage {
  protocol: "mindoodb-app-bridge";
  type: "mindoodb-app:error";
  error: string;
}

/** Structured error payload transported over bridge RPC or stream messages. */
export interface MindooDBAppBridgeErrorPayload {
  code: string;
  message: string;
}

/** Request envelope used by the port-based RPC transport. */
export interface MindooDBAppBridgeRpcRequest<TParams = unknown> {
  protocol: "mindoodb-app-bridge";
  kind: "request";
  id: string;
  method: string;
  params: TParams;
  /**
   * The agent tool call this request belongs to (`agent-invoke` callId). Set by
   * the SDK while a tool runs, or inside {@link MindooDBAppAgentApi.withCall};
   * Haven marks the resulting document changes as made by an AI agent.
   */
  agentCallId?: string;
}

/** Successful RPC response envelope. */
export interface MindooDBAppBridgeRpcSuccess<TResult = unknown> {
  protocol: "mindoodb-app-bridge";
  kind: "success";
  id: string;
  result: TResult;
}

/** Failed RPC response envelope. */
export interface MindooDBAppBridgeRpcError {
  protocol: "mindoodb-app-bridge";
  kind: "error";
  id: string;
  error: MindooDBAppBridgeErrorPayload;
}

/** Union of all RPC-level bridge messages. */
export type MindooDBAppBridgeRpcMessage =
  | MindooDBAppBridgeRpcRequest
  | MindooDBAppBridgeRpcSuccess
  | MindooDBAppBridgeRpcError;

/** Result returned when the host opens a streamed attachment channel. */
export interface MindooDBAppBridgeStreamOpenResult {
  streamId: string;
}

/** Request asking the host for the next chunk on a read stream. */
export interface MindooDBAppBridgeStreamReadRequest {
  protocol: "mindoodb-app-bridge";
  kind: "stream-read";
  streamId: string;
}

/** Request sending one chunk over a write stream. */
export interface MindooDBAppBridgeStreamWriteRequest {
  protocol: "mindoodb-app-bridge";
  kind: "stream-write";
  streamId: string;
  chunk: ArrayBuffer;
}

/** Request closing a stream gracefully. */
export interface MindooDBAppBridgeStreamCloseRequest {
  protocol: "mindoodb-app-bridge";
  kind: "stream-close";
  streamId: string;
}

/** Request aborting a stream due to cancellation or failure. */
export interface MindooDBAppBridgeStreamAbortRequest {
  protocol: "mindoodb-app-bridge";
  kind: "stream-abort";
  streamId: string;
}

/** Streamed attachment payload delivered over the message port. */
export interface MindooDBAppAttachmentChunk {
  protocol: "mindoodb-app-bridge";
  kind: "stream-chunk";
  streamId: string;
  chunk?: ArrayBuffer;
  done: boolean;
}

/** Host acknowledgement for a write/close/abort stream request. */
export interface MindooDBAppBridgeStreamAck {
  protocol: "mindoodb-app-bridge";
  kind: "stream-ack";
  streamId: string;
}

/** Stream-level error message. */
export interface MindooDBAppBridgeStreamError {
  protocol: "mindoodb-app-bridge";
  kind: "stream-error";
  streamId: string;
  error: MindooDBAppBridgeErrorPayload;
}

/** Union of all non-RPC stream transport messages. */
export type MindooDBAppBridgeStreamMessage =
  | MindooDBAppBridgeStreamReadRequest
  | MindooDBAppBridgeStreamWriteRequest
  | MindooDBAppBridgeStreamCloseRequest
  | MindooDBAppBridgeStreamAbortRequest
  | MindooDBAppAttachmentChunk
  | MindooDBAppBridgeStreamAck
  | MindooDBAppBridgeStreamError;

/** Host-pushed event emitted when the Haven theme changes. */
export interface MindooDBAppBridgeThemeChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "theme-changed";
  theme: MindooDBAppHostTheme;
}

/** Host-pushed event emitted when the Haven iframe viewport changes. */
export interface MindooDBAppBridgeViewportChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "viewport-changed";
  viewport: MindooDBAppViewport;
}

/** Host-pushed event emitted when host-controlled UI preferences change. */
export interface MindooDBAppBridgeUiPreferencesChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "ui-preferences-changed";
  uiPreferences: MindooDBAppUiPreferences;
}

/** Host-pushed event emitted when the Haven UI language changes. */
export interface MindooDBAppBridgeLocaleChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "locale-changed";
  /** BCP-47 language tag of the newly selected host locale (e.g. `"de"`). */
  locale: string;
}

/**
 * Host-pushed event carrying a changed live-query result.
 *
 * The host only sends this when the result fingerprint actually changed
 * (or after an explicit `refresh()`), so bursts of writes produce at most
 * one coalesced push per re-evaluation.
 */
/**
 * Host-pushed change of an attachment's availability on this device (a
 * pinned download progressed, finished or failed, or a pin was released).
 */
export interface MindooDBAppBridgeAttachmentAvailabilityMessage {
  protocol: "mindoodb-app-bridge";
  kind: "attachment-availability";
  subscriptionId: string;
  availability: MindooDBAppAttachmentAvailability;
}

export interface MindooDBAppBridgeQueryResultMessage {
  protocol: "mindoodb-app-bridge";
  kind: "query-result";
  subscriptionId: string;
  result: MindooDBAppQueryResult;
}

/**
 * Host-pushed event fired after the view behind a navigator applied a
 * change batch. The navigator surface (entries, counts, positions) may
 * have changed; apps typically re-read the visible page.
 */
export interface MindooDBAppBridgeViewChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "view-changed";
  navigatorId: string;
  stats: MindooDBAppViewUpdateStats;
  /** `true` once the view is complete; hosts before this field do not send it. */
  complete?: boolean;
}

/** Host-pushed progress of an update an app waits for (see {@link MindooDBAppViewUpdateOptions}). */
export interface MindooDBAppBridgeViewUpdateProgressMessage {
  protocol: "mindoodb-app-bridge";
  kind: "view-update-progress";
  /** The id the app gave with the call. */
  updateId: string;
  progress: MindooDBAppViewUpdate;
}

/**
 * Host-pushed event announcing that this launch is about to be torn down.
 *
 * Removing an iframe from the DOM discards messages its port has not delivered yet, and
 * `pagehide` does not reliably fire for frames — so an app with queued asynchronous writes
 * would lose them. The host therefore asks first and waits, briefly, for
 * {@link MindooDBAppBridgeBeforeCloseAck}.
 *
 * The host proceeds after a short timeout regardless, so an app that does not answer is
 * not able to block the close.
 */
export interface MindooDBAppBridgeBeforeCloseMessage {
  protocol: "mindoodb-app-bridge";
  kind: "before-close";
  closeId: string;
}

/** App acknowledgement that it has finished flushing and is ready to be torn down. */
export interface MindooDBAppBridgeBeforeCloseAck {
  protocol: "mindoodb-app-bridge";
  kind: "before-close-ack";
  closeId: string;
}

/**
 * A Haven-owned keyboard chord the iframe should recognise.
 *
 * A newer Haven may push actions this list does not name yet; the SDK
 * forwards them unchanged, so a new chord works without an SDK release.
 */
export type MindooDBAppHostShortcutAction =
  | "open-workspace"
  | "toggle-app-drawer"
  | "toggle-workspace-maximize"
  | "quit-app";

/** One host shortcut, matched against {@link KeyboardEvent.code} plus modifiers. */
export interface MindooDBAppHostShortcutBinding {
  action: MindooDBAppHostShortcutAction;
  /** Physical key, e.g. `"Space"` or `"Enter"`. */
  code: string;
  shiftKey: boolean;
  /** Meta (macOS) or Control (Windows/Linux); Alt is never part of the chord. */
  metaOrCtrl: boolean;
}

/** Host-pushed table of chords. The iframe replaces its local copy. */
export interface MindooDBAppBridgeShortcutsChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "shortcuts-changed";
  shortcuts: MindooDBAppHostShortcutBinding[];
}

/** App → host: a host shortcut was pressed inside the iframe. */
export interface MindooDBAppBridgeShortcutInvokedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "shortcut-invoked";
  action: MindooDBAppHostShortcutAction;
}

/** App → host: the user pressed inside this app, so Haven should focus its tile. */
export interface MindooDBAppBridgeWorkspaceFocusRequestedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "workspace-focus-requested";
}

/** Host → app: whether this launch is the surface the user is looking at. */
export interface MindooDBAppBridgeHostFocusChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "host-focus-changed";
  focused: boolean;
}

/**
 * Host → app: whether Haven now shows this launch in its small floating window
 * (see {@link MindooDBAppSession.setFloating}).
 */
/** Haven tells the shelf app that the shelf changed ({@link MindooDBAppShelfManageApi.onChange}). */
export interface MindooDBAppBridgeShelfChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "shelf-changed";
}

/**
 * Haven tells the shelf app that a file on the shelf arrived on this device, is
 * downloading or was freed ({@link MindooDBAppShelfManageApi.onAvailabilityChange}).
 */
export interface MindooDBAppBridgeShelfAvailabilityMessage {
  protocol: "mindoodb-app-bridge";
  kind: "shelf-availability";
  /** The entry id ({@link MindooDBAppShelfEntry.id}). */
  id: string;
  availability: MindooDBAppShelfFileAvailability;
}

export interface MindooDBAppBridgeFloatingChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "floating-changed";
  floating: boolean;
}

/** What became of a document whose changes the user took back. */
export interface MindooDBAppRevertedDocument {
  docId: string;
  /**
   * `removed`: the document was new and does not exist any more.
   * `restored`: it is as it was before the changes (also when it had been
   * deleted: it is back).
   */
  outcome: "removed" | "restored";
}

/** Documents of one database the user took changes back from ({@link MindooDBAppSession.onDocumentsReverted}). */
export interface MindooDBAppDocumentsRevertedEvent {
  /** The app's logical id of the database. */
  databaseId: string;
  documents: MindooDBAppRevertedDocument[];
}

/** Host → app: see {@link MindooDBAppSession.onDocumentsReverted}. */
export interface MindooDBAppBridgeDocumentsRevertedMessage extends MindooDBAppDocumentsRevertedEvent {
  protocol: "mindoodb-app-bridge";
  kind: "documents-reverted";
}

/** What {@link MindooDBAppSession.setFloating} asks for. */
export interface MindooDBAppFloatingInput {
  /** Keep this app visible in a floating window while the user is elsewhere in Haven. */
  enabled: boolean;
  /** Width divided by height of the content the app wants to show there (default 4:3). */
  aspectRatio?: number;
}

/** Severity of a notice Haven shows for an app. */
export type MindooDBAppNotificationSeverity = "info" | "warning" | "error";

/** One notice the app asks Haven to show. The headline is the app's registration label. */
export interface MindooDBAppNotifyInput {
  /** When set, Haven updates that notice instead of adding another row. */
  id?: string;
  severity: MindooDBAppNotificationSeverity;
  text: string;
  /**
   * How long the notice stays up, in milliseconds. Omit it and the notice stays
   * until the user dismisses it or clicks it. Haven clamps a provided value to
   * a short range so a progress step cannot pin itself on screen.
   */
  durationMs?: number;
}

/** The id Haven stored for this notice. Pass it again to update the same row. */
export interface MindooDBAppNotifyResult {
  id: string;
}

/**
 * Why an agent tool call failed, in terms an AI agent can act on. Haven passes
 * the code through to the agent unchanged.
 *
 * - `NOT_FOUND`: an id the agent passed does not exist (any more).
 * - `INVALID_INPUT`: the input does not match the schema or allowed values.
 * - `INVALID_STATE`: the call is valid but cannot run in the app's current state.
 * - `STATE_CHANGED`: what the agent planned on changed in between.
 * - `NOT_ALLOWED`: the user or a policy does not permit it.
 * - `FAILED`: anything else.
 *
 * `LOCKED` is Haven's own and never comes from an app.
 */
export type MindooDBAppAgentToolErrorCode =
  | "NOT_FOUND"
  | "INVALID_INPUT"
  | "INVALID_STATE"
  | "STATE_CHANGED"
  | "NOT_ALLOWED"
  | "FAILED";

/** Hints an agent uses to decide how carefully to treat a tool (WebMCP `ToolAnnotations`). */
export interface MindooDBAppAgentToolAnnotations {
  /** The tool only reads. */
  readOnlyHint?: boolean;
  /** The tool changes something the user would want to confirm; Haven asks first. */
  consequentialHint?: boolean;
  /** The result carries text other people wrote (names, notes, document content). */
  untrustedContentHint?: boolean;
}

/**
 * Where a tool makes sense. `app` (the default): the app's own operations, such as
 * "list documents" or "create a map". `document`: operations on the document the
 * app shows, such as "write this paragraph". Embedded as a component in another
 * app, an app only offers its `document` tools: it sees just that one document,
 * and the host app has its own tools for everything else.
 */
export type MindooDBAppAgentToolScope = "app" | "document";

/** What an app tells Haven about one agent tool; everything but the implementation. */
export interface MindooDBAppAgentToolDescriptor {
  /**
   * Name within the app: lower case, digits, underscore, starting with a letter.
   * Haven exposes it to agents prefixed with the app's key (`vega_maps_list`).
   */
  name: string;
  /** Written for an AI agent: what the tool does, when to use it, where ids come from. */
  description: string;
  /** JSON Schema of the input object. */
  inputSchema: Record<string, unknown>;
  annotations?: MindooDBAppAgentToolAnnotations;
  /** Default `app`; see {@link MindooDBAppAgentToolScope}. */
  scope?: MindooDBAppAgentToolScope;
}

/** What {@link MindooDBAppAgentTool.execute} learns about the call besides its input. */
export interface MindooDBAppAgentCallContext {
  /**
   * Haven's id for this call. Pass it to {@link MindooDBAppAgentApi.withCall}
   * when the tool's edit is saved after `execute` returned (debounced autosave).
   */
  callId: string;
  /**
   * The Automerge change message that marks a change as this agent call's,
   * prepared by Haven. Only for apps that write raw Automerge changes
   * (`documents.automerge.applyChanges`): make the agent's edit in changes of
   * its own with `Automerge.change(doc, { message: changeMessage }, …)`, never
   * together with the user's edits, and send them while the call runs (or
   * inside {@link MindooDBAppAgentApi.withCall}). Haven refuses changes that
   * carry a message it did not hand out for this app's running call. Haven
   * cannot mark raw changes itself: the message is part of the change hash.
   * Absent on hosts without change attribution.
   */
  changeMessage?: string;
}

/**
 * One agent tool an app offers. `execute` runs inside the app; its result must be JSON.
 *
 * Document writes the app sends through the bridge while `execute` runs are
 * marked as made by an AI agent in the document history. Writes that happen
 * later need {@link MindooDBAppAgentApi.withCall}.
 */
export interface MindooDBAppAgentTool extends MindooDBAppAgentToolDescriptor {
  /** `context` is always set when Haven calls the tool; optional for direct calls in tests. */
  execute(input: Record<string, unknown>, context?: MindooDBAppAgentCallContext): Promise<unknown>;
  /**
   * Pass blank strings, empty arrays and empty objects in optional fields through
   * to `execute`. By default the SDK drops them, because some agents send them for
   * every optional field they do not mean to set. Set it when such a value is a
   * real choice for this tool (say, `""` to clear a field).
   */
  keepEmptyInput?: boolean;
}

/** Haven's answer to {@link MindooDBAppAgentApi.registerTools}. */
export interface MindooDBAppAgentRegistration {
  /**
   * Whether agents can call the tools right now. `false` while the user has agent
   * access off, globally or for this app; Haven keeps the tools and offers them
   * as soon as access is switched on.
   */
  enabled: boolean;
  /** The names agents see, prefix included. */
  exposedNames: string[];
}

/**
 * Lets an app offer operations to AI agents through Haven.
 *
 * The app declares tools; Haven registers them with the browser's agent
 * interface (WebMCP) under the app's namespace, checks the user's permission,
 * asks for confirmation where a tool is consequential, and calls `execute`
 * through the bridge. The tools disappear when the app closes.
 */
export interface MindooDBAppAgentApi {
  /** Replaces the app's whole tool set. Pass `[]` to withdraw all tools. */
  registerTools(tools: MindooDBAppAgentTool[]): Promise<MindooDBAppAgentRegistration>;
  /**
   * Runs `fn` with its bridge writes attributed to the agent call `callId`
   * (from the `context` of {@link MindooDBAppAgentTool.execute}). For apps that
   * persist a tool's edit after the tool returned, e.g. by debounced autosave.
   * Haven accepts a call for a short while after it finished (two minutes);
   * later or unknown ids leave the writes unmarked.
   *
   * The SDK cannot tell which async work belongs to which call: user edits
   * saved while a tool runs (or inside `fn`) are marked too, and with several
   * tools running at once their writes carry the most recently started call.
   */
  withCall<T>(callId: string, fn: () => Promise<T> | T): Promise<T>;
  /**
   * The app's state as an agent should see it (open document, view, selection).
   * Shown to agents in `haven_get_context` under the focused app. `null` clears it.
   * Keep it small and semantic; it is not a UI dump.
   */
  setContext(context: Record<string, unknown> | null): Promise<void>;
  /**
   * Hands Haven a file the app produced (an export, a rendering, an attachment)
   * and returns a short-lived `fileRef` (ten minutes). Return the ref from a
   * tool; the agent passes it to `haven_files_export` to get the file into the
   * user's exchange folder. Files never travel through the agent as bytes.
   */
  provideFile(
    data: Blob | ArrayBuffer | Uint8Array,
    options: { name: string; mimeType?: string },
  ): Promise<{ fileRef: string; size: number }>;
  /**
   * Takes a file Haven imported for this app (`haven_files_import` with the
   * app's key). Fails for refs that expired or were imported for another app.
   */
  takeFile(fileRef: string): Promise<File>;
  /**
   * Hands Haven an image for the agent to look at (a rendered slide, page or
   * chart) and returns a marker to put anywhere in a tool's result. Haven
   * delivers it the way each agent can use it: as an image to a model that
   * sees images, as a file in the user's exchange folder (with its absolute
   * path) to agents on the same computer, or as a short placeholder. Use it
   * instead of data URLs, which an agent only receives as cut-off text.
   */
  provideImage(
    data: Blob | ArrayBuffer | Uint8Array,
    options: MindooDBAppAgentImageOptions,
  ): Promise<MindooDBAppAgentImage>;
}

export interface MindooDBAppAgentImageOptions {
  /** File name, e.g. `slide-3.png`. */
  name: string;
  /** Defaults to the Blob's type, else `image/png`. */
  mimeType?: string;
  /** What the image shows, in a few words; agents that get no image read this. */
  alt?: string;
  width?: number;
  height?: number;
}

/**
 * An image in a tool result (see {@link MindooDBAppAgentApi.provideImage}).
 * The bytes stay in Haven under `fileRef`; Haven replaces the marker before
 * the agent sees the result.
 */
export interface MindooDBAppAgentImage {
  type: "image";
  fileRef: string;
  name: string;
  mimeType: string;
  size: number;
  alt?: string;
  width?: number;
  height?: number;
}

/** Host → app: an agent called one of the app's tools. */
export interface MindooDBAppBridgeAgentInvokeMessage {
  protocol: "mindoodb-app-bridge";
  kind: "agent-invoke";
  callId: string;
  /** The tool's name as the app registered it, without the prefix. */
  tool: string;
  input: Record<string, unknown>;
  /** See {@link MindooDBAppAgentCallContext.changeMessage}. */
  changeMessage?: string;
}

/** App → host: the outcome of an {@link MindooDBAppBridgeAgentInvokeMessage}. */
export interface MindooDBAppBridgeAgentResultMessage {
  protocol: "mindoodb-app-bridge";
  kind: "agent-result";
  callId: string;
  ok: boolean;
  result?: unknown;
  error?: { code: MindooDBAppAgentToolErrorCode; message: string; requiredAction?: string };
}

/** Any message that can travel across the dedicated bridge MessagePort. */
/**
 * Where content handed to an app came from. Native sources (share sheet,
 * "open with", the Files import folder, shortcuts) only exist in the Haven
 * iOS/Android app; `drop` and `picker` work everywhere.
 */
export type MindooDBAppIncomingSource =
  | "share-sheet"
  | "open-with"
  | "files-folder"
  | "shortcut"
  | "drop"
  | "picker"
  | "app";

/**
 * The app that sent the content (`source: "app"`, {@link MindooDBAppSendApi.send}).
 * Haven fills it in; the sender cannot choose it.
 */
export interface MindooDBAppIncomingSender {
  appId: string;
  /** The sending app's name, as the user knows it. */
  label: string;
  tenantId?: string;
  /** The document the content came from, when the sender named it. */
  databaseId?: string;
  docId?: string;
}

/**
 * One typed text representation of what is sent or dragged. Several offers of one
 * send are alternatives of the same thing (`text/markdown`, `text/plain`, a link):
 * the target picks the one it understands best. Same shape as {@link MindooDBAppDragOffer}.
 */
export interface MindooDBAppContentOffer {
  type: string;
  data: string;
}

/**
 * `application/x-mindoo-document`: a document of a Haven app, as JSON. Offer it in a
 * drag or a send next to `text/uri-list`, so targets can link or open the document.
 */
export interface MindooDBAppDocumentReference {
  /** Haven link that opens the document (`session.links.create`). */
  url: string;
  appId: string;
  databaseId: string;
  docId: string;
  title?: string;
  /** MIME type of the document as a file, e.g. `application/vnd.openxmlformats-officedocument.wordprocessingml.document`. */
  type?: string;
}

/** One file, text or link in a delivery, without its bytes. */
export interface MindooDBAppIncomingItemInfo {
  itemId: string;
  /**
   * POSIX path relative to what the user shared, e.g. `assets/logo.png` for a
   * folder, or just the file name. Never absolute, never contains `..`.
   */
  path: string;
  kind: "file" | "text" | "url";
  /** MIME type; `text/plain` for text, `text/uri-list` for links. */
  type: string;
  /** Size in bytes. */
  size: number;
  /** Inline value for `text` and `url` items. */
  text?: string;
}

/** Host → app: what Haven is about to hand over, without the bytes. */
export interface MindooDBAppIncomingContentInfo {
  deliveryId: string;
  /** The manifest `accepts` entry the user picked. */
  acceptId: string;
  source: MindooDBAppIncomingSource;
  items: MindooDBAppIncomingItemInfo[];
  /**
   * Content another app sent: all its text representations by type, as a drop
   * hands them over (`text/markdown`, `text/uri-list`, `application/x-mindoo-document`, …).
   * `items` holds one of them as a text or url item, the first the accepts entry takes.
   */
  offers?: Record<string, string>;
  /** The sending app (`source: "app"`). */
  from?: MindooDBAppIncomingSender;
  /** What the sending app says about the content (`source: "app"`). See {@link MindooDBAppSendHints}. */
  hints?: MindooDBAppSendHints;
}

/**
 * What the sending app knows about the content, for the target to suggest
 * where it goes: the people of a mail (the CRM files it with that contact),
 * its subject. Written by the sender, so a hint, never a fact: targets show
 * their suggestion and let the user decide.
 */
export interface MindooDBAppSendHints {
  /** At most 20. */
  people?: Array<{ email?: string; name?: string; role?: "from" | "to" | "cc" | "author" }>;
  /** At most 200 characters. */
  subject?: string;
  /** ISO time the content is from, e.g. when the mail arrived. */
  date?: string;
}

/** An item as the app's handler sees it. */
export interface MindooDBAppIncomingItem extends MindooDBAppIncomingItemInfo {
  /** Loads the content from Haven in chunks. */
  read(): Promise<Blob>;
  /** `read()` decoded as UTF-8; resolves immediately for `text` and `url` items. */
  readText(): Promise<string>;
}

/** What `session.onIncomingContent` handlers receive. */
export interface MindooDBAppIncomingContent {
  deliveryId: string;
  acceptId: string;
  source: MindooDBAppIncomingSource;
  items: MindooDBAppIncomingItem[];
  /** See {@link MindooDBAppIncomingContentInfo.offers}. */
  offers?: Record<string, string>;
  /** See {@link MindooDBAppIncomingContentInfo.from}. */
  from?: MindooDBAppIncomingSender;
  /** See {@link MindooDBAppIncomingContentInfo.hints}. */
  hints?: MindooDBAppSendHints;
}

/** The handler's answer; Haven shows it to the user and clears the queue. */
export interface MindooDBAppIncomingResult {
  status: "accepted" | "partial" | "rejected";
  /** Short text for the user, e.g. "3 attachments added". */
  message?: string;
  /**
   * An answer for the sending app (content an app sent): what became of it, e.g.
   * a link to the draft or message. At most {@link MINDOODB_APP_SEND_MAX_REPLY_OFFERS}
   * offers of {@link MINDOODB_APP_SEND_MAX_REPLY_BYTES} each. Ignored for other sources.
   */
  reply?: MindooDBAppContentOffer[];
}

/** Most reply offers Haven passes back to a sender. */
export const MINDOODB_APP_SEND_MAX_REPLY_OFFERS = 8;
/** Largest reply offer, in UTF-8 bytes. */
export const MINDOODB_APP_SEND_MAX_REPLY_BYTES = 64 * 1024;
/** Most offers one send carries. */
export const MINDOODB_APP_SEND_MAX_OFFERS = 16;
/** Largest offer of a send, in UTF-8 bytes. */
export const MINDOODB_APP_SEND_MAX_OFFER_BYTES = 1024 * 1024;
/** Most files one send carries. */
export const MINDOODB_APP_SEND_MAX_FILES = 20;
/** All files of one send together, in bytes. */
export const MINDOODB_APP_SEND_MAX_TOTAL_BYTES = 200 * 1024 * 1024;

/** What {@link MindooDBAppSendApi.targets} asks about. */
export interface MindooDBAppSendTargetQuery {
  /** Types of the offers (alternatives: an app that takes one of them qualifies). */
  types?: string[];
  /** The files, by type (and size, for `maxBytes`): an app must take every one. */
  files?: Array<{ type: string; name?: string; size?: number }>;
}

/** An app (one `accepts` entry of it) that can receive what is sent. */
export interface MindooDBAppSendTarget {
  /** Pass to {@link MindooDBAppSendApi.send} to send to this app directly. */
  targetId: string;
  appId: string;
  /** The app's name. */
  label: string;
  /** What the app does with it, in the user's language (the accepts entry's label). */
  action: string;
  acceptId: string;
  /** Tenant of this installation, and whether it is the sender's own. */
  tenantId?: string;
  tenantLabel?: string;
  sameTenant: boolean;
  /** The app runs already. */
  running: boolean;
  /** It is the sending app itself (another accepts entry of it). */
  self: boolean;
  /** Set when the app takes the types but not this content: too many items, too large, folders. */
  blocker?: "multiple" | "size" | "folders";
}

/**
 * The `targetId` of Haven's shelf ("Ablage") in {@link MindooDBAppSendApi.targets}:
 * it takes anything, for the user to take into another app later
 * ({@link MindooDBAppShelfApi.pick}).
 */
export const MINDOODB_APP_SHELF_TARGET_ID = "haven:shelf";

/** An item the user took from Haven's shelf for this app. */
export interface MindooDBAppShelfItem {
  name: string;
  type: string;
  kind: "file" | "text" | "url";
  /** The bytes; texts and links as UTF-8 text. */
  file: File;
  /** The app it was put on the shelf from. */
  from?: MindooDBAppIncomingSender;
}

/** Largest text snippet for the shelf: `text`, `html`, `markdown` and `offers` together, in UTF-8 bytes. */
export const MINDOODB_APP_SHELF_SNIPPET_MAX_BYTES = 1024 * 1024;

/**
 * A text snippet to put on the shelf: the selection in every format the app
 * has, so a target that understands formatting gets it ({@link MindooDBAppShelfApi.put}).
 */
export interface MindooDBAppShelfSnippetInput {
  /** Plain text; required, it is what every target can take. */
  text: string;
  /** The same as HTML (rich text editors). */
  html?: string;
  /** The same as Markdown. */
  markdown?: string;
  /** The same in the app's own formats (e.g. Vega's nodes), for apps that read them back. */
  offers?: MindooDBAppContentOffer[];
  /** A short label for the shelf; Haven takes the first line of `text` without one. */
  title?: string;
}

/** A text snippet the user took from the shelf ({@link MindooDBAppShelfApi.pickText}). */
export interface MindooDBAppShelfSnippet {
  title: string;
  text: string;
  html?: string;
  markdown?: string;
  /** The app formats it was put on the shelf with. */
  offers?: MindooDBAppContentOffer[];
  /** Kept by the user on purpose (text modules). */
  pinned: boolean;
  /** The app it was put on the shelf from. */
  from?: MindooDBAppIncomingSender;
}

/** The outcome of {@link MindooDBAppShelfApi.put}. */
export type MindooDBAppShelfPutResult =
  | { status: "accepted" }
  /** Too large, the shelf is full, or no identity is unlocked; `message` says which, in the user's language. */
  | { status: "rejected"; message?: string }
  /** This Haven has no shelf for snippets. */
  | { status: "unavailable" };

/**
 * Haven's shelf ("Ablage"): files, texts and links the user puts aside from any
 * app (Haven's picker, `session.apps.send` to {@link MINDOODB_APP_SHELF_TARGET_ID},
 * or a "Put on shelf" menu item calling {@link put}), kept encrypted and synced
 * to the user's devices. Items stay until the user removes them.
 * An app cannot list the shelf: it asks the user to pick, e.g. Mindoo Mail's
 * "Attach from shelf" or an editor's "Paste from shelf …".
 */
/** An item on the shelf as the shelf app sees it ({@link MindooDBAppShelfManageApi}). */
export interface MindooDBAppShelfEntry {
  /** Opaque id, unique across the tenants' shelves. */
  id: string;
  /** The tenant whose shelf holds the item; every tenant has a shelf of its own. */
  tenantId: string;
  /** That tenant's name as Haven shows it. */
  tenantLabel: string;
  /** File name, or a short label for a text or link. */
  name: string;
  /** MIME type; `text/plain` or `text/uri-list` for texts and links. */
  type: string;
  kind: "file" | "text" | "url";
  /** Bytes of a file, characters of a text. */
  size: number;
  /** Epoch milliseconds. Items stay until the user takes them off. */
  addedAt: number;
  /**
   * A file kept on this device by the shelf app ({@link MindooDBAppShelfManageApi.setPinned}),
   * so it opens without a connection. Always `false` for texts and links, which are
   * part of the document and always on the device.
   */
  pinned: boolean;
  /**
   * For files: where the tenant's shelf keeps attachment bytes, as the user set it
   * on the Sync page. Only `"onDemand"` leaves files on the server until they are
   * opened or pinned; offer pinning only then.
   */
  storage?: MindooDBAppAttachmentStorage;
  /** For files: whether the bytes are on this device. */
  availability?: MindooDBAppShelfFileAvailability;
  /** The start of a text or link, for a list. */
  preview?: string;
  /** Formats a text snippet has besides plain text. */
  formats?: Array<"html" | "markdown">;
  /** The app it was put on the shelf from. */
  from?: MindooDBAppIncomingSender;
  /**
   * The folders the item is in, as paths with a backslash between the levels
   * (`"Work\\Offers"`); an item can be in several. `[]` when it is in none,
   * absent on a Haven without folders.
   */
  folders?: string[];
  /** Epoch milliseconds; only on items in {@link MindooDBAppShelfState.trash}. */
  trashedAt?: number;
  /** When the trash gives the item up for good (epoch milliseconds). */
  expiresAt?: number;
}

/** A folder of the shelf ({@link MindooDBAppShelfState.folders}). */
export interface MindooDBAppShelfFolder {
  /** Every tenant's shelf has folders of its own. */
  tenantId: string;
  /** Levels separated by a backslash: `"Work\\Offers"`. Parents are listed too. */
  path: string;
}

/** What {@link MindooDBAppShelfManageApi.search} found. */
export interface MindooDBAppShelfSearchResult {
  /** Ids of the items that match, the best match first. Items in the trash are left out. */
  ids: string[];
  /**
   * False while Haven still reads the shelf for the search (or could not): then
   * only names and previews were searched for some items. Ask again a little later.
   */
  complete: boolean;
}

/** Whether a file on the shelf is on this device (see {@link MindooDBAppAttachmentAvailability}). */
export interface MindooDBAppShelfFileAvailability {
  state: MindooDBAppAttachmentAvailabilityState;
  /** Bytes already on the device (the whole size when `"local"`). */
  bytesLocal: number;
  /** Pinned by the shelf app or another app on this device. */
  pinned: boolean;
  /** Reason of the last failed download when `state` is `"error"`. */
  error?: string;
}

/** The shelf as a whole ({@link MindooDBAppShelfManageApi.state}). */
export interface MindooDBAppShelfState {
  /** Every tenant's items, newest first. */
  entries: MindooDBAppShelfEntry[];
  /** Tenants that have a shelf on this device, in Haven's order. */
  tenants: Array<{ tenantId: string; label: string }>;
  /** The tenant new items go to unless {@link MindooDBAppShelfManageApi.add} names one. */
  targetTenantId: string | null;
  /**
   * Per tenant: at most `maxItems` items and `maxBytes` bytes. Nothing leaves the
   * shelf by itself; when it is full, {@link MindooDBAppShelfManageApi.add} fails
   * with `shelf-full`. The trash counts too. `maxFileBytes` is the largest single
   * file, `trashDays` how long the trash keeps an item (both absent on older Havens).
   */
  limits: { maxItems: number; maxBytes: number; maxFileBytes?: number; trashDays?: number };
  /**
   * Every folder of every tenant, empty ones too, sorted by path. Absent on a
   * Haven without folders; the folder calls answer `method-not-found` there.
   */
  folders?: MindooDBAppShelfFolder[];
  /**
   * Items in the trash, last removed first. They are not in {@link entries}.
   * Absent on a Haven without a trash: there {@link MindooDBAppShelfManageApi.remove}
   * is the only way to take an item off.
   */
  trash?: MindooDBAppShelfEntry[];
}

/** Something the shelf app puts on the shelf ({@link MindooDBAppShelfManageApi.add}). */
export interface MindooDBAppShelfAddInput {
  kind: "file" | "text" | "url";
  /** File name; for a text or link a short label (Haven takes the first line without one). */
  name?: string;
  /** MIME type of a file; defaults to the file's own type. */
  type?: string;
  /** The bytes of a file. */
  file?: Blob;
  /** The text of a text or link. */
  text?: string;
  html?: string;
  markdown?: string;
  offers?: MindooDBAppContentOffer[];
  /** The app the item came from, e.g. the source of a drop. */
  from?: MindooDBAppIncomingSender;
  /** Folder paths to put it in; missing folders are created. Older Havens ignore them. */
  folders?: string[];
}

/** One item with its content ({@link MindooDBAppShelfManageApi.read}). */
export interface MindooDBAppShelfContent {
  entry: MindooDBAppShelfEntry;
  /** A file's bytes; texts and links as UTF-8 text too. */
  file: File;
  /** A text or link with every format it was put on the shelf with. */
  snippet?: MindooDBAppShelfSnippet;
}

/**
 * Managing the shelf: listing, reading and changing every item. Haven answers
 * these only for its own shelf app, the one it installs itself; any other app
 * gets the error `not-allowed` and keeps the user's gestures {@link MindooDBAppShelfApi.pick},
 * {@link MindooDBAppShelfApi.pickText} and {@link MindooDBAppShelfApi.put}.
 * A Haven without it answers `method-not-found`.
 */
export interface MindooDBAppShelfManageApi {
  state(): Promise<MindooDBAppShelfState>;
  /** `null` when the item is no longer on the shelf. */
  read(id: string): Promise<MindooDBAppShelfContent | null>;
  /**
   * Puts items on the shelf of `tenantId` (default: the target tenant). Fails with
   * `shelf-full` when they do not fit, with a message in the user's language.
   */
  add(inputs: MindooDBAppShelfAddInput[], options?: { tenantId?: string }): Promise<MindooDBAppShelfEntry[]>;
  /**
   * Takes items off for good, from the shelf or the trash: deleted and purged on
   * every device. Cannot be undone, so ask the user first; {@link trash} can.
   */
  remove(ids: string[]): Promise<void>;
  /**
   * Moves items to the trash. {@link restore} brings them back, folders included;
   * after `limits.trashDays` days Haven purges them.
   */
  trash(ids: string[]): Promise<void>;
  /** Takes items out of the trash again. */
  restore(ids: string[]): Promise<void>;
  /** Purges everything in the trash, of one tenant or of all. Ask the user first. */
  emptyTrash(options?: { tenantId?: string }): Promise<void>;
  /**
   * Puts items into folders and takes them out of others, leaving all their other
   * folders alone. Folders in `add` that do not exist yet are created in the
   * item's tenant. Moving is `{ add: [to], remove: [from] }`.
   */
  assignFolders(ids: string[], change: { add?: string[]; remove?: string[] }): Promise<void>;
  /** Creates a folder with its parents (default: in the target tenant). */
  createFolder(path: string, options?: { tenantId?: string }): Promise<void>;
  /**
   * Gives the last level of `path` a new name; items and subfolders come along.
   * Without `tenantId` in every tenant that has the folder. Fails with
   * `invalid-name` for an empty name or one with a backslash, and with
   * `folder-exists` when a folder of that name is already there.
   */
  renameFolder(path: string, name: string, options?: { tenantId?: string }): Promise<void>;
  /** Removes a folder and its subfolders. The items stay on the shelf. */
  removeFolder(path: string, options?: { tenantId?: string }): Promise<void>;
  /** Searches names, texts and the text of files (Office documents, PDF, plain text). */
  search(query: string): Promise<MindooDBAppShelfSearchResult>;
  /**
   * Whether files are on this device, by id. {@link state} leaves `availability`
   * out on a large shelf: ask here for the rows on screen.
   */
  availability(ids: string[]): Promise<Record<string, MindooDBAppShelfFileAvailability>>;
  /**
   * Keeps a file on this device (or lets it go again), like
   * {@link MindooDBAppAttachmentApi.pin}: matters when the entry's `storage` is
   * `"onDemand"`, where unpinned files stay on the server until opened. Resolves
   * at once; the download's progress comes through {@link onAvailabilityChange}.
   * Unpinning frees the local copy only when the server holds the whole file.
   * Fails with `unsupported` for texts and links.
   */
  setPinned(id: string, pinned: boolean): Promise<void>;
  /** Changes a text snippet's title, text and Markdown. */
  updateText(id: string, input: { title?: string; text: string; markdown?: string }): Promise<void>;
  /**
   * Renames an item: a file's name, or a text's or link's title. Haven trims the
   * name and refuses an empty one (`invalid-name`); it does not touch a file's
   * extension, so the app keeps it if it should stay. A Haven without it answers
   * `method-not-found`.
   */
  rename(id: string, name: string): Promise<void>;
  /** The tenant new items go to; Haven remembers it for the user. */
  setTargetTenant(tenantId: string): Promise<void>;
  /** Called when anything on the shelf changed: this app, another app, a sync. */
  onChange(listener: () => void): () => void;
  /** Called when a file's availability changes: queued, download progress, done, failed, freed. */
  onAvailabilityChange(listener: (id: string, availability: MindooDBAppShelfFileAvailability) => void): () => void;
}

export interface MindooDBAppShelfApi {
  /**
   * Shows Haven's shelf for the user to pick items for this app. `types` are MIME
   * patterns the app takes (others are shown but cannot be chosen); `multiple`
   * defaults to true. Resolves with the chosen items, `[]` when the user
   * cancelled or on Havens without a shelf.
   */
  pick(options?: { types?: string[]; multiple?: boolean }): Promise<MindooDBAppShelfItem[]>;
  /**
   * Puts a text snippet on the shelf, e.g. the selection from a "Put on shelf"
   * context menu item. Haven confirms it to the user.
   */
  put(snippet: MindooDBAppShelfSnippetInput): Promise<MindooDBAppShelfPutResult>;
  /**
   * Shows the shelf's text snippets for the user to pick ("Paste from shelf …").
   * Snippets stay on the shelf. `multiple` defaults to false. Resolves with the
   * chosen snippets, `[]` when the user cancelled or on Havens without snippets;
   * an app pastes `html` or `markdown` when it has them and takes formatting,
   * else `text`.
   */
  pickText(options?: { multiple?: boolean }): Promise<MindooDBAppShelfSnippet[]>;
  /** For Haven's own shelf app only; see {@link MindooDBAppShelfManageApi}. */
  manage: MindooDBAppShelfManageApi;
}

const SHELF_MENU_LABELS: Record<string, { put: string; paste: string }> = {
  en: { put: "Put on shelf", paste: "Paste from shelf…" },
  de: { put: "In die Ablage legen", paste: "Aus Ablage einfügen …" },
  es: { put: "Dejar en la bandeja", paste: "Pegar desde la bandeja…" },
  fr: { put: "Poser sur l’étagère", paste: "Coller depuis l’étagère…" },
  it: { put: "Metti sul ripiano", paste: "Incolla dal ripiano…" },
  nb: { put: "Legg på hyllen", paste: "Lim inn fra hyllen …" },
  nl: { put: "Op de plank leggen", paste: "Plakken van de plank…" },
  pl: { put: "Odłóż na półkę", paste: "Wklej z półki…" },
};

/**
 * The labels of the two shelf menu items in Haven's wording, so they read the
 * same in every app: `put` ("Put on shelf") and `paste` ("Paste from shelf…").
 * `locale` is Haven's locale (`launchContext.locale`); `no`/`nn` read as `nb`, English for others.
 */
export function mindooDBAppShelfMenuLabels(locale?: string | null): { put: string; paste: string } {
  const primary = String(locale ?? "en").toLowerCase().split(/[-_]/)[0] ?? "en";
  const language = primary === "no" || primary === "nn" ? "nb" : primary;
  return { ...(SHELF_MENU_LABELS[language] ?? SHELF_MENU_LABELS.en!) };
}

/** What to send, in the shape of a drag: text offers (alternatives) and files. */
export interface MindooDBAppSendInput {
  offers?: MindooDBAppContentOffer[];
  /** Read when the send starts; Haven keeps the bytes until the target took them. */
  files?: Array<{
    type: string;
    name: string;
    read: () => Blob | ArrayBuffer | Uint8Array | Promise<Blob | ArrayBuffer | Uint8Array>;
  }>;
  /**
   * A target from {@link MindooDBAppSendApi.targets}. Without it Haven shows its
   * "send to app" picker and the user chooses.
   */
  targetId?: string;
  /** The document the content comes from, passed on to the target as `from`. */
  source?: { databaseId: string; docId: string };
  /** What the sender knows about the content (people, subject), passed on as `hints`. */
  hints?: MindooDBAppSendHints;
  /**
   * With {@link targetId}: keep this app in front. A target that runs already
   * gets the content without being shown; one that has to start is shown while
   * it starts and the sender comes back once it took the content. For work the
   * target does on the sender's behalf, such as Mindoo Mail asking Mindoo Chat
   * for a meeting room. Older hosts show the target as usual.
   */
  background?: boolean;
}

/**
 * What became of a send. `cancelled`: the user closed the picker. `unavailable`:
 * the target could not be started or never got ready to receive.
 */
export interface MindooDBAppSendResult {
  status: "accepted" | "partial" | "rejected" | "cancelled" | "unavailable";
  /** The app that answered. */
  target?: { appId: string; label: string };
  /** The target's short text for the user. */
  message?: string;
  /** The target's answer (see {@link MindooDBAppIncomingResult.reply}). */
  reply?: MindooDBAppContentOffer[];
}

/**
 * Sending content to another app: "Send to Chat", "Attach to a CRM contact". The
 * same content as a drag (text offers and files), delivered through the target's
 * `session.onIncomingContent` with `source: "app"`, `offers` and `from`.
 *
 * Haven starts the target if it is not running and hands the content over only once
 * the target registered its handler (it is ready to receive).
 */
export interface MindooDBAppSendApi {
  /**
   * Apps whose `accepts` entries take this content, so the app can offer them
   * itself ("Send to Mindoo Chat"). Running apps and the sender's tenant come first.
   */
  targets(query: MindooDBAppSendTargetQuery): Promise<MindooDBAppSendTarget[]>;
  /** Sends to `targetId`, or lets the user pick the app in Haven's picker. */
  send(input: MindooDBAppSendInput): Promise<MindooDBAppSendResult>;
  /**
   * Opens another app of the same tenant, e.g. Mindoo Booking's "Edit web design"
   * opening Mindoo CMS on the booking website. With `databaseId` (the other app's
   * logical database id) Haven hands that app the database, and `docId` when given,
   * through its `links.onOpened`.
   *
   * When the app is not installed for the tenant, Haven offers to install it, from
   * the App Store or (with `installUrl`) from the app's own address, and opens it
   * after the user confirmed. It never installs without asking.
   */
  open(input: MindooDBAppOpenAppInput): Promise<MindooDBAppOpenAppResult>;
}

/** What {@link MindooDBAppSendApi.open} opens. */
export interface MindooDBAppOpenAppInput {
  /** The app's `appId` from its `haven-app.json`, e.g. `mindoodb-app-cms`. */
  appId: string;
  /** A logical database id of that app; the app gets it in `links.onOpened`. */
  databaseId?: string;
  /** A document of that database, handed over with it. */
  docId?: string;
  /**
   * Where the app comes from when it is not installed: its origin (or its
   * `haven-app.json` URL). Haven reads the definition there itself and installs only
   * an app with this `appId`, after showing the user what it would get. An App Store
   * app with this address is installed from the store.
   */
  installUrl?: string;
}

/**
 * What became of {@link MindooDBAppSendApi.open}:
 * - `opened`: the installed app started or came to the front.
 * - `installed`: the user installed it just now, and it opened.
 * - `declined`: Haven asked to install it, and the user said no.
 * - `notInstalled`: not installed for the tenant, and Haven has nothing to install
 *   it from (no App Store entry, no `installUrl`), or the address holds another app.
 * - `noDatabase`: installed, but it does not map `databaseId` (Haven tells the user).
 * - `unavailable`: an older Haven, or no tenant to open it in; `message` says why.
 */
export interface MindooDBAppOpenAppResult {
  status: "opened" | "installed" | "declined" | "notInstalled" | "noDatabase" | "unavailable";
  message?: string;
}

export type MindooDBAppIncomingContentHandler = (
  content: MindooDBAppIncomingContent,
) => Promise<MindooDBAppIncomingResult> | MindooDBAppIncomingResult;

/** Host → app: hand over content the user chose this app for. */
export interface MindooDBAppBridgeIncomingContentMessage {
  protocol: "mindoodb-app-bridge";
  kind: "incoming-content";
  content: MindooDBAppIncomingContentInfo;
}

/**
 * A reminder an app asks Haven to show as a notification at `at` (native
 * app only). Haven decides: the user allows reminders per app once, sees
 * them in Haven's settings and can remove them there.
 */
export interface MindooDBAppReminderRequest {
  /** The app's own id for the reminder; scheduling the same id again replaces it. Max. 100 characters. */
  id: string;
  /** Short title, max. 120 characters. Shown with the app's name; lock screens hide it. */
  title: string;
  /** Optional detail, max. 300 characters. */
  body?: string;
  /** When to show it: epoch milliseconds or a Date, in the future, at most one year ahead. */
  at: number | Date;
  /**
   * Handed back in {@link MindooDBAppReminderOpened.target} when the user taps
   * the reminder, e.g. a document id. Max. 500 characters. Do not put secrets
   * here: Haven keeps it outside the encrypted databases.
   */
  target?: string;
}

/** A reminder as Haven holds it for this app. */
export interface MindooDBAppReminder {
  id: string;
  title: string;
  body?: string;
  /** Epoch milliseconds. */
  at: number;
  target?: string;
}

/**
 * What became of a request. `denied`: the user (or the system permission)
 * does not allow reminders for this app; `unsupported`: the host has no
 * notifications (browser, older app version); `invalid`: the request broke a
 * limit (`reason` says which).
 */
export type MindooDBAppReminderScheduleResult =
  | { status: "scheduled"; reminder: MindooDBAppReminder }
  | { status: "denied" | "unsupported" | "invalid"; reason?: string };

/** The user tapped one of this app's reminders, or one of its actions. */
export interface MindooDBAppReminderOpened {
  id: string;
  target?: string;
  /**
   * `"open"`: the notification itself was tapped (Haven started or focused the
   * app for it). `"done"`: the user pressed "Done" in the notification; the
   * app hears about it the next time it runs and should mark the item done
   * itself, Haven writes nothing on its behalf. ("In 1 hour" is handled by
   * Haven alone: the reminder simply comes back an hour later.)
   */
  action: "open" | "done";
}

export type MindooDBAppReminderOpenedHandler = (opened: MindooDBAppReminderOpened) => void | Promise<void>;

/** The user ran one of this app's `actions` (iOS Shortcuts, Siri, the Action Button). */
export interface MindooDBAppActionInvoked {
  /** The `actions` entry's `id`. */
  id: string;
  /** Text passed to an action that declares `text`, trimmed; absent when none was given. */
  text?: string;
  /**
   * Where it came from: `"shortcut"` for iOS Shortcuts, Siri and the Action
   * Button; `"link"` for a link the device handed to Haven (an action that
   * declares `links`, e.g. a mailto link, which is then the `text`).
   */
  source: "shortcut" | "link" | (string & {});
  /** When the user ran it (epoch milliseconds); Haven drops runs older than ten minutes. */
  invokedAt: number;
}

export type MindooDBAppActionInvokedHandler = (invoked: MindooDBAppActionInvoked) => void | Promise<void>;

/** `session.actions`: the quick actions the app declares in `actions`. */
export interface MindooDBAppActionsApi {
  /**
   * Called when the user runs one of this app's actions. Haven starts or
   * focuses the app and delivers once a handler is registered, so register
   * early; a run from before the app was ready is held until then. Returns an
   * unsubscribe function. Hosts without actions never call it.
   */
  onInvoked(handler: MindooDBAppActionInvokedHandler): () => void;
}


/** One run Haven asks for (see {@link MindooDBAppBackgroundTasksApi.onRun}). */
export interface MindooDBAppBackgroundTaskRun {
  /** Haven's id of this run. */
  runId: string;
  kind: MindooDBAppBackgroundTaskKind;
  /**
   * When Haven stops waiting (epoch milliseconds). In the native app's
   * background wake-up the system gives Haven only seconds: finish what you
   * can and resolve before this; work after it may be cut off.
   */
  deadline: number;
}

export type MindooDBAppBackgroundTaskHandler = (run: MindooDBAppBackgroundTaskRun) => void | Promise<void>;

/** `session.backgroundTasks`: the work the app declares in `backgroundTasks`. */
export interface MindooDBAppBackgroundTasksApi {
  /**
   * Called when Haven runs a background task of this kind. Haven starts the
   * app without a window for it (see {@link MindooDBAppLaunchContext.backgroundTask})
   * or asks the launch that is open anyway, and waits until a handler for the
   * kind is registered, so register once the app can do the work. The run ends
   * when the handler settles; a rejection is reported to Haven as a failed run.
   * Returns an unsubscribe function. Hosts without background tasks never call it.
   */
  onRun(kind: MindooDBAppBackgroundTaskKind, handler: MindooDBAppBackgroundTaskHandler): () => void;
}

/** What `session.foreignContent.show` puts on screen. */
export interface MindooDBAppForeignContentInput {
  /**
   * The element to show the content in. The SDK appends a frame with Haven's
   * viewer page that is as wide as the element and as high as the content
   * (see `onHeight`); give the element no fixed height.
   */
  container: HTMLElement;
  /**
   * The content's HTML (the body of an HTML mail). It runs no code in the viewer
   * whatever it contains, but clean it as you would for showing it yourself.
   */
  html: string;
  /** Load remote images (`https:`/`http:`). Default false: only `data:`/`blob:` images. */
  remoteImages?: boolean;
  /** Extra CSS for the content (plain text, no `@import` that could load anything). */
  css?: string;
  /** Accessible name of the frame, e.g. "Message body". */
  title?: string;
}

/** Content shown by Haven's viewer; see {@link MindooDBAppForeignContentApi.show}. */
export interface MindooDBAppForeignContentView {
  /** The frame in the container. */
  readonly frame: HTMLIFrameElement;
  /** Shows other content, or the same with remote images allowed now. */
  update(input: Partial<Pick<MindooDBAppForeignContentInput, "html" | "remoteImages" | "css">>): void;
  /** The content's height in CSS pixels, after each layout change (the frame already has it). */
  onHeight(listener: (height: number) => void): () => void;
  /**
   * A link in the content was clicked. Nothing opens by itself: the app decides
   * (e.g. ask when `text` names another address than `href`, then open it).
   */
  onLink(listener: (link: { href: string; text: string }) => void): () => void;
  /** After each render: how many remote images the content has (blocked unless `remoteImages`). */
  onRendered(listener: (info: { remoteImages: number }) => void): () => void;
  /** Removes the frame. */
  close(): void;
}

/**
 * `session.foreignContent`: content from outside (an HTML mail, a newsletter)
 * shown under Haven's policy instead of the app's. A hosted app may not load
 * images from the internet; Haven's viewer may, once the user allows it, and
 * the content still runs no code and reaches nothing of the app.
 */
export interface MindooDBAppForeignContentApi {
  /**
   * Shows `html` in `container`. Rejects with code `unsupported` on a Haven
   * that has no viewer yet: show the content yourself then.
   */
  show(input: MindooDBAppForeignContentInput): Promise<MindooDBAppForeignContentView>;
}

/** `session.reminders`: notifications at a time the app chooses (Haven's native app). */
export interface MindooDBAppRemindersApi {
  /**
   * Asks Haven to show a reminder. The first request of an app asks the user
   * whether the app may send reminders at all.
   */
  schedule(request: MindooDBAppReminderRequest): Promise<MindooDBAppReminderScheduleResult>;
  /** Removes a reminder of this app; unknown ids are ignored. */
  cancel(id: string): Promise<void>;
  /** This app's reminders that have not fired yet, earliest first. */
  list(): Promise<MindooDBAppReminder[]>;
  /**
   * Called when the user taps one of this app's reminders. Haven starts or
   * focuses the app and delivers taps once a handler is registered, also
   * those from before the app was running. Returns an unsubscribe function.
   */
  onOpened(handler: MindooDBAppReminderOpenedHandler): () => void;
}

/**
 * State of a handwriting recognition language on this device. `installed`:
 * ready, offline. `downloadable`: the engine can load its model (about 20 MB,
 * once, from the engine's vendor). `downloading`: loading right now.
 * `unavailable`: the engine has no model for this language.
 */
export type MindooDBAppInkLanguageState = "installed" | "downloadable" | "downloading" | "unavailable";

/** What `session.ink.capabilities()` reports. */
export interface MindooDBAppInkCapabilities {
  /** `native`: the device recognizes handwriting (Haven's native app); `none`: keep the ink, no recognition. */
  recognize: "native" | "none";
  /** Recognition engines, e.g. `["mlkit-digitalink"]`; empty with `none`. */
  engines: string[];
  /** State per BCP 47 language tag (`de-DE`), for the languages the app asked about or that are installed. */
  languages: Record<string, MindooDBAppInkLanguageState>;
}

/** Progress of a model download, pushed while `prepare` (or a `recognize` that started a download) runs. */
export interface MindooDBAppInkProgress {
  language: string;
  phase: "downloading" | "installed" | "failed";
  /**
   * 0..1 when the engine reports real progress. Absent: indeterminate (ML Kit
   * on Android reports no progress, only start and end).
   */
  fraction?: number;
  reason?: string;
}

export type MindooDBAppInkProgressHandler = (progress: MindooDBAppInkProgress) => void;

export interface MindooDBAppInkPrepareInput {
  /** BCP 47 tags, e.g. `["de-DE"]`. Default: the language Haven runs in. */
  languages?: string[];
  /** Called while models are downloaded. */
  onProgress?: MindooDBAppInkProgressHandler;
}

/** `ready`: every language is installed. `failed`: a download failed (see `languages` and `reason`). */
export interface MindooDBAppInkPrepareResult {
  status: "ready" | "unsupported" | "failed";
  languages: Record<string, MindooDBAppInkLanguageState>;
  reason?: string;
}

/** A sampled point of a stroke: CSS pixels of the writing area, `t` in ms (any origin, increasing), `pressure` 0..1. */
export interface MindooDBAppInkPoint {
  x: number;
  y: number;
  t?: number;
  pressure?: number;
}

export interface MindooDBAppInkRecognizeInput {
  /** One point list per stroke, in writing order. Points without `t` get synthetic times. */
  strokes: MindooDBAppInkPoint[][];
  /** Size of the writing area in CSS pixels; helps to tell upper from lower case and punctuation. */
  area?: { w: number; h: number };
  /** BCP 47 tag, e.g. `de-DE`. Default: the language Haven runs in. */
  language?: string;
  /** Text right before the ink (e.g. the field's existing text), at most the last 20 characters are used. */
  preContext?: string;
  /** What the ink should contain. Reserved for later filters; engines may ignore it. */
  hint?: "text" | "time" | "date" | "number";
  /** At most this many candidates (1–10, default 5). */
  maxCandidates?: number;
}

/** One reading of the ink. */
export interface MindooDBAppInkCandidate {
  text: string;
  /**
   * The engine's raw score when it reports one. For ML Kit lower means more
   * likely; candidates are already sorted best first, so most apps ignore it.
   */
  score?: number;
}

/**
 * `ok`: candidates, best first (may be empty when nothing readable was found).
 * `unsupported`: no recognition here (browser, desktop, older Haven): keep the ink.
 * `model-downloading`: the language model is being loaded; try again when
 * `prepare` resolves. `denied`: Haven does not allow it for this app.
 * `failed`: the engine failed (`reason`).
 */
export type MindooDBAppInkRecognizeResult =
  | { status: "ok"; engine: string; language: string; candidates: MindooDBAppInkCandidate[] }
  | { status: "unsupported" | "model-downloading" | "denied" | "failed"; language?: string; reason?: string };

/**
 * `session.ink`: handwriting recognition on the device (Haven's native app,
 * ML Kit Digital Ink on iOS and Android). The app draws and keeps the strokes
 * itself; Haven only turns strokes into text. Nothing leaves the device except
 * the one-time model download per language. Everywhere else every call
 * answers `unsupported` / `none`: apps must work without recognition.
 */
export interface MindooDBAppInkApi {
  capabilities(input?: { languages?: string[] }): Promise<MindooDBAppInkCapabilities>;
  /** Loads the models for these languages (optional: `recognize` starts a missing download itself). */
  prepare(input?: MindooDBAppInkPrepareInput): Promise<MindooDBAppInkPrepareResult>;
  recognize(input: MindooDBAppInkRecognizeInput): Promise<MindooDBAppInkRecognizeResult>;
  /** Every download progress Haven reports to this app. Returns an unsubscribe function. */
  onProgress(handler: MindooDBAppInkProgressHandler): () => void;
}

/**
 * State of `session.localFiles`. `available`: the app may read and write.
 * `not-allowed`: the user has not allowed files for this app (definition field
 * `allowFiles`, switch in "Configure application"). `locked`: Haven is locked;
 * the files are encrypted and readable again after unlocking. `unsupported`:
 * an older Haven, or a browser without storage for files (private browsing).
 */
export type MindooDBAppLocalFilesState = "available" | "not-allowed" | "locked" | "unsupported";

/**
 * Why a `session.localFiles` call failed; on the thrown error as `code`.
 * `not-found`: no such file. `no-space`: the device has too little room for
 * the size given to `create`. `invalid`: a bad name, size or range.
 * `closed`: the writer or reader was closed or aborted.
 */
export type MindooDBAppLocalFilesErrorCode = Exclude<MindooDBAppLocalFilesState, "available"> | "not-found" | "no-space" | "invalid" | "closed";

export interface MindooDBAppLocalFileInfo {
  /** Path inside the app's file area, e.g. `areas/karlsruhe.pmtiles`. */
  name: string;
  /** Bytes as the app wrote them (Haven's encryption overhead not included). */
  size: number;
  /** Epoch milliseconds of the last `close()`. */
  modifiedAt: number;
  /** Included in Haven's backup (see `allowFiles.backup`). */
  backup: boolean;
}

export interface MindooDBAppLocalFilesEstimate {
  /** Bytes all files of this app take on this device (in this tenant). */
  used: number;
  /** Bytes still free for files, or null when the device does not tell. */
  available: number | null;
}

export interface MindooDBAppLocalFileCreateOptions {
  /** Final size in bytes; Haven checks the room for it before the first write. */
  size: number;
  /**
   * Include this file in Haven's backup. Only honoured when the definition
   * says `allowFiles: { backup: "perFile" }`; `backup: true` there includes
   * every file anyway.
   */
  backup?: boolean;
}

/**
 * A file being written. Pieces may arrive in any order and at any offset
 * inside `size`; the file becomes visible under its name on `close()`, until
 * then a file of the same name keeps its old content.
 */
export interface MindooDBAppLocalFileWriter {
  readonly name: string;
  readonly size: number;
  /** Writes `data` at byte offset `at`. Wait for it before sending much more (back pressure). */
  write(data: ArrayBuffer | ArrayBufferView, at: number): Promise<void>;
  /** Finishes the file; bytes never written read as zeros. */
  close(): Promise<MindooDBAppLocalFileInfo>;
  /** Drops the unfinished file; an older file of the same name stays. */
  abort(): Promise<void>;
}

/** A file opened for reading byte ranges. */
export interface MindooDBAppLocalFileReader {
  readonly name: string;
  readonly size: number;
  /** `length` bytes from `offset` (fewer at the end of the file). */
  read(offset: number, length: number): Promise<Uint8Array>;
  /** Several ranges in one round trip, results in the same order. */
  readMany(ranges: ReadonlyArray<readonly [offset: number, length: number]>): Promise<Uint8Array[]>;
  /** Releases the file in Haven; reads afterwards fail with `closed`. */
  close(): Promise<void>;
}

/**
 * `session.localFiles`: large files on this device, kept by Haven for this app
 * — offline map areas, media caches, models. Haven stores them encrypted
 * (readable only while unlocked), separately per user, tenant and app, and in
 * its own storage, which is larger than an app frame's (on iOS about 10 GB
 * instead of 1 GB). Files stay when the app is removed, so a reinstall finds
 * them; the user deletes them in Haven's storage settings.
 *
 * Needs the definition field `allowFiles` and the user's consent; check
 * `state()` and fall back to the app's own storage when it is not `available`.
 * Names are paths of `[A-Za-z0-9._-]` segments separated by `/`.
 */
export interface MindooDBAppLocalFilesApi {
  state(): Promise<MindooDBAppLocalFilesState>;
  estimate(): Promise<MindooDBAppLocalFilesEstimate>;
  create(name: string, options: MindooDBAppLocalFileCreateOptions): Promise<MindooDBAppLocalFileWriter>;
  open(name: string): Promise<MindooDBAppLocalFileReader>;
  /** The file's info, or null when there is none. */
  stat(name: string): Promise<MindooDBAppLocalFileInfo | null>;
  /** Files whose names start with `prefix` (all without), sorted by name. */
  list(prefix?: string): Promise<MindooDBAppLocalFileInfo[]>;
  /** Deletes the file; unknown names are ignored. */
  remove(name: string): Promise<void>;
}

/** Push message: the user ran one of this app's actions. */
export interface MindooDBAppBridgeActionInvokedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "action-invoked";
  action: MindooDBAppActionInvoked;
}

/** Push message: Haven asks the app to run a background task. */
export interface MindooDBAppBridgeBackgroundTaskRunMessage {
  protocol: "mindoodb-app-bridge";
  kind: "background-task-run";
  run: MindooDBAppBackgroundTaskRun;
}

/** Push message: progress of a handwriting model download. */
export interface MindooDBAppBridgeInkProgressMessage {
  protocol: "mindoodb-app-bridge";
  kind: "ink-progress";
  progress: MindooDBAppInkProgress;
}

/** Push message: a reminder of this app was tapped. */
export interface MindooDBAppBridgeReminderOpenedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "reminder-opened";
  reminder: MindooDBAppReminderOpened;
}


/** One database of a family, see {@link MindooDBAppDatabaseFamiliesApi}. */
export interface MindooDBAppFamilyDatabase {
  /** The family's logical id from `haven-app.json`. */
  family: string;
  /** The app's id for this member (what replaces `${id}`). */
  memberId: string;
  /** The binding id for `openDatabase()` and every other database call: `<family>:<memberId>`. */
  databaseId: string;
  /**
   * The person subscribed to this member: it is synced and kept on all their devices.
   * `false` for a member that exists on this device but was left.
   */
  subscribed: boolean;
}

/** What `families.onChange` receives: the current members of one family. */
export interface MindooDBAppFamilyChange {
  family: string;
  databases: MindooDBAppFamilyDatabase[];
}

/** Options for {@link MindooDBAppDatabaseFamiliesApi.unsubscribe}. */
export interface MindooDBAppFamilyUnsubscribeOptions {
  /** Also delete the local copy on this device. Default `false`: it stops syncing but stays readable. */
  removeLocalCopy?: boolean;
}

/**
 * `session.families`: databases the app creates and opens at runtime, one per chat
 * room, project or class, all from one pattern in `haven-app.json`:
 *
 * ```json
 * { "logicalDatabaseId": "rooms", "databaseId": "mchat_${id}", "family": true, "permissions": ["write"] }
 * ```
 *
 * The user grants the family once at install. Which members live on a device is the
 * person's **subscription list**: Haven keeps it sealed in the tenant's
 * `userdirectory`, so joining a room on the phone brings it to the desktop as well,
 * and syncs exactly the subscribed members. Whether the person may read a member at
 * all is still decided by the tenant's server and keys.
 */
export interface MindooDBAppDatabaseFamiliesApi {
  /** The members of a family the person is subscribed to (and those still on this device). */
  list(family: string): Promise<MindooDBAppFamilyDatabase[]>;
  /**
   * Open a member, creating it locally when it does not exist yet, and subscribe to it.
   * Same handle as `session.openDatabase("<family>:<memberId>")` afterwards.
   */
  open(family: string, memberId: string): Promise<MindooDBAppDatabase>;
  /** Subscribe without opening, e.g. after an invitation: syncs the member on every device. */
  subscribe(family: string, memberId: string): Promise<MindooDBAppFamilyDatabase>;
  /** Leave a member: stop syncing it on every device of the person. */
  unsubscribe(family: string, memberId: string, options?: MindooDBAppFamilyUnsubscribeOptions): Promise<void>;
  /** Members changed (subscribed on another device, left, …). Returns an unsubscribe function. */
  onChange(handler: (change: MindooDBAppFamilyChange) => void): () => void;
}

/** Host → app: the members of a database family changed. */
export interface MindooDBAppBridgeFamiliesChangedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "families-changed";
  change: MindooDBAppFamilyChange;
}

/** Host → app: the user opened a link to a document of this app. */
export interface MindooDBAppBridgeLinkOpenedMessage {
  protocol: "mindoodb-app-bridge";
  kind: "link-opened";
  link: MindooDBAppLinkOpened;
}

export interface MindooDBAppBridgeLiveMessageMessage {
  protocol: "mindoodb-app-bridge";
  kind: "live-message";
  channelId: string;
  message: MindooDBAppLiveMessage;
}

/** Host → app: a message on a live sub-channel ({@link MindooDBAppLiveApi.openChannel}). */
export interface MindooDBAppBridgeLiveSubMessageMessage {
  protocol: "mindoodb-app-bridge";
  kind: "live-sub-message";
  channelId: string;
  message: MindooDBAppLiveSubMessageWire;
}

/** {@link MindooDBAppLiveSubMessage} on the bridge: the payload as base64. */
export type MindooDBAppLiveSubMessageWire = Omit<MindooDBAppLiveSubMessage, "payload"> & { payload: string };

export interface MindooDBAppBridgeLiveStateMessage {
  protocol: "mindoodb-app-bridge";
  kind: "live-state";
  channelId: string;
  state: MindooDBAppLiveState;
}

/** Host → app: progress of a direct transfer; `file` once a received file is complete. */
export interface MindooDBAppBridgeTransferProgressMessage {
  protocol: "mindoodb-app-bridge";
  kind: "transfer-progress";
  progress: MindooDBAppTransferProgress;
  file?: File;
}

/** What a link points at: a document of this app, and optionally a place in it. */
export interface MindooDBAppLinkInput {
  /** The app's logical database id (as in haven-app.json), e.g. `invoices`. */
  databaseId: string;
  docId: string;
  /**
   * A place in the document, in the app's own words (`line=l_4`, `slide=3`).
   * Max. 500 characters. It travels after `#`, so servers never log it; do not
   * put secrets or contents here.
   */
  target?: string;
  /** Link text for the Markdown form, e.g. "Invoice RE-2026-0012". Not part of the URL. */
  title?: string;
}

/** A shareable link: `https://haven.mindoodb.com/open/<tenant>/<app>/<database>/<doc>#<target>`. */
export interface MindooDBAppLink {
  url: string;
  /** `[title](url)`, or the URL alone without a title. */
  markdown: string;
}

/**
 * What became of {@link MindooDBAppLinksApi.copy}, with the link itself:
 * - `copied`: the link is on the clipboard and Haven told the user so.
 * - `shown`: the clipboard refused (WebKit without a gesture of Haven's own);
 *   Haven shows the link with a Copy button. Nothing more for the app to do.
 * - `copiedByApp`: an older Haven without `links.copy`; the SDK copied the link
 *   from the app's frame. The app should confirm it itself.
 * - `failed`: nothing could copy it; show `url` to the user.
 */
export interface MindooDBAppLinkCopyResult extends MindooDBAppLink {
  status: "copied" | "shown" | "copiedByApp" | "failed";
}

/** A link the user opened, as handed to {@link MindooDBAppLinksApi.onOpened}. */
export interface MindooDBAppLinkOpened {
  databaseId: string;
  docId: string;
  target?: string;
}

export type MindooDBAppLinkOpenedHandler = (opened: MindooDBAppLinkOpened) => void | Promise<void>;

/** The parts of a link to an app's document, as {@link MindooDBAppLinksApi.parse} reads them. */
export interface MindooDBAppLinkParts {
  tenantId: string;
  /** The app the link belongs to (`appId` from its haven-app.json), not necessarily this one. */
  appId: string;
  databaseId: string;
  docId: string;
  target?: string;
}

/**
 * What became of {@link MindooDBAppLinksApi.open}:
 * - `opened`: Haven started or focused the app and handed it the document.
 * - `noTenant` / `noApp` / `noDatabase`: Haven shows the user why it cannot open
 *   the link (not in that tenant, app not installed for it, database not mapped).
 * - `external`: this Haven cannot open links from apps; the link was opened in a
 *   new browser tab instead.
 * - `invalid`: not a link to an app's document; nothing happened.
 */
export interface MindooDBAppLinkOpenResult {
  status: "opened" | "noTenant" | "noApp" | "noDatabase" | "external" | "invalid";
}

/**
 * What became of {@link MindooDBAppLinksApi.openUrl}:
 * - `opened`: an app document link; Haven started or focused its app and handed
 *   it the document (as {@link MindooDBAppLinksApi.open}).
 * - `noTenant` / `noApp` / `noDatabase`: an app document link Haven cannot open;
 *   it shows the user why (as {@link MindooDBAppLinksApi.open}).
 * - `navigated`: a page of this Haven (its database browser, its settings, …);
 *   Haven went there itself instead of opening a second Haven in a new tab.
 * - `external`: a web, mail or phone link; it opened in a new browser tab or, in
 *   Haven's desktop and mobile apps, in the system's browser, mail or phone app.
 * - `shown`: the browser blocked the new tab; Haven shows the user the link with
 *   an Open button. Nothing more for the app to do.
 * - `failed`: an older Haven, and the browser blocked the new tab. Show the URL
 *   to the user.
 * - `invalid`: not an `http(s):`, `mailto:` or `tel:` URL; nothing happened.
 */
export interface MindooDBAppUrlOpenResult {
  status:
    | "opened"
    | "noTenant"
    | "noApp"
    | "noDatabase"
    | "navigated"
    | "external"
    | "shown"
    | "failed"
    | "invalid";
}

/**
 * `session.links`: links to this app's documents that anyone in the tenant can open.
 * The link names the tenant, the app, the database and the document, never their
 * contents. Haven opens it for the recipient through their own installation of the
 * app: it starts or focuses the app and hands the document to `onOpened`.
 */
export interface MindooDBAppLinksApi {
  /** A link to one of this app's documents. Fails for a database the app does not map. */
  create(input: MindooDBAppLinkInput): Promise<MindooDBAppLink>;
  /**
   * The "Copy link" command: makes the link like `create` and Haven puts it on
   * the clipboard, as plain text (the URL) and, with a `title`, as an HTML link
   * that mail and rich-text editors paste as the title. Haven confirms it to the
   * user in its own words, so the app needs neither clipboard permission nor
   * texts. Call it from a click or a key press.
   */
  copy(input: MindooDBAppLinkInput): Promise<MindooDBAppLinkCopyResult>;
  /**
   * Called when the user opens a link to this app. Links opened before the app
   * was running are held by Haven and delivered once a handler is registered.
   * Returns an unsubscribe function.
   */
  onOpened(handler: MindooDBAppLinkOpenedHandler): () => void;
  /**
   * The parts of a link to an app's document (this app's or another app's), or
   * `null` for any other URL. Use it to show such links in the app's content as
   * something to open rather than as a web address.
   */
  parse(url: string): MindooDBAppLinkParts | null;
  /**
   * Opens a link to an app's document in the running Haven: it starts or focuses
   * the app the link belongs to, in the link's tenant, and hands it the document.
   * Call it from a click; without this, a click on such a link leaves Haven for a
   * new browser tab. Works for links to other apps and to this app.
   */
  open(url: string): Promise<MindooDBAppLinkOpenResult>;
  /**
   * Opens any link the user clicked in the app's content: a web page, a mail or
   * phone link, a link to an app's document or to a page of Haven itself.
   * Haven decides where it goes: app document links open in their app, links
   * to this Haven's own pages open inside Haven, everything else in a new
   * browser tab (or the system's browser, mail or phone app in Haven's desktop
   * and mobile apps). Apps run in a sandboxed frame that may not open new tabs
   * by itself, so use this instead of `window.open` or `target="_blank"`.
   * Call it from a click.
   */
  openUrl(url: string): Promise<MindooDBAppUrlOpenResult>;
}

/** One message from a live channel, see {@link MindooDBAppLiveApi}. */
export interface MindooDBAppLiveMessage {
  /** Username of the sender, checked by Haven (signature and tenant directory), not taken from the message. */
  from: string;
  /** The app's own message kind, e.g. `typing`. */
  type: string;
  /** JSON data of the message; `null` when it has none. */
  data: unknown;
  /** The sender's clock when the message was sent (ms epoch). */
  sentAt: number;
}

/**
 * `connecting`: Haven is (re)connecting; nothing is delivered meanwhile.
 * `unavailable`: no live channel here (no server for this database, an older
 * server or Haven). The app works without it; `send` does nothing.
 */
export type MindooDBAppLiveState = "connecting" | "connected" | "unavailable";

export interface MindooDBAppLiveOpenOptions {
  /** Logical database id; the channel belongs to this database. Needs the `live` permission. */
  databaseId: string;
  /**
   * For documents of a private group ({@link MindooDBAppCreateDocumentInput.groupKeyDocId}):
   * the group document. The channel is then encrypted with the group's key, so
   * only its current members can read it. Without it the database's default key is used.
   */
  groupKeyDocId?: string;
}

export interface MindooDBAppLiveChannel {
  /**
   * Send a message to everyone who has this channel open right now. Not stored
   * and not retried: whoever is not connected never gets it. At most about
   * 8 KB of JSON; Haven and the server throttle floods.
   */
  send(type: string, data?: unknown): Promise<void>;
  /** Messages of the others (never the app's own). Returns an unsubscribe function. */
  onMessage(handler: (message: MindooDBAppLiveMessage) => void): () => void;
  /** Connection state; called with the current state right away. Returns an unsubscribe function. */
  onState(handler: (state: MindooDBAppLiveState) => void): () => void;
  readonly state: MindooDBAppLiveState;
  close(): Promise<void>;
}

/**
 * `session.live`: an ephemeral channel per database for what must not be stored,
 * such as "is typing", who is here, or a position on a map. Messages reach the
 * people who have the same database's channel open at that moment, through the
 * sync server, and are gone afterwards. Haven encrypts them with a key of the
 * database's readers (the server relays ciphertext) and signs them, so `from`
 * can be trusted.
 *
 * The database and its sync stay the source of truth: never put anything on the
 * channel that has to survive, and make the app work when the channel is
 * `unavailable`.
 */
export interface MindooDBAppLiveApi {
  open(options: MindooDBAppLiveOpenOptions): Promise<MindooDBAppLiveChannel>;
  /**
   * A sub-channel of the database's live channel that guests from outside the
   * tenant can use too (mindoodb docs/accesscontrol.md §6.15): `lobby`, where
   * guests with a call link knock, and `call:<id>` for one call with members
   * and admitted guests. Older hosts: rejects with `method-not-found`.
   *
   * Unlike {@link open} Haven does not encrypt: guests hold no key of the
   * database, so the app encrypts the payload itself with what both sides have
   * (a key sealed to the guest, the call's media key). Haven signs every
   * message with the member's device key and checks the sender of every
   * message it delivers (see {@link MindooDBAppLiveSubMessage.sender}).
   */
  openChannel(options: MindooDBAppLiveSubOpenOptions): Promise<MindooDBAppLiveSubChannel>;
}

export interface MindooDBAppLiveSubOpenOptions {
  /** Logical database id (the room). Needs the `live` permission. */
  databaseId: string;
  /** `lobby` or `call:<id>` (id: 1 to 64 of A-Z a-z 0-9 _ -). */
  channel: string;
}

/** Who sent a sub-channel message, as Haven checked it. */
export type MindooDBAppLiveSubSender =
  /** A member: the key is one the directory grants to this user. */
  | { kind: "member"; username: string }
  /** A guest knocking with a call link: the key is the one it asks to be admitted with. */
  | { kind: "knock"; ticketId: string }
  /** An admitted guest: the key is the one its admission names. */
  | { kind: "guest"; admissionId: string };

export interface MindooDBAppLiveSubMessage {
  sender: MindooDBAppLiveSubSender;
  /** The sender's signing key (SPKI PEM). */
  signingKey: string;
  /** The sender's stream: answer it alone with `send(payload, { to: stream })`. */
  stream?: string;
  payload: Uint8Array;
  /** Sent to this stream only. */
  addressed: boolean;
  /** The sender's clock (ms epoch); Haven drops messages older than a minute. */
  sentAt: number;
}

export interface MindooDBAppLiveSubChannel {
  readonly channel: string;
  /** This app's stream on the channel (others answer it with `to`). */
  readonly streamId: string | undefined;
  /** Send to everyone on the channel now, or only to one stream (`to`). At most 12 KB. */
  send(payload: Uint8Array, options?: { to?: string }): Promise<void>;
  onMessage(handler: (message: MindooDBAppLiveSubMessage) => void): () => void;
  onState(handler: (state: MindooDBAppLiveState) => void): () => void;
  readonly state: MindooDBAppLiveState;
  close(): Promise<void>;
}

/**
 * `session.guests`: people outside the tenant in a call (mindoodb
 * docs/accesscontrol.md §6.15). A call link lets a guest knock on the room's
 * lobby; a member admits the guest's own key; the guest then joins the call
 * with that key only. Haven writes the tickets and admissions into the tenant
 * directory and syncs them. Needs the `live` permission on the database.
 * Older hosts: rejects with `method-not-found`.
 */
export interface MindooDBAppGuestsApi {
  /** A link to knock on calls in `databaseId`. */
  createCallLink(input: MindooDBAppCallLinkInput): Promise<MindooDBAppCallLink>;
  /** Stop a link: nobody can knock with it any more (admitted guests stay until put out). */
  revokeCallLink(databaseId: string, ticketId: string): Promise<void>;
  /** Let a guest who knocked in: its own keys, from its knock. */
  admit(input: MindooDBAppGuestAdmitInput): Promise<{ admissionId: string; expiresAt: number }>;
  /**
   * Put an admitted guest out (any member who can read the database may). A
   * guest of the chat also stops being a reader of the group document (the key
   * rotates, so it cannot read what is written afterwards).
   */
  putOut(databaseId: string, admissionId: string): Promise<void>;
  /**
   * Move an admitted guest's end, e.g. renew a chat invitation (mindoodb
   * docs/accesscontrol.md §6.16). Capped to the admission's longest lifetime
   * from now (90 days for chat invitations); an end in the past ends it.
   * Returns the end that counts. Older hosts: rejects with `method-not-found`.
   */
  extend(databaseId: string, admissionId: string, expiresAt: number): Promise<{ expiresAt: number }>;
}

export interface MindooDBAppCallLinkInput {
  databaseId: string;
  /** Shown to the guest. */
  title: string;
  /** SPKI PEM (RSA-OAEP) the guest seals its knock to; the app keeps the private half for the room's members. */
  lobbyPublicKey: string;
  /** Default: in 24 hours. */
  expiresAt?: number;
  /** Not usable before (e.g. 15 minutes before a meeting). */
  validFrom?: number;
  /** Optional: a PIN the guest must type; give it to them another way. */
  pin?: string;
  /** The inviter's longest call (ms), shown to the guest. */
  maxCallMs?: number;
  /**
   * `"chat"`: invite one external person into the chat of `databaseId` for
   * weeks (mindoodb docs/accesscontrol.md §6.16). The link opens haven-ext's
   * chat page, `pin` is required, the default lifetime is 30 days, and the
   * tenant policy `guestChats` must allow it. Admit with `chat` access; renew
   * with {@link MindooDBAppGuestsApi.extend}.
   */
  purpose?: "chat";
}

export interface MindooDBAppCallLink {
  ticketId: string;
  /** The link for the guest (the secrets are after `#`). */
  url: string;
  expiresAt: number;
}

export interface MindooDBAppGuestAdmitInput {
  /** The room the guest knocked on. */
  databaseId: string;
  ticketId: string;
  /** The guest's signing key from its knock (SPKI PEM, Ed25519). */
  guestSigningKey: string;
  /** The guest's encryption key from its knock (SPKI PEM, RSA-OAEP). */
  guestEncryptionKey: string;
  /**
   * Let the guest into the room's chat too ("chat from admission", for a meeting):
   * the guest reads the documents under `readPrefixes` that the server receives
   * from now on, encrypted with the group document's key series (Haven adds the
   * guest's key as a reader of `groupDocId` without the earlier history), and
   * with `writePrefix` writes documents of its own whose ids start with
   * `<writePrefix><admissionId>_`. Show documents under that prefix as the
   * guest's; the id tells whose they are, not a field inside. Only for chats
   * made for a meeting, never for an existing team chat. Older hosts reject it.
   */
  chat?: MindooDBAppGuestChatAccess;
  /** Default: in 12 hours; at most 24 hours, with `chat` 31 days, from a chat invitation 90 days. */
  expiresAt?: number;
}

export interface MindooDBAppGuestChatAccess {
  /** The group document (created with `recipients`) whose key series encrypts the chat. */
  groupDocId: string;
  /** Id prefixes of the documents the guest reads (e.g. messages `m_` and guests' `mg_`). */
  readPrefixes: string[];
  /** The guest may write: its documents start with this prefix, then the admission id and `_`. It must start with one of `readPrefixes`. */
  writePrefix?: string;
  /** With `writePrefix`: attachments on its documents. */
  attachments?: boolean;
  /**
   * What the guest reads from (ms): default now. Earlier shares the chat's
   * history from then on (Haven gives the guest's key the group's earlier key
   * generations; the server serves nothing written before). For chat invitations.
   */
  readFrom?: number;
}

/**
 * What the receiver needs to fetch a file offered with
 * {@link MindooDBAppTransferApi.offer}. Plain JSON: the app sends it to the other
 * person itself, typically on an end-to-end encrypted live channel
 * ({@link MindooDBAppLiveApi}) of the conversation. It carries the transfer's
 * key, so it must only travel encrypted and only to the person it is for.
 */
export interface MindooDBAppTransferDescriptor {
  v: 1;
  transferId: string;
  name: string;
  /** MIME type; `application/octet-stream` when unknown. */
  type: string;
  /** Bytes. */
  size: number;
  /** Bytes per block on the wire (the last one is shorter). */
  blockSize: number;
  /** AES-256-GCM key of the blocks, base64. */
  key: string;
  /** Random nonce prefix of the blocks, base64 (4 bytes). */
  nonce: string;
  /** Iroh endpoint of the sending device. */
  endpointId: string;
  /** Tenant both people are members of. */
  tenantId: string;
}

/**
 * `waiting`: offered, nobody fetching (sender) or not started yet (receiver).
 * `connecting`: dialling the other device. `transferring`: bytes flowing.
 * `paused`: the connection dropped; Haven retries and continues where it stopped.
 * `done`, `failed`, `cancelled`: final.
 */
export type MindooDBAppTransferState =
  | "waiting"
  | "connecting"
  | "transferring"
  | "paused"
  | "done"
  | "failed"
  | "cancelled";

export interface MindooDBAppTransferProgress {
  transferId: string;
  state: MindooDBAppTransferState;
  /** Bytes sent (sender) or received and checked (receiver) so far. */
  bytes: number;
  total: number;
  /** Bytes per second over the last seconds, when known. */
  rate?: number;
  /** Why it failed, for `failed`. */
  error?: string;
}

export interface MindooDBAppTransferOfferInput {
  /** The file; it stays on this device and is read block by block while the other side fetches it. */
  file: Blob;
  /** File name; defaults to the `File`'s name. */
  name?: string;
  /** MIME type; defaults to the blob's type. */
  type?: string;
  /** Canonical username of the only person who may fetch it. */
  to: string;
}

/** A file this device offers. The offer ends with {@link cancel} or when the app closes. */
export interface MindooDBAppTransferOutgoing {
  readonly descriptor: MindooDBAppTransferDescriptor;
  /** Called with the current progress right away. Returns an unsubscribe function. */
  onProgress(handler: (progress: MindooDBAppTransferProgress) => void): () => void;
  cancel(): Promise<void>;
}

/** A file this device fetches. */
export interface MindooDBAppTransferIncoming {
  readonly transferId: string;
  /** Called with the current progress right away. Returns an unsubscribe function. */
  onProgress(handler: (progress: MindooDBAppTransferProgress) => void): () => void;
  /** The received file once complete and checked; rejects on failure or cancel. */
  readonly file: Promise<File>;
  cancel(): Promise<void>;
  /** Drop the received bytes from this device (call after saving the file). */
  discard(): Promise<void>;
}

/**
 * `session.transfer`: hand a file directly from one device to another person's
 * device, without storing it on the server or in any database. Both devices
 * must be online at the same time; the bytes travel over Iroh (or the local
 * network in Haven's mobile app), encrypted per block with a key that only the
 * descriptor carries. A dropped connection continues where it stopped.
 *
 * The app does the signalling: it sends {@link MindooDBAppTransferOutgoing.descriptor}
 * to the receiver (e.g. on the conversation's live channel), and the receiver
 * calls {@link receive} with it and the verified sender name (`from` of the
 * live message). Haven fetches only from a device of that person.
 */
export interface MindooDBAppTransferApi {
  /** False on hosts without direct transfers (no Iroh, older Haven). */
  available(): Promise<boolean>;
  offer(input: MindooDBAppTransferOfferInput): Promise<MindooDBAppTransferOutgoing>;
  receive(descriptor: MindooDBAppTransferDescriptor, options: { from: string }): Promise<MindooDBAppTransferIncoming>;
}

/**
 * Kind of a mail account the user connected in Haven. `jmap`: a JMAP server
 * (Fastmail, Stalwart, a MindooMail bridge). `microsoft`: Microsoft 365 or
 * Outlook.com through Microsoft Graph. `server`: a classic account on
 * standard protocols, today CalDAV and CardDAV (IMAP/SMTP to follow).
 * `domino`: HCL Domino through the Domino REST API (mail, calendar and
 * contacts of the mail file). Haven translates every kind to JMAP, so an app
 * speaks JMAP to all of them.
 */
export type MindooDBAppAccountKind = "jmap" | "microsoft" | "server" | "domino";

/** Part of an account an app can use. */
export type MindooDBAppAccountService = "mail" | "calendar" | "contacts";

/**
 * What an app may do with an account; the user grants these per app and
 * account. `mail.send` covers creating the message to send and the
 * submission, not editing or deleting other mail (`mail.write`).
 */
export type MindooDBAppAccountScope =
  | "mail.read"
  | "mail.write"
  | "mail.send"
  | "calendar.read"
  | "calendar.write"
  | "contacts.read"
  | "contacts.write";

export const MINDOODB_APP_ACCOUNT_SCOPES: readonly MindooDBAppAccountScope[] = [
  "mail.read",
  "mail.write",
  "mail.send",
  "calendar.read",
  "calendar.write",
  "contacts.read",
  "contacts.write",
];

/**
 * Who handles invitations for a calendar. `server`: the server (CalDAV with
 * auto-schedule, Exchange, JMAP with principals) sends invitations and
 * answers; the app answers by setting the own participant's
 * `participationStatus` (`participants/<own address>/participationStatus`)
 * and sends no iMIP mail. `client`: the app sends iMIP itself.
 */
export type MindooDBAppSchedulingMode = "server" | "client";

/**
 * How each part of an account is connected. Haven configures mail, calendar
 * and contacts of an account on their own, possibly over different
 * protocols. Absent sections are off.
 */
export interface MindooDBAppAccountSections {
  mail?: { protocol: "imap" | "jmap" | "graph" | "domino" };
  /**
   * `imip`: no server calendar; the app keeps the calendar itself (in its
   * own database) and handles invitations by mail. The account then has no
   * `calendar` service.
   */
  calendar?: { protocol: "imip" | "caldav" | "jmap" | "graph" | "domino"; scheduling: MindooDBAppSchedulingMode };
  contacts?: { protocol: "carddav" | "jmap" | "graph" | "domino" };
}

/** An account this app may use, as {@link MindooDBAppAccountsApi.list} returns it. */
export interface MindooDBAppAccountSummary {
  /** Opaque, stable id; pass it to the other `session.accounts` calls. */
  id: string;
  kind: MindooDBAppAccountKind;
  /** The user's name for the account, e.g. "Work". */
  label: string;
  /** The account's mail address, when Haven knows it. */
  address: string;
  /** What the user granted this app. */
  scopes: MindooDBAppAccountScope[];
  /** What the account offers on this device. */
  services: MindooDBAppAccountService[];
  /** How mail, calendar and contacts are connected; missing from older Haven versions. */
  sections?: MindooDBAppAccountSections;
}

/** Ask the user for access to one or more accounts. */
export interface MindooDBAppAccountRequestInput {
  /** What the app needs. The user sees the list and grants it as a whole. */
  scopes: MindooDBAppAccountScope[];
  /** Let the user pick several accounts. Default `false`. */
  multiple?: boolean;
  /** Offer only these kinds. Default: every kind. */
  kinds?: MindooDBAppAccountKind[];
  /** One sentence the dialog shows, e.g. "To sync your inbox". Max. 200 characters. */
  reason?: string;
  /**
   * Ask for this account again (an id from `accounts.list` or an earlier
   * grant), e.g. after the app lost access to it: the dialog offers only
   * this account. Haven versions without this hint show the usual list.
   */
  accountId?: string;
}

/**
 * Outcome of {@link MindooDBAppAccountsApi.request}. `declined`: the user
 * closed the dialog; `unsupported`: this Haven has no accounts.
 */
export type MindooDBAppAccountRequestResult =
  | { ok: true; accounts: MindooDBAppAccountSummary[] }
  | { ok: false; reason: "declined" | "unsupported" };

export type MindooDBAppJmapMethodCall = [string, Record<string, unknown>, string];
export type MindooDBAppJmapMethodResponse = [string, Record<string, unknown>, string];

/** A JMAP API request (RFC 8620 §3.3). */
export interface MindooDBAppJmapRequest {
  using: string[];
  methodCalls: MindooDBAppJmapMethodCall[];
}

/**
 * A JMAP API response. A method the app's grant does not cover comes back as
 * `["error", { type: "forbidden", ... }, id]`, like any other method error.
 */
export interface MindooDBAppJmapResponse {
  methodResponses: MindooDBAppJmapMethodResponse[];
  sessionState?: string;
}

/**
 * The JMAP session of an account (RFC 8620 §2), without URLs: requests go
 * through {@link MindooDBAppAccountsApi.jmap}, not over the network.
 */
export interface MindooDBAppJmapSession {
  username: string;
  capabilities: Record<string, unknown>;
  accounts: Record<string, { name: string; isPersonal?: boolean; accountCapabilities: Record<string, unknown> }>;
  primaryAccounts: Record<string, string>;
  state?: string;
}

export interface MindooDBAppAccountBlobUpload {
  /** File name for the attachment. */
  name: string;
  /** MIME type, e.g. `application/pdf`. */
  type: string;
  /** Max. 25 MB. */
  data: Uint8Array;
}

export interface MindooDBAppAccountBlobDownload {
  blobId: string;
  name?: string;
  type?: string;
}

/**
 * `session.accounts`: mail, calendar and contacts accounts the user connected
 * in Haven.
 *
 * Haven keeps the credentials and signs in to the provider; the app only ever
 * sees account ids and speaks JMAP. Each app gets only what the user granted it
 * for each account, enforced per JMAP method.
 */
export interface MindooDBAppAccountsApi {
  /** Accounts this app may use, with the scopes granted. Empty until the user grants one. */
  list(): Promise<MindooDBAppAccountSummary[]>;
  /**
   * Shows Haven's account dialog: the user picks accounts (or connects a new
   * one) and grants `scopes` to this app. It always asks, so an app can let
   * the user add a second account; use {@link list} at startup for the
   * accounts it already holds.
   */
  request(input: MindooDBAppAccountRequestInput): Promise<MindooDBAppAccountRequestResult>;
  /** Gives up this app's access to an account. Idempotent. */
  release(accountId: string): Promise<void>;
  /** The account's JMAP session: capabilities and account ids for method calls. */
  jmapSession(accountId: string): Promise<MindooDBAppJmapSession>;
  /** One JMAP API request against the account. */
  jmap(accountId: string, request: MindooDBAppJmapRequest): Promise<MindooDBAppJmapResponse>;
  /** Uploads an attachment for a message to send; reference `blobId` in `Email/set`. */
  uploadBlob(
    accountId: string,
    input: MindooDBAppAccountBlobUpload,
  ): Promise<{ blobId: string; type: string; size: number }>;
  /** Downloads an attachment by the `blobId` from `Email/get`. */
  downloadBlob(
    accountId: string,
    input: MindooDBAppAccountBlobDownload,
  ): Promise<{ name: string; type: string; data: Uint8Array }>;
}

/** Corner of the page for a visible signature stamp, as the viewer displays the page. */
export type MindooDBAppPdfSignaturePosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/**
 * Request to sign a PDF with an X.509 certificate the user picks in Haven.
 *
 * The app hands over finished PDF bytes; Haven asks the user for a PKCS#12
 * file (`.p12`/`.pfx`) and its password, shows who the certificate belongs to,
 * signs and returns the signed bytes. The certificate, password and private
 * key never reach the app, and Haven keeps none of them after the dialog.
 */
export interface MindooDBAppPdfSignInput {
  /** The complete PDF, e.g. the result of pdf-lib's `save()`. Max. 100 MB. */
  pdf: Uint8Array;
  /** Shown in the dialog so the user knows what they sign, e.g. `"Site survey.pdf"`. */
  fileName?: string;
  /** Stored in the signature (`/Reason`), e.g. "Approved". Max. 200 characters. */
  reason?: string;
  /** Stored in the signature (`/Location`). Max. 200 characters. */
  location?: string;
  /** Stored in the signature (`/ContactInfo`). Max. 200 characters. */
  contactInfo?: string;
  /**
   * Proposes a visible stamp (signer name, date, reason) on one page. The user
   * can turn it off. Omit or pass `false` for a signature that only appears in
   * the viewer's signature panel.
   */
  visibleSignature?:
    | false
    | {
        /** Zero-based. @defaultValue 0 */
        pageIndex?: number;
        /** @defaultValue "bottom-right" */
        position?: MindooDBAppPdfSignaturePosition;
      };
  /**
   * Proposes an RFC 3161 timestamp from a trusted authority (PAdES-B-T), so the
   * signing time is evidence rather than the device's clock. The user can turn
   * it off. @defaultValue true
   */
  timestamp?: boolean;
}

/** The certificate a PDF was signed with, for display. */
export interface MindooDBAppPdfSigner {
  commonName: string;
  /** Subject as `CN=…, O=…, C=…`. */
  subject: string;
  issuerCommonName: string;
  /** ISO 8601. */
  validFrom: string;
  validTo: string;
  /** Lower-case hex SHA-256 of the certificate. */
  fingerprintSha256: string;
  selfSigned: boolean;
}

/**
 * Outcome of {@link MindooDBAppPdfApi.sign}. Declining is an ordinary outcome:
 * `declined` when the user cancelled, `unsupported` when the host cannot sign
 * PDFs (older Haven), `invalid` when the request broke a limit or the bytes are
 * not a signable PDF (`message` says which).
 */
export type MindooDBAppPdfSignResult =
  | {
      ok: true;
      /** The original bytes followed by one signature revision (incremental update). */
      pdf: Uint8Array;
      signer: MindooDBAppPdfSigner;
      /** Time from the timestamp authority, epoch ms, when the user kept the timestamp. */
      timestampTime?: number;
      /** Client wall-clock at signing. Not evidence — the timestamp is. */
      signedAt: number;
    }
  | {
      ok: false;
      reason: "declined" | "unsupported" | "invalid";
      message?: string;
    };

/** `session.pdf`: PDF services that need the user, performed by Haven. */
export interface MindooDBAppPdfApi {
  /**
   * Sign a PDF with a certificate the user chooses (PAdES, recognised by Adobe
   * Acrobat and other readers). Opens a Haven dialog; resolves once the user
   * signed or cancelled.
   */
  sign(input: MindooDBAppPdfSignInput): Promise<MindooDBAppPdfSignResult>;
}

/** One file for {@link MindooDBAppFilesApi.share}: a `File`, or its name, type and bytes. */
export type MindooDBAppShareFile =
  | File
  | {
      /** File name the receiver sees, e.g. "Offer Miller Ltd.pdf". */
      name: string;
      /** MIME type; default from the Blob, else `application/octet-stream`. */
      type?: string;
      data: Uint8Array | Blob;
    };

/** Options of {@link MindooDBAppFilesApi.share}. */
export interface MindooDBAppFilesShareOptions {
  /** Shown above the files, e.g. "3 offers"; Haven words it when left out. */
  title?: string;
}

/**
 * Outcome of {@link MindooDBAppFilesApi.share}. `share`: the system share sheet took
 * the files (the user may still have closed it without picking a target where the
 * platform does not tell). `download`: there was no share sheet, so the files were
 * downloaded. `cancelled`: the user dismissed Haven's sheet or the system one.
 * `unsupported`: older Haven. `invalid`: no files, more than 50, or more than 200 MB
 * together (`message` says which).
 */
export type MindooDBAppFilesShareResult =
  | { ok: true; method: "share" | "download" }
  | { ok: false; reason: "cancelled" | "unsupported" | "invalid"; message?: string };

/** The PDF for {@link MindooDBAppFilesApi.print}: a `File`, or its name and bytes. */
export type MindooDBAppPrintFile =
  | File
  | {
      /** Shown as the job name in the print dialog, e.g. "Offer Miller Ltd.pdf". */
      name: string;
      data: Uint8Array | Blob;
    };

/**
 * Outcome of {@link MindooDBAppFilesApi.print}. `ok: true`: the system print dialog
 * took the PDF (the user may still cancel it; platforms do not always tell). `cancelled`:
 * the user closed the dialog, where the platform reports it. `unsupported`: this Haven
 * has no native printing (a browser, or an older Haven) — print in the app instead,
 * e.g. with `window.print()`. `invalid`: no PDF, not a PDF, or larger than 200 MB.
 */
export type MindooDBAppFilesPrintResult =
  | { ok: true }
  | { ok: false; reason: "cancelled" | "unsupported" | "invalid"; message?: string };

/** `session.files`: handing files to the user's other apps. */
export interface MindooDBAppFilesApi {
  /**
   * Hands `files` to the system share sheet together (mail, messages, AirDrop, Files
   * …). A share sheet only opens on a tap, so Haven first shows its own sheet ("3 files
   * ready · Share") and the user's tap opens the system one. Where there is none (a
   * desktop browser), Haven downloads the files. Resolves when the user shared,
   * downloaded or cancelled.
   */
  share(files: MindooDBAppShareFile[], options?: MindooDBAppFilesShareOptions): Promise<MindooDBAppFilesShareResult>;
  /**
   * Prints a PDF with the system print dialog of the device (macOS, iOS AirPrint,
   * Android printing), so the vector PDF reaches the printer. Web views of the
   * native Haven apps cannot run `window.print()`; this is the way to print there.
   * Answers `unsupported` where Haven has no native printing (browsers): print the
   * page yourself then.
   */
  print(file: MindooDBAppPrintFile): Promise<MindooDBAppFilesPrintResult>;
}

/** A component another app offers, as `session.components.list` returns it. */
export interface MindooDBAppComponentInfo {
  /** Opaque key for `session.embeds.open`. */
  key: string;
  appInstanceId: string;
  appId: string;
  /** Name of the app that provides the component, e.g. "TeamGrid". */
  appLabel: string;
  componentId: string;
  /**
   * `document` (also when missing, from older Havens): opened on a document of this
   * app's database. `app`: shows the providing app with its own data; open it
   * without `databaseId` and `docId`.
   */
  scope?: MindooDBAppComponentScope;
  /** Label in the user's language. */
  label: string;
  description?: string;
  /** Absolute icon URL, when the component declares one. */
  iconUrl?: string;
  intents: MindooDBAppComponentIntent[];
  /** Fields a root document for this component carries. */
  match: Record<string, MindooDBAppComponentFieldValue>;
  /** All fields of a new, empty root document: `create` plus `match`. */
  createFields: Record<string, unknown>;
  children?: MindooDBAppComponentChildren;
  /** As declared; hosts may treat a component without one as an `editor`. */
  category?: MindooDBAppComponentCategory;
  /** Contracts its root documents fulfil, e.g. `mindoo.contacts.person@1`. */
  provides?: MindooDBAppComponentContract[];
  /** Fields of its root documents that point at other root documents. */
  references?: MindooDBAppComponentReference[];
  /** What it can do beyond showing the document, e.g. `inspect:mindoo.inspect.document@1`, `validate`. */
  supports?: string[];
}

/** Filter for `session.components.list`. */
export interface MindooDBAppComponentQuery {
  intent?: MindooDBAppComponentIntent;
  /** Only components whose `match` fits these root document fields. */
  document?: Record<string, unknown>;
  /**
   * Only components that support all of these (`supports` in their haven-app.json):
   * `inspect` matches any `inspect:…` entry, `inspect:mindoo.inspect.document@1`
   * only that contract.
   */
  requires?: string[];
}

/** Rectangle in the host app's viewport, CSS pixels. */
export type MindooDBAppEmbedRect = MindooDBAppMenuRect;

/** Input of `session.embeds.open`. */
export interface MindooDBAppEmbedOpenInput {
  componentKey: string;
  /** Host database that holds the root document. Not for components with `scope: "app"`. */
  databaseId?: string;
  /** Root document; it must match the component's `match` fields. Not for `scope: "app"`. */
  docId?: string;
  /** Default `edit`. `view` gives the component read access only. */
  intent?: "edit" | "view";
  /**
   * The element to show the component in (recommended). The SDK puts a frame into
   * it that fills it (`position: absolute; inset: 0`, so give the element a
   * position), and the component then belongs to this app's page: it scrolls,
   * clips and stacks with it, and this app's menus and dialogs cover it as usual.
   * The frame holds a page of Haven's that loads the component, so this app never
   * reaches into the component or its connection.
   *
   * Havens that predate this lay the component over the element instead; the SDK
   * then keeps the rectangle in step with the element itself.
   */
  container?: HTMLElement;
  /**
   * Without `container`: where Haven lays the component over this app, in this
   * app's viewport. Keep it current with `setRect`.
   */
  rect?: MindooDBAppEmbedRect;
  /** Default true. */
  visible?: boolean;
  /**
   * Values the user can insert as fields, e.g. the linked contact's name and address
   * (components with `supports: ["variables"]`). Change them later with
   * `embed.setVariables`.
   */
  variables?: MindooDBAppEmbedVariable[];
  /**
   * Start the (new, empty) document as a copy of this one (components with
   * `supports: ["template"]`). The template must match the component, and this app
   * must be allowed to read its database. Haven hands it to the component to read;
   * nothing is written back to it.
   */
  template?: MindooDBAppEmbedTemplate;
}

/** One component a host app wants to show, for `session.embeds.requestAccess`. */
export interface MindooDBAppEmbedAccessComponent {
  componentKey: string;
  /**
   * Host databases it will show documents of. Default: every database of this app
   * that it may update (`edit`) or read (`view`).
   */
  databaseIds?: string[];
  /** Default `edit`. */
  intent?: "edit" | "view";
}

/** Input of `session.embeds.requestAccess`. */
export interface MindooDBAppEmbedAccessInput {
  components: MindooDBAppEmbedAccessComponent[];
}

/** A component in one host database. */
export interface MindooDBAppEmbedAccessPair {
  componentKey: string;
  databaseId: string;
}

/** What `session.embeds.requestAccess` settled on. */
export interface MindooDBAppEmbedAccessResult {
  /** Allowed, now or before: `embeds.open` shows these without asking. */
  granted: MindooDBAppEmbedAccessPair[];
  /**
   * Not allowed (the user unticked them or chose "Not now"): Haven asks again when
   * `embeds.open` shows one of them, and `requestAccess` does not ask for them again.
   */
  pending: MindooDBAppEmbedAccessPair[];
}

/** Why an embedded component went away. */
export type MindooDBAppEmbedCloseReason = "completed" | "cancelled" | "closed" | "error";

/** Delivered once when an embedded component closes. */
export interface MindooDBAppEmbedClosedEvent {
  embedId: string;
  reason: MindooDBAppEmbedCloseReason;
  /** What the component passed to `session.embedding.complete`, as plain JSON. */
  result?: unknown;
  message?: string;
}

/** A component shown inside this app. */
export interface MindooDBAppEmbed {
  readonly embedId: string;
  readonly componentKey: string;
  /** Empty for a component with `scope: "app"`. */
  readonly databaseId: string;
  /** Empty for a component with `scope: "app"`. */
  readonly docId: string;
  /**
   * Sends the component a message and resolves with its answer (plain JSON), e.g.
   * `{ type: "mindoo.mail.compose@1", data, files }` to a mail app's mailbox.
   * Rejects with `unsupported` when the component takes no messages, `timeout` after
   * `timeoutMs` (default 10 minutes), or the component's error.
   */
  request(message: MindooDBAppEmbedMessage, options?: { timeoutMs?: number }): Promise<unknown>;
  /**
   * Answers the component's messages (`session.embedding.request`), e.g. "file this
   * mail". Return plain JSON; throw to reject. One handler at a time; returns the
   * unregister function. Without one, the component's requests fail with `unsupported`.
   */
  onRequest(handler: (message: MindooDBAppEmbedMessage) => unknown): () => void;
  /**
   * `frame`: the component is a frame in `container` and stacks like any element
   * of this page. `overlay`: Haven lays it over this page, above everything in it,
   * so hide it (`setVisible(false)`) while a menu or dialog of this app would
   * overlap it.
   */
  readonly placement: "frame" | "overlay";
  /** The component's frame in `container` (`frame` placement), else null. */
  readonly frame: HTMLIFrameElement | null;
  /**
   * Move or resize; coordinates are in this app's viewport. Not needed with a
   * `container`, whose rectangle the SDK follows itself.
   */
  setRect(rect: MindooDBAppEmbedRect): Promise<void>;
  /**
   * Hide without closing, e.g. while a dialog of the host covers it, or (also with
   * `frame` placement) while it sits in a background tab: a hidden component gets
   * no drops of host-owned drags.
   */
  setVisible(visible: boolean): Promise<void>;
  /**
   * Whether the component has changes it has not saved yet, as it last reported
   * (`session.embedding.setDirty`). `undefined` until it reports anything: a
   * component that never does cannot tell, so close it without asking.
   */
  readonly dirty: boolean | undefined;
  /** Called whenever the component reports a different `dirty` state. */
  onDirtyChange(listener: (dirty: boolean) => void): () => void;
  /**
   * Asks the component to save its pending changes (`session.embedding.onSaveRequest`),
   * e.g. after the user chose "Save" when closing it. Resolves once it saved; rejects
   * with the component's error, or with `unsupported` when it does not save on request.
   */
  save(): Promise<void>;
  /**
   * Let the component save, then close it. Resolves with the closed event.
   * `discard: true` closes without giving the component that chance, after the user
   * chose not to keep its unsaved changes.
   */
  close(options?: { discard?: boolean }): Promise<MindooDBAppEmbedClosedEvent>;
  /** Called once when the component closes, whoever closed it. */
  onClosed(listener: (event: MindooDBAppEmbedClosedEvent) => void): () => void;
  /** Settles with the closed event. */
  readonly closed: Promise<MindooDBAppEmbedClosedEvent>;
  /**
   * Marks this component as the active one of this app's components, e.g. when its
   * tab comes to the front. When several components of the same app are open (two
   * text documents side by side), agents reach the active one's tools; the others
   * keep theirs for when they become active.
   */
  setActive(): Promise<void>;
  /**
   * The agent tools the component offers right now (its `document` tools), or null
   * while it offers none. Its tools reach agents under `prefix`, e.g. `teamedit`.
   */
  readonly agentTools: MindooDBAppEmbedAgentTools | null;
  /** Called whenever the component's agent tools change. */
  onAgentToolsChange(listener: (tools: MindooDBAppEmbedAgentTools | null) => void): () => void;
  /**
   * Resolves with the component's agent tools once it offers some, e.g. so a host's
   * "open document" tool can tell the agent which tools to use next; null after
   * `timeoutMs` (default 10 s) or when the component closes.
   */
  waitForAgentTools(timeoutMs?: number): Promise<MindooDBAppEmbedAgentTools | null>;
  /** What the component supports (`supports` in its haven-app.json); empty on older Havens. */
  readonly supports: readonly string[];
  /**
   * Asks the component to describe its document (it must support `inspect:<contract>`),
   * e.g. to show the open placeholders of a letter. Rejects with `unsupported` when it
   * does not.
   */
  inspect<T extends MindooDBAppInspectionBase = MindooDBAppInspectionBase>(request?: MindooDBAppInspectRequest): Promise<T>;
  /**
   * Checks every save of the component before it happens (components that support
   * `validate` ask before they save, `session.embedding.validate`). `handler` gets the
   * component's inspection, asked for with `options.inspect` (null when the component
   * cannot describe its document), plus the root document as saved last time, and
   * answers with issues: an `error` stops the save, a `warning` makes Haven ask the
   * user. Saves the user, this app (`save()`) or an agent start alike. Without an
   * answer within about 5 s the component saves and the user is told. One handler at
   * a time; returns the function that removes it.
   */
  onBeforeSave(
    handler: (input: MindooDBAppEmbedBeforeSaveInput) => MindooDBAppEmbedBeforeSaveResult | Promise<MindooDBAppEmbedBeforeSaveResult>,
    options?: { inspect?: MindooDBAppInspectRequest },
  ): () => void;
  /** Called after the component saved (it reports that through `session.embedding.save`). */
  onAfterSave(listener: (event: MindooDBAppEmbedSavedEvent) => void): () => void;
  /** Shows issues in the component (it must support `issues`), e.g. after this app checked it. */
  showIssues(issues: MindooDBAppIssue[]): Promise<void>;
  /** Scrolls the component to a place in its document (it must support `reveal`). */
  reveal(anchor: MindooDBAppInspectAnchor): Promise<void>;
  /**
   * Runs one of the component's document agent tools (`scope: "document"`), e.g.
   * `text_insert`, with or without its prefix. For what the other methods do not
   * cover; agent tools need not be switched on. Resolves with the tool's result.
   */
  callTool(name: string, input?: Record<string, unknown>): Promise<unknown>;
  /** Replaces the values the user can insert as fields (`supports: ["variables"]`). */
  setVariables(variables: MindooDBAppEmbedVariable[]): Promise<void>;
  /**
   * The document as a file in `format` (the component must support `export:<format>`),
   * e.g. a PDF to keep with the record or a PNG preview. Edits the component has not
   * saved yet are included as it shows them.
   */
  export(request: MindooDBAppEmbedExportRequest): Promise<File>;
}

/** What an `embed.onBeforeSave` handler gets. */
export interface MindooDBAppEmbedBeforeSaveInput {
  embedId: string;
  /** The component's description of the document as it is about to be saved; null if it has none. */
  inspection: MindooDBAppInspectionBase | null;
  /** The root document's fields as last saved (large fields may be missing). */
  root: Record<string, unknown> | null;
}

/** What an `embed.onBeforeSave` handler answers. */
export interface MindooDBAppEmbedBeforeSaveResult {
  issues: MindooDBAppIssue[];
}

/** Pushed after an embedded component saved. */
export interface MindooDBAppEmbedSavedEvent {
  embedId: string;
}

/** The agent tools of an embedded component, as its host sees them. */
export interface MindooDBAppEmbedAgentTools {
  /** Prefix agents see in front of the tool names, e.g. `teamedit`. */
  prefix: string;
  /** Full names as agents see them, e.g. `teamedit_text_insert`. */
  names: string[];
  /** Whether this component's tools are the ones agents reach now (the active one of its app). */
  active: boolean;
  /** Whether agents may call them (agent tools on in Haven, and allowed for that app). */
  enabled: boolean;
}

/** Pushed when an embedded component's agent tools change. */
export interface MindooDBAppEmbedAgentToolsEvent {
  embedId: string;
  agentTools: MindooDBAppEmbedAgentTools | null;
}

/** Components other apps offer (`components` in their haven-app.json). */
export interface MindooDBAppComponentsApi {
  list(query?: MindooDBAppComponentQuery): Promise<MindooDBAppComponentInfo[]>;
}

/** Show another app's component inside this app. */
export interface MindooDBAppEmbedsApi {
  /**
   * Shows the component in `container` (or over `rect`). Haven copies the root document and its
   * children into a sandbox, runs the component against it and writes the changes
   * back to `databaseId`, which this app must be allowed to read and (for `edit`)
   * update. The first time, Haven asks the user to allow the pairing.
   */
  open(input: MindooDBAppEmbedOpenInput): Promise<MindooDBAppEmbed>;
  /**
   * Asks the user once for all components this app is going to show, e.g. right
   * after `components.list`, instead of one prompt per component and database on
   * `open`. Haven shows a single list of what is not allowed yet (the user may
   * untick entries) and skips what the user allowed or put off before, so calling
   * this on every start is fine. Unknown components and databases this app may not
   * use are left out of the result.
   *
   * Havens that predate this answer with `method-not-found`; the SDK then resolves
   * with nothing granted and the pairs named in `databaseIds` pending, and `open`
   * asks as before.
   */
  requestAccess(input: MindooDBAppEmbedAccessInput): Promise<MindooDBAppEmbedAccessResult>;
}

/** For an app running as an embedded component (check `launchContext.embed`). */
export interface MindooDBAppEmbeddingApi {
  /**
   * Done: Haven closes the component and hands `result` (plain JSON) to the host.
   * Flush pending writes before calling this.
   */
  complete(result?: unknown): Promise<void>;
  /** Closes without a result, e.g. when the user cancels. */
  cancel(message?: string): Promise<void>;
  /**
   * Tells the host whether there are changes not saved yet, so it can mark the
   * component (e.g. a dot in its tab) and ask before closing it. Report every change
   * of the state; Haven passes the latest one on.
   */
  setDirty(dirty: boolean): Promise<void>;
  /**
   * Handles the host's request to save (`embed.save()`). Resolve once saved, throw to
   * report why it failed. One handler at a time; returns the unregister function.
   */
  onSaveRequest(handler: () => void | Promise<void>): () => void;
  /**
   * Documents the root may point at through one of the component's `references`
   * (say the companies a person can belong to), found by Haven in the host's
   * database: only ones matching the reference's `match`, with only its `show`
   * fields. `query` searches those fields (case-insensitive substring), `docIds`
   * fetches given documents (to show the current value). At most `limit` (default
   * 20, max 100) results.
   */
  lookup(field: string, options?: MindooDBAppEmbeddingLookupOptions): Promise<MindooDBAppEmbeddingLookupResult[]>;
  /**
   * Describes the document when the host asks (`embed.inspect`, its save checks),
   * following one of the contracts in `supports` (`inspect:<contract>`). Also used
   * by `save` for the root summary. One provider at a time; returns the unregister
   * function.
   */
  provideInspection(
    provider: (request: MindooDBAppInspectRequest) => MindooDBAppInspectionBase | Promise<MindooDBAppInspectionBase>,
  ): () => void;
  /**
   * Lets the host check the document before this component saves it: Haven asks the
   * host's `onBeforeSave` (with this app's inspection) and, for warnings, the user
   * (unless `interactive: false`, e.g. for an agent's save; then warnings do not
   * stop it). Resolves `ok: true` right away when not embedded or the host has no
   * checks. Prefer {@link save}, which also writes the root summary.
   */
  validate(options?: { interactive?: boolean }): Promise<MindooDBAppEmbedValidation>;
  /**
   * Saving with the host's checks: `validate`, then `flush` (write the pending
   * changes; put `context.inspection` into the root's `inspection` field when it is
   * set), then tells the host it saved. Throws a `MindooDBAppEmbedValidationError`
   * without calling `flush` when the checks stopped it, after passing the issues to
   * the `onShowIssues` handler. Works the same standalone, without checks.
   */
  save(
    flush: (context: MindooDBAppEmbeddingSaveContext) => void | Promise<void>,
    options?: { interactive?: boolean },
  ): Promise<MindooDBAppEmbedValidation>;
  /** Shows the host's issues (`embed.showIssues`, and failed saves). Returns the unregister function. */
  onShowIssues(handler: (issues: MindooDBAppIssue[]) => void | Promise<void>): () => void;
  /** Scrolls to a place in the document (`embed.reveal`). Returns the unregister function. */
  onReveal(handler: (anchor: MindooDBAppInspectAnchor) => void | Promise<void>): () => void;
  /**
   * The values the host offers to insert as fields (`embeds.open({ variables })`);
   * empty when it offers none, when not embedded, and on older Havens.
   */
  getVariables(): Promise<MindooDBAppEmbedVariable[]>;
  /** Called with the new list whenever the host changes it (`embed.setVariables`). */
  onVariablesChange(listener: (variables: MindooDBAppEmbedVariable[]) => void): () => void;
  /**
   * Hands the document over as a file when the host asks (`embed.export`), in one of
   * the formats in `supports` (`export:<format>`). Throw for a format you do not
   * offer. One provider at a time; returns the unregister function.
   */
  provideExport(
    provider: (request: MindooDBAppEmbedExportRequest) => MindooDBAppEmbeddingExport | Promise<MindooDBAppEmbeddingExport>,
  ): () => void;
  /**
   * Sends the host a message and resolves with its answer (plain JSON), e.g.
   * `{ type: "mindoo.file.document@1", data, files }` when the user files a mail.
   * The host may show a dialog first, so the default timeout is 10 minutes. Rejects
   * with `unsupported` when not embedded or the host takes no messages.
   */
  request(message: MindooDBAppEmbedMessage, options?: { timeoutMs?: number }): Promise<unknown>;
  /**
   * Answers the host's messages (`embed.request`). Return plain JSON; throw to reject.
   * One handler at a time; returns the unregister function.
   */
  onRequest(handler: (message: MindooDBAppEmbedMessage) => unknown): () => void;
}

/** What `session.embedding.save` hands to `flush`. */
export interface MindooDBAppEmbeddingSaveContext {
  /**
   * The summary of this app's inspection (see `provideInspection`), ready to write as
   * the root's `inspection` field; null without a provider.
   */
  inspection: MindooDBAppAtomicValue | null;
  /** What the host's checks found but let pass (warnings the user confirmed, infos). */
  issues: MindooDBAppIssue[];
}

export interface MindooDBAppEmbeddingLookupOptions {
  query?: string;
  docIds?: string[];
  limit?: number;
}

/** A document a reference may point at, as `embedding.lookup` returns it. */
export interface MindooDBAppEmbeddingLookupResult {
  docId: string;
  /** The reference's `show` fields the document has. */
  fields: Record<string, unknown>;
}

/**
 * Haven → component: the host asked for something (`embed.save()`, `embed.inspect()`,
 * …). The component answers with `embedding.respond`.
 */
export interface MindooDBAppBridgeEmbeddingRequestMessage {
  protocol: "mindoodb-app-bridge";
  kind: "embedding-request";
  requestId: string;
  request: "save" | "inspect" | "showIssues" | "reveal" | "variables" | "export" | "message";
  /**
   * `inspect`: `{ request }`, `showIssues`: `{ issues }`, `reveal`: `{ anchor }`,
   * `variables`: `{ variables }`, `export`: `{ request }`, `message`: `{ message }`
   * (a {@link MindooDBAppEmbedMessagePayload}).
   */
  params?: Record<string, unknown>;
}

/** Haven → host: a question about an embed the host has to answer (`embeds.respond`). */
export interface MindooDBAppBridgeEmbedRequestMessage {
  protocol: "mindoodb-app-bridge";
  kind: "embed-request";
  requestId: string;
  embedId: string;
  request: "beforeSave" | "message";
  /** `beforeSave`: inspection and root; `message`: `{ message }` from the component. */
  params: {
    inspection?: MindooDBAppInspectionBase | null;
    root?: Record<string, unknown> | null;
    message?: MindooDBAppEmbedMessagePayload;
  };
}

/** The component reported whether it has unsaved changes. */
export interface MindooDBAppEmbedDirtyEvent {
  embedId: string;
  dirty: boolean;
}

/** Host → app: something happened to an embed this app opened. */
export interface MindooDBAppBridgeEmbedEventMessage {
  protocol: "mindoodb-app-bridge";
  kind: "embed-event";
  event:
    | ({ type: "closed" } & MindooDBAppEmbedClosedEvent)
    | ({ type: "dirty" } & MindooDBAppEmbedDirtyEvent)
    | ({ type: "agentTools" } & MindooDBAppEmbedAgentToolsEvent)
    | ({ type: "saved" } & MindooDBAppEmbedSavedEvent);
}

export type MindooDBAppBridgePortMessage =
  | MindooDBAppBridgeRpcMessage
  | MindooDBAppBridgeStreamMessage
  | MindooDBAppBridgeThemeChangedMessage
  | MindooDBAppBridgeViewportChangedMessage
  | MindooDBAppBridgeUiPreferencesChangedMessage
  | MindooDBAppBridgeLocaleChangedMessage
  | MindooDBAppBridgeQueryResultMessage
  | MindooDBAppBridgeAttachmentAvailabilityMessage
  | MindooDBAppBridgeViewChangedMessage
  | MindooDBAppBridgeViewUpdateProgressMessage
  | MindooDBAppBridgeBeforeCloseMessage
  | MindooDBAppBridgeBeforeCloseAck
  | MindooDBAppBridgeShortcutsChangedMessage
  | MindooDBAppBridgeShortcutInvokedMessage
  | MindooDBAppBridgeWorkspaceFocusRequestedMessage
  | MindooDBAppBridgeHostFocusChangedMessage
  | MindooDBAppBridgeFloatingChangedMessage
  | MindooDBAppBridgeDocumentsRevertedMessage
  | MindooDBAppBridgeShelfChangedMessage
  | MindooDBAppBridgeShelfAvailabilityMessage
  | MindooDBAppBridgeAgentInvokeMessage
  | MindooDBAppBridgeAgentResultMessage
  | MindooDBAppBridgeDragOverMessage
  | MindooDBAppBridgeDragLeaveMessage
  | MindooDBAppBridgeDragDropMessage
  | MindooDBAppBridgeDragFileRequestMessage
  | MindooDBAppBridgeDragFileResultMessage
  | MindooDBAppBridgeIncomingContentMessage
  | MindooDBAppBridgeReminderOpenedMessage
  | MindooDBAppBridgeInkProgressMessage
  | MindooDBAppBridgeActionInvokedMessage
  | MindooDBAppBridgeBackgroundTaskRunMessage
  | MindooDBAppBridgeLinkOpenedMessage
  | MindooDBAppBridgeLiveMessageMessage
  | MindooDBAppBridgeLiveSubMessageMessage
  | MindooDBAppBridgeLiveStateMessage
  | MindooDBAppBridgeTransferProgressMessage
  | MindooDBAppBridgeEmbedEventMessage
  | MindooDBAppBridgeEmbedRequestMessage
  | MindooDBAppBridgeEmbeddingRequestMessage
  | MindooDBAppBridgeFamiliesChangedMessage;

/** Placement hint for a host-rendered overlay menu. */
export type MindooDBAppMenuPlacement =
  | "auto"
  | "bottom-start"
  | "bottom-end"
  | "top-start"
  | "top-end"
  | "right-start"
  | "left-start";

/** Semantic hint allowing Haven to tune menu behavior or styling. */
export type MindooDBAppMenuKind = "context" | "dropdown" | "picker";

/** Rectangle expressed in app-viewport coordinates. */
export interface MindooDBAppMenuRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Point anchor used for context menus or other click-triggered overlays. */
export interface MindooDBAppMenuPointAnchor {
  type: "point";
  x: number;
  y: number;
}

/** Rectangle anchor used for toolbar menus or picker buttons. */
export interface MindooDBAppMenuRectAnchor {
  type: "rect";
  rect: MindooDBAppMenuRect;
}

/** Anchor describing where the host should position the rendered menu. */
export type MindooDBAppMenuAnchor =
  | MindooDBAppMenuPointAnchor
  | MindooDBAppMenuRectAnchor;

/** Visual separator between menu groups. */
export interface MindooDBAppMenuSeparatorItem {
  separator: true;
}

/** One actionable entry in a structured host-rendered menu. */
export interface MindooDBAppMenuCommandItem {
  id: string;
  label: string;
  enabled?: boolean;
  destructive?: boolean;
  checked?: boolean;
  items?: MindooDBAppMenuItem[];
  /**
   * Haven does the clipboard part of this item itself, in the click that
   * selects it: `copy` and `cut` write the menu's {@link MindooDBAppShowMenuInput.clipboard},
   * `paste` reads the clipboard. The outcome comes back in
   * {@link MindooDBAppMenuSelectionResult.clipboard}. A click in Haven's menu
   * is not a user action in the app's frame, so the app could not do it itself
   * (Safari, iOS, Haven Desktop refuse).
   */
  clipboard?: "copy" | "cut" | "paste";
}

/** Structured menu item transported over the app bridge. */
export type MindooDBAppMenuItem =
  | MindooDBAppMenuSeparatorItem
  | MindooDBAppMenuCommandItem;

/** Request payload for a host-rendered overlay menu. */
export interface MindooDBAppShowMenuInput {
  /** Where to position the menu, in app-viewport (iframe-relative) coordinates. */
  anchor: MindooDBAppMenuAnchor;
  placement?: MindooDBAppMenuPlacement;
  kind?: MindooDBAppMenuKind;
  items: MindooDBAppMenuItem[];
  /** Dismiss when the user clicks outside the menu (default `true`). */
  dismissOnOutsideClick?: boolean;
  /** Dismiss when the user presses Escape (default `true`). */
  dismissOnEscape?: boolean;
  /** Dismiss when the app viewport is resized (default `true`). */
  dismissOnViewportChange?: boolean;
  /** What `copy` and `cut` items write to the clipboard: the selection (see {@link MindooDBAppMenuCommandItem.clipboard}). */
  clipboard?: MindooDBAppClipboardContent;
}

/** Reason why a host-rendered menu was dismissed without a selection. */
export type MindooDBAppMenuDismissReason =
  | "outside_click"
  | "escape"
  | "app_blur"
  | "viewport_change"
  | "hide"
  | "replaced";

/** Successful selection result returned from a host-rendered menu. */
export interface MindooDBAppMenuSelectionResult {
  action: "selected";
  itemId: string;
  /** For an item with `clipboard`: what Haven did. Absent on Havens without it. */
  clipboard?: MindooDBAppClipboardOutcome;
}

/** What Haven did for a menu item's clipboard part. */
export type MindooDBAppClipboardOutcome =
  | { status: "written" }
  | { status: "read"; content: MindooDBAppClipboardContent }
  | { status: "failed"; message?: string };

/** Whether the app's clipboard calls can work here; {@link MindooDBAppClipboardApi.status}. */
export type MindooDBAppClipboardReadState = "granted" | "prompt" | "denied" | "unsupported";

export interface MindooDBAppClipboardStatus {
  /** Haven can write to the clipboard for the app. */
  write: boolean;
  /**
   * Reading: `granted` without asking, `prompt` with a confirmation (Safari,
   * iOS: the system's "Paste" bubble), `denied` by the user or browser,
   * `unsupported` where the browser cannot read at all.
   */
  read: MindooDBAppClipboardReadState;
}

/**
 * Clipboard content: plain text, HTML for rich text, and `offers` in the
 * app's own formats (e.g. `application/x-mindoo-vega-nodes`). The system
 * clipboard only carries text and HTML; Haven keeps the offers and hands them
 * back with the same text, so they survive between apps in Haven.
 */
export interface MindooDBAppClipboardContent {
  text: string;
  html?: string;
  offers?: MindooDBAppContentOffer[];
}

export type MindooDBAppClipboardWriteResult = { status: "written" } | { status: "failed"; message?: string };

/**
 * `session.clipboard`: copy and paste through Haven, for apps with their own
 * context menus. In a click in the app's own menu the SDK writes directly when
 * the frame may (`allowClipboardWrite`), else through Haven; reading always
 * goes through Haven (an app frame may not read the clipboard). For Haven's
 * menu use items with `clipboard` instead (or {@link bindShelfContextMenu}).
 */
export interface MindooDBAppClipboardApi {
  status(): Promise<MindooDBAppClipboardStatus>;
  write(content: MindooDBAppClipboardContent): Promise<MindooDBAppClipboardWriteResult>;
  /** The clipboard's content, or `null` when it is empty, denied or the user cancelled. */
  read(): Promise<MindooDBAppClipboardContent | null>;
}

/** Most offers in clipboard content, and the largest one in UTF-8 bytes. */
export const MINDOODB_APP_CLIPBOARD_MAX_OFFERS = 8;
export const MINDOODB_APP_CLIPBOARD_MAX_BYTES = 1024 * 1024;

const EDIT_MENU_LABELS: Record<string, { cut: string; copy: string; paste: string }> = {
  en: { cut: "Cut", copy: "Copy", paste: "Paste" },
  de: { cut: "Ausschneiden", copy: "Kopieren", paste: "Einfügen" },
  es: { cut: "Cortar", copy: "Copiar", paste: "Pegar" },
  fr: { cut: "Couper", copy: "Copier", paste: "Coller" },
  it: { cut: "Taglia", copy: "Copia", paste: "Incolla" },
  nb: { cut: "Klipp ut", copy: "Kopier", paste: "Lim inn" },
  nl: { cut: "Knippen", copy: "Kopiëren", paste: "Plakken" },
  pl: { cut: "Wytnij", copy: "Kopiuj", paste: "Wklej" },
};

/** Cut, Copy and Paste in Haven's words, for app menus; like {@link mindooDBAppShelfMenuLabels}. */
export function mindooDBAppEditMenuLabels(locale?: string | null): { cut: string; copy: string; paste: string } {
  const primary = String(locale ?? "en").toLowerCase().split(/[-_]/)[0] ?? "en";
  const language = primary === "no" || primary === "nn" ? "nb" : primary;
  return { ...(EDIT_MENU_LABELS[language] ?? EDIT_MENU_LABELS.en!) };
}

/** Dismissal result returned from a host-rendered menu. */
export interface MindooDBAppMenuDismissedResult {
  action: "dismissed";
  reason: MindooDBAppMenuDismissReason;
}

/** Result returned when Haven closes or resolves a host-rendered menu. */
export type MindooDBAppShowMenuResult =
  | MindooDBAppMenuSelectionResult
  | MindooDBAppMenuDismissedResult;

/**
 * Overlay menu operations exposed by the host session. Haven renders the
 * menu above the app iframe so it can escape the iframe clip rect —
 * data-only (no HTML/CSS/script crosses the bridge). Intended for
 * `runtime === "iframe"`; window-mode apps can usually render local menus.
 */
/** Well-known copy payloads for host-owned cross-iframe drag. */
export const MINDOODB_APP_WELL_KNOWN_DRAG_TYPES = [
  "text/plain",
  "text/markdown",
  "application/json",
  "application/x-mindoo-document",
] as const;

/** One of the documented interchange types apps should prefer. */
export type MindooDBAppWellKnownDragType = (typeof MINDOODB_APP_WELL_KNOWN_DRAG_TYPES)[number];

/** Copy is the only effect in v1. `forbidden` is a hover result, not an offer. */
export type MindooDBAppDragEffect = "copy" | "forbidden";

/** One typed string snapshot offered at `drag.start`. */
export interface MindooDBAppDragOffer {
  type: string;
  data: string;
}

/** PNG ghost sent to Haven. Haven never receives HTML. */
export interface MindooDBAppDragPreview {
  png: ArrayBuffer;
  width: number;
  height: number;
  hotspotX: number;
  hotspotY: number;
}

/** Iframe-viewport pointer at the moment the host should take over. */
export interface MindooDBAppDragPointer {
  x: number;
  y: number;
}

/**
 * A file a drag can hand over, such as an invoice PDF. Nothing is read when the drag
 * starts: `read()` runs only when a target asks for the file after the drop, so a
 * drag that ends on text only never produces it.
 */
export interface MindooDBAppDragFileOffer {
  /** MIME type, e.g. `application/pdf`. */
  type: string;
  /** File name with extension, shown to the user and kept by the target. */
  name: string;
  /** Size in bytes when known in advance. */
  size?: number;
  /** Produces the file. Called once per target that asks; at most {@link MINDOODB_APP_MAX_DRAG_FILE_BYTES}. */
  read: () => Promise<Blob | ArrayBuffer | Uint8Array>;
}

/** What a target learns about an offered file before it asks for it. */
export interface MindooDBAppDragFileInfo {
  type: string;
  name: string;
  size?: number;
}

/** A file in a drop: `read()` fetches it from the source app through Haven. */
export interface MindooDBAppDroppedFile extends MindooDBAppDragFileInfo {
  read: () => Promise<Blob>;
}

/** A file offer as it crosses the bridge: `read` stays in the source app. */
export interface MindooDBAppDragFileDescriptor extends MindooDBAppDragFileInfo {
  id: string;
}

/** Input for a host-owned drag gesture. Iframe-only, copy-only. */
export interface MindooDBAppDragStartInput {
  /** Text payloads; may be empty when `files` offers something. */
  offers: MindooDBAppDragOffer[];
  /** Files produced on demand after the drop. */
  files?: MindooDBAppDragFileOffer[];
  preview: MindooDBAppDragPreview;
  pointer: MindooDBAppDragPointer;
  allowedEffects?: Array<"copy">;
}

/** Why a host drag ended without a copy. */
export type MindooDBAppDragCancelReason =
  | "escape"
  | "pointercancel"
  | "gap"
  | "replaced"
  | "hide"
  | "source_cancelled";

/** Result of `session.drag.start`. */
export type MindooDBAppDragStartResult =
  | { action: "copied" }
  | { action: "cancelled"; reason: MindooDBAppDragCancelReason };

/** Coordinates and offered types pushed to a potential drop target. */
export interface MindooDBAppDragOverEvent {
  x: number;
  y: number;
  types: string[];
  /** Offered files this launch accepts (`acceptsFiles`); empty otherwise. */
  files: MindooDBAppDragFileInfo[];
}

/** Target answer after hit-testing a `drag-over`. */
export interface MindooDBAppDragHoverResult {
  accept: boolean;
  effect?: MindooDBAppDragEffect;
}

/** Copy payloads delivered to the target on drop. */
export interface MindooDBAppDragDropEvent {
  x: number;
  y: number;
  items: Record<string, string>;
  /** Offered files this launch accepts; read the ones it wants with `read()`. */
  files: MindooDBAppDroppedFile[];
  /** The app the drag came from (Haven fills it in; absent on older Havens and for the app's own drags). */
  from?: MindooDBAppIncomingSender;
}

/**
 * What this launch can receive, plus in-app callbacks. `accepts` is sent to
 * Haven; the callbacks stay in the SDK and run from host push events.
 */
export interface MindooDBAppDragProfile {
  /** Text types (`text/plain`, …). May be empty when `acceptsFiles` is set. */
  accepts: string[];
  /** File types this launch takes, as MIME patterns: `application/pdf`, `image/*`, `*\/*`. */
  acceptsFiles?: string[];
  /**
   * Also receive this launch's own drags (`onOver` / `onDrop` without `from`),
   * e.g. an attachment dragged from one of its windows into another. Off by
   * default: Haven then never offers a drag to the app it started in. Havens
   * without it ignore the flag.
   */
  acceptsOwnDrags?: boolean;
  onOver?: (event: MindooDBAppDragOverEvent) => MindooDBAppDragHoverResult | void;
  onLeave?: () => void;
  onDrop?: (event: MindooDBAppDragDropEvent) => void;
}

/** Options for `session.drag.bindSource`. */
export interface MindooDBAppDragBindSourceOptions {
  offers: MindooDBAppDragOffer[] | (() => MindooDBAppDragOffer[]);
  /** Files the drag offers; see {@link MindooDBAppDragFileOffer}. */
  files?: MindooDBAppDragFileOffer[] | (() => MindooDBAppDragFileOffer[]);
  /** Touch only: hold this long before Haven takes over. Default 400. */
  longPressMs?: number;
  /** Mouse/pen move, or the scroll-cancel slop on touch. Default 8. */
  pointerThresholdPx?: number;
  /** Element to snapshot; defaults to the bound source element. */
  preview?: HTMLElement | (() => HTMLElement);
}

/**
 * Host-owned drag across iframe chicklets. Haven renders the ghost above
 * every frame; apps only start the gesture and hit-test drops.
 */
export interface MindooDBAppDragApi {
  /** Tell Haven which types this launch can receive. */
  setProfile(profile: MindooDBAppDragProfile): Promise<void>;
  /**
   * Hand the gesture to Haven. Resolves when the copy completes or the
   * user cancels. Iframe-only.
   */
  start(input: MindooDBAppDragStartInput): Promise<MindooDBAppDragStartResult>;
  /** Abort a gesture this app started. */
  cancel(): Promise<void>;
  /**
   * Forward an iframe-local pointer position after `start`. Required because
   * the source document keeps the pressed pointer (mouse capture).
   */
  reportPointer(point: { x: number; y: number }): Promise<void>;
  /** End the gesture at an iframe-local pointer position. */
  release(point: { x: number; y: number }): Promise<void>;
  /**
   * Pointer helper: mouse/pen starts after a small move; touch starts after
   * a long-press. Each element can be bound independently; the returned
   * function unbinds only that element. After start, moves and the button-up
   * stay in this frame and are forwarded to Haven.
   */
  bindSource(element: HTMLElement, options: MindooDBAppDragBindSourceOptions): () => void;
}

/** Host → target: pointer is over this iframe. */
export interface MindooDBAppBridgeDragOverMessage {
  protocol: "mindoodb-app-bridge";
  kind: "drag-over";
  x: number;
  y: number;
  types: string[];
  /** Missing from Havens without file drags. */
  files?: MindooDBAppDragFileInfo[];
}

/** Host → previous target: pointer left this iframe. */
export interface MindooDBAppBridgeDragLeaveMessage {
  protocol: "mindoodb-app-bridge";
  kind: "drag-leave";
}

/** Host → target: copy payloads for the types this launch accepts. */
export interface MindooDBAppBridgeDragDropMessage {
  protocol: "mindoodb-app-bridge";
  kind: "drag-drop";
  x: number;
  y: number;
  items: Record<string, string>;
  /** Names this drop for `drag.readFile`; missing from Havens without file drags. */
  dropId?: string;
  files?: MindooDBAppDragFileDescriptor[];
  /** The app the drag came from. */
  from?: MindooDBAppIncomingSender;
}

/** Host → source: a target asked for one of the files the drag offered. */
export interface MindooDBAppBridgeDragFileRequestMessage {
  protocol: "mindoodb-app-bridge";
  kind: "drag-file-request";
  requestId: string;
  fileId: string;
}

/** Source → host: the file's bytes (transferred), or why it could not be made. */
export interface MindooDBAppBridgeDragFileResultMessage {
  protocol: "mindoodb-app-bridge";
  kind: "drag-file-result";
  requestId: string;
  ok: boolean;
  bytes?: ArrayBuffer;
  type?: string;
  error?: string;
}

/**
 * Where the active user stands with a gateway key the app declares in its
 * `haven-app.json` (`"keys": [{ "keyId": "evgw_events" }]`, only `evgw_…`/`bkgw_…`):
 * - `held`: the user has it; `shared` false: the tenant's directory does not distribute
 *   it yet (only this user has it).
 * - `askAdmin`: the directory distributes it, but not to this user: ask the admin
 *   (`admin`) to add them.
 * - `createAsAdmin`: nobody has it and the user is a tenant admin:
 *   {@link MindooDBAppKeysApi.create} opens Haven's dialog that creates it together with
 *   its first key distribution.
 * - `shareAsAdmin`: the admin has it, but it is not distributed yet: the same dialog
 *   writes the distribution.
 * - `blocked`: nobody has it and the user is no admin: only an admin can set it up.
 * - `unknown`: Haven could not read the directory (or an older Haven); try again later.
 */
export type MindooDBAppKeyStatus = "held" | "askAdmin" | "createAsAdmin" | "shareAsAdmin" | "blocked" | "unknown";

export interface MindooDBAppKeyStatusResult {
  status: MindooDBAppKeyStatus;
  /** With `held`: whether the tenant's directory distributes the key. */
  shared?: boolean;
  /** The tenant admin's user name, for "ask … for the key". */
  admin?: string;
}

export interface MindooDBAppKeyCreateResult extends MindooDBAppKeyStatusResult {
  /** True when the admin confirmed and the key is set up now (status `held`). */
  done: boolean;
}

/**
 * Gateway keys the app declares (`keys` in `haven-app.json`). Haven never creates such a
 * key on its own: the app shows the status and, for an admin, offers the setup.
 */
export interface MindooDBAppKeysApi {
  status(keyId: string): Promise<MindooDBAppKeyStatusResult>;
  /**
   * For `createAsAdmin` or `shareAsAdmin`: opens Haven's dialog where the admin picks the
   * first recipients (their own user always, colleagues, the event gateway) and confirms
   * with the admin passphrase. Any other status is answered as is, with `done: false`.
   */
  create(keyId: string): Promise<MindooDBAppKeyCreateResult>;
}

export interface MindooDBAppMenuApi {
  /**
   * Show a host-rendered menu at the given anchor (iframe-relative
   * coordinates) and resolve once the user selects an item
   * (`{ action: "selected", itemId }`) or the menu is dismissed
   * (`{ action: "dismissed", reason }`). Showing a new menu replaces a
   * pending one.
   */
  show(input: MindooDBAppShowMenuInput): Promise<MindooDBAppShowMenuResult>;
  /** Dismiss a pending host-rendered menu (its `show()` resolves with reason `"hide"`). */
  hide(): Promise<void>;
}

/** Pull-based read stream for document attachments. */
export interface MindooDBAppReadableAttachmentStream {
  /** Next chunk, or `null` when the attachment is fully consumed. */
  read(): Promise<Uint8Array | null>;
  /** Release the host-side stream; safe to call after `read()` returned `null`. */
  close(): Promise<void>;
}

/** Push-based write stream for document attachments. */
export interface MindooDBAppWritableAttachmentStream {
  /** Send one chunk; resolves once the host acknowledged it (backpressure). */
  write(chunk: Uint8Array): Promise<void>;
  /** Finalize the upload and attach the file to the document. */
  close(): Promise<void>;
  /** Cancel the upload and discard all chunks written so far. */
  abort(): Promise<void>;
}

/**
 * One sort key of a {@link MindooDBAppDocumentQuery}: a plain summary
 * field path, a computed expression (evaluated per row before comparison),
 * or the special `textScore` pseudo-key (relevance of the query's `text`
 * clause). Mirrors mindoodb's `MindooQuerySortKey`.
 */
export interface MindooDBAppQuerySortKey {
  field?: string;
  expression?: MindooDBAppExpression;
  /**
   * `"textScore"`: sort by the relevance score of the query's `text`
   * clause (only meaningful together with one). For "best match first"
   * use `direction: "descending"` — which is also the implicit default
   * ordering when a `text` clause is present and no `sortBy` was given.
   *
   * `"nearness"`: the same for the query's `near` clause.
   *
   * `"distance"`: meters to the point of the query's `geo` clause; the
   * nearest place first is `ascending`.
   */
  special?: "textScore" | "nearness" | "distance";
  /**
   * Sort by a figure of a {@link MindooDBAppDocumentQuery.related} entry
   * (named here): its {@link total} or, without one, its document count.
   */
  related?: string;
  /**
   * With {@link related}: the name of the total to sort by; omit for the
   * count. Rows whose total is `null` come last in either direction.
   */
  total?: string;
  direction?: "ascending" | "descending";
}

/**
 * Full-text clause of a {@link MindooDBAppDocumentQuery}: matches
 * documents through the database's full-text index and adds a relevance
 * score per row. Requires full-text indexing to be enabled for the
 * database (`fulltextSetup` in its `dbsetup` document) — otherwise the
 * query is rejected with a `fulltext-not-enabled` error.
 *
 * Search results are device-specific under end-to-end encryption: the
 * index is built from content the current device can decrypt.
 */
export interface MindooDBAppQueryTextClause {
  /** The search string (tokenized like indexed content). */
  query: string;
  /**
   * Restrict matching to these index fields (document field paths, plus
   * the synthetic `_attachments` field for extracted attachment text).
   * Default: all indexed fields.
   */
  fields?: string[];
  /** Match term prefixes (`"drag"` matches `"dragon"`). Default: `true`. */
  prefix?: boolean;
  /**
   * Fuzzy matching tolerance: `true`, an edit-distance fraction (0..1) of
   * the term length, or an absolute edit distance (> 1). Default: `false`.
   */
  fuzzy?: boolean | number;
  /** How multiple terms combine: `"AND"` (default) or `"OR"`. */
  combineWith?: "AND" | "OR";
}

/**
 * Vector clause of a {@link MindooDBAppDocumentQuery}: finds the documents
 * whose vectors (embeddings the app stored with
 * {@link encodeMindooDBVector}) are nearest to a given one, among those that
 * the rest of the query allows. The field must be listed in
 * {@link MindooDBAppFulltextSetup.vectors}, otherwise the query is rejected
 * with a `fulltext-not-enabled` error.
 */
export interface MindooDBAppQueryNearClause {
  /** Document field path that holds the vectors. */
  field: string;
  /** What to look for: 1 to 8192 numbers from the same model as the stored ones. */
  vector: number[] | Float32Array;
  /** How many documents are found at most (default 100). */
  limit?: number;
}

/** A place in degrees (WGS 84, as GPS gives it). */
export interface MindooDBAppGeoPoint {
  /** Latitude, -90 to 90. */
  lat: number;
  /** Longitude, -180 to 180. */
  lng: number;
}

/**
 * A box on the map. `west` may be greater than `east` (or `east` beyond 180):
 * the box then crosses the 180th meridian.
 */
export interface MindooDBAppGeoBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

/**
 * Place clause of a {@link MindooDBAppDocumentQuery}: only documents at a
 * place inside a circle, inside a box, or both. The document has latitude and
 * longitude as numbers in two fields that the summary covers; documents
 * without a valid place never match.
 */
export interface MindooDBAppQueryGeoClause {
  /** The fields with the coordinates. Default: `lat` and `lng`. */
  fields?: { lat: string; lng: string };
  /**
   * A point, and how far from it documents may be, in meters. Without a
   * radius every document with a place matches.
   */
  around?: MindooDBAppGeoPoint & { radius?: number };
  /** For example the part of the map that is on the screen. */
  within?: MindooDBAppGeoBox;
}

/**
 * Full-text index configuration of a database, stored in the synced
 * `dbsetup` document (`fulltextSetup` field) — the app-SDK mirror of
 * MindooDB's `FulltextConfig`. Read/write it via
 * {@link MindooDBAppDatabase.getFulltextSetup} /
 * {@link MindooDBAppDatabase.setFulltextSetup}.
 */
export interface MindooDBAppFulltextSetup {
  /** Master switch — full-text indexing is opt-in (default `false`). */
  enabled?: boolean;
  /**
   * Dot-separated document field paths to index. Empty/omitted = auto
   * mode: every non-underscore top-level field with non-empty extracted
   * plain text. An entry may name alternatives: `"htmlBody|textBody"`
   * indexes the first of them that has text; hosts older than MindooDB
   * 0.5.1 index nothing for such an entry.
   */
  include?: string[];
  /**
   * Field paths that hold HTML: indexed without tags, scripts, styles and
   * elements hidden by their own `hidden` attribute or inline style. Does
   * not select fields. Dropped by hosts older than MindooDB 0.5.1.
   */
  html?: string[];
  /**
   * Field paths that hold a vector each (written with
   * {@link encodeMindooDBVector}), for the `near` clause of a query. Does not
   * need `enabled`, which is about words. Dropped by older hosts.
   */
  vectors?: string[];
  /**
   * Extract and index attachment text through the host's registered
   * extractors (Haven ships PDF/Office/plain-text extractors), indexed
   * under the synthetic `_attachments` field. Default: `false`.
   */
  attachments?: boolean;
  /**
   * BCP-47 language tag steering tokenization (`Intl.Segmenter` locale).
   * Changing it rebuilds the index. Default: `"und"`.
   */
  language?: string;
  /** Per-field cap (approximate bytes) for extracted text. */
  maxFieldBytes?: number;
  /**
   * Hosts that keep the index in memory (Haven in a browser without OPFS;
   * elsewhere it uses SQLite) do not index a database with more documents
   * than this; a `text` clause then fails with `fulltext-not-enabled`.
   * Default: `0` (no limit). Ignored by hosts older than MindooDB 0.5.1.
   */
  maxMemoryDocuments?: number;
}

/**
 * Document summary buffer configuration of a database, stored in the synced
 * `dbsetup` document (`summarySetup` field) — the app-SDK mirror of
 * MindooDB's `SummaryConfig`. It decides which document fields
 * {@link MindooDBAppDocumentApi.query} and summary-backed views can read
 * without materializing documents. Read/write it via
 * {@link MindooDBAppDatabase.getSummarySetup} /
 * {@link MindooDBAppDatabase.setSummarySetup}.
 */
export interface MindooDBAppSummarySetup {
  /**
   * Copy every non-underscore top-level field whose value is a scalar or an
   * array of scalars (up to {@link maxValueBytes}). Default: `true`.
   */
  autoInclude?: boolean;
  /** Size cap (approximate, JSON length) for auto-included values. Default: `1024`. */
  maxValueBytes?: number;
  /**
   * Dot-separated paths to include explicitly. Unlike auto-include these may
   * be nested or non-scalar (e.g. an array of objects) and bypass the size
   * cap.
   */
  include?: string[];
  /** Dot-separated paths to exclude; wins over auto-include and `include`. */
  exclude?: string[];
  /** Store a slim `_attachments` projection. Default: `true`. */
  includeAttachments?: boolean;
  /** Store a slim `_encryptFor` projection. Default: `true`. */
  includeRecipients?: boolean;
  /**
   * Only summarize documents whose id matches one of these prefixes
   * (boundary-aware, see {@link MindooDBAppDocumentQuery.idPrefix}). Documents
   * outside the scope are skipped before they are loaded or decrypted, so a
   * database that mixes queryable records with bulky internal documents
   * (spreadsheet chunks, archives) builds its summary much faster.
   *
   * Summary-backed reads then only see documents inside the scope:
   * `documents.query()` needs an `idPrefix` inside it, and views without a
   * matching `idPrefix` index from materialized documents instead. Omit for
   * every document (default). Changing the scope rebuilds the summary in the
   * background. Requires MindooDB 0.0.96+ on the host.
   */
  idPrefixes?: string[];
}

/**
 * Attachment text extraction configuration of a database, stored in the
 * synced `dbsetup` document (`extractionSetup` field) — the app-SDK
 * mirror of MindooDB's `ExtractionConfig`. Enables host-side extraction
 * services (e.g. Haven's OCR) that extract text from attachment content
 * once and persist it at the attachment entry, where the full-text index
 * picks it up on every replica. Read/write it via
 * {@link MindooDBAppDatabase.getExtractionSetup} /
 * {@link MindooDBAppDatabase.setExtractionSetup}.
 */
export interface MindooDBAppExtractionSetup {
  /** Master switch — extraction services stay idle without it (default `false`). */
  enabled?: boolean;
  /**
   * Tesseract-style OCR language codes (e.g. `["deu", "eng"]`). Default is
   * host-defined.
   */
  languages?: string[];
  /**
   * Restrict extraction to these MIME types (prefix match allowed, e.g.
   * `"image/"`). Default is host-defined (typically images + PDFs).
   */
  mimeTypes?: string[];
  /** Cap on persisted text per attachment in characters. */
  maxCharsPerAttachment?: number;
}

/**
 * An ad-hoc query answered from the database's document summary buffer —
 * no documents are materialized on the host, which makes this the fastest
 * way to filter and sort documents from an app.
 *
 * The `filter` accepts either a prebuilt boolean expression (from
 * `createViewLanguage()`) or formula source text (e.g.
 * `'v.and(v.eq(v.field("type"), "invoice"), v.gt(v.field("total"), 100))'`),
 * which the SDK parses locally; only JSON travels across the bridge.
 */
/**
 * Cardinality of a {@link MindooDBAppQueryInclude}: whether the slot
 * resolves to a single related document or a list of them. Always
 * explicit — a lookup that silently picks the first of several matches is
 * a bug waiting to happen.
 */
export type MindooDBAppQueryIncludeCardinality = "one" | "many";

/**
 * One nested lookup ("join") of a {@link MindooDBAppDocumentQuery}: the
 * related documents are fetched alongside the matching rows and attached
 * under {@link MindooDBAppQueryRow.includes}.
 *
 * Mirrors mindoodb's `MindooQueryInclude` with one substitution: core
 * takes a live `MindooDB` instance, which cannot cross the bridge, so a
 * related database is named by its logical {@link databaseId} instead.
 *
 * ```typescript
 * await database.documents.query({
 *   filter: 'v.eq(v.field("type"), "invoice")',
 *   include: {
 *     customer: { databaseId: "customers", cardinality: "one", localKey: "customerId" },
 *     lines: { cardinality: "many", filter: 'v.eq(v.field("invoiceId"), v.parentDocId())' },
 *   },
 * });
 * ```
 */
export interface MindooDBAppQueryInclude {
  /**
   * The database the related documents live in, addressed by the same
   * logical id `openDatabase()` takes. Omit for the database the query
   * itself runs against. The app must be mapped to it with read access.
   */
  databaseId?: string;
  cardinality: MindooDBAppQueryIncludeCardinality;
  /**
   * Field of the PARENT document holding the related document's id —
   * sugar for `v.eq(v.docId(), v.parent("<localKey>"))`. An array value
   * joins every element.
   */
  localKey?: string;
  /**
   * Join condition, as an expression or formula source text. Exactly one
   * equality must relate the related document to the parent row
   * (`v.parentDocId()` for the parent's id, `v.parent(path)` for one of
   * its fields); any further conditions narrow the related documents.
   */
  filter?: MindooDBAppBooleanExpression | string;
  /** Projection for the related rows. Defaults to all summary fields. */
  fields?: string[];
  /** Ordering of the related rows. Only valid for `cardinality: "many"`. */
  sortBy?: MindooDBAppQuerySortKey[];
  /**
   * Maximum number of related rows per parent row. Only valid for
   * `cardinality: "many"`; the host enforces a cap.
   */
  limit?: number;
  /** Nested lookups on the related documents. */
  include?: Record<string, MindooDBAppQueryInclude>;
}

/**
 * The related documents attached to a row, keyed by include slot name: a
 * single row (or `null`) for `cardinality: "one"`, an array — possibly
 * empty, never `null` — for `"many"`.
 */
export type MindooDBAppQueryIncludeSlots = Record<
  string,
  MindooDBAppQueryRow | MindooDBAppQueryRow[] | null
>;

/**
 * One entry of {@link MindooDBAppDocumentQuery.related}: the documents
 * related to each candidate row, counted and totalled BEFORE paging, so the
 * figures can filter (`require`, `having`) and order
 * (`sortBy: [{ related }]`) the rows.
 *
 * Use it for questions about relations ("customers with an open invoice",
 * "contacts without an appointment", "projects by booked hours"); use
 * `include` to load the related rows themselves.
 *
 * ```typescript
 * await customers.documents.query({
 *   filter: 'v.eq(v.field("type"), "customer")',
 *   related: {
 *     invoices: {
 *       databaseId: "invoices",
 *       filter: 'v.and(v.eq(v.field("customerId"), v.parentDocId()), v.eq(v.field("status"), "open"))',
 *       totals: { open: { op: "sum", field: "amount" } },
 *       require: "some",
 *     },
 *   },
 *   sortBy: [{ related: "invoices", total: "open", direction: "descending" }],
 * });
 * ```
 *
 * Requires a host whose MindooDB supports `related`; older hosts
 * ignore `related`, so check that rows carry `related` before relying on it.
 */
export interface MindooDBAppQueryRelated {
  /**
   * The database of the related documents, by the logical id
   * `openDatabase()` takes. Omit for the query's own database. The app
   * must be mapped to it with read access.
   */
  databaseId?: string;
  /**
   * Shorthand join: the related document's id is the value of this field
   * of the row (or one of its elements when it is a list). Sugar for
   * `v.eq(v.docId(), v.parent("<localKey>"))`, ANDed with {@link filter}.
   */
  localKey?: string;
  /**
   * Join condition and conditions on the related documents, as an
   * expression or formula source. Exactly one equality relates a related
   * document to the row, as in an include filter (`v.parentDocId()` for
   * the row's id, `v.parent(path)` for one of its fields).
   */
  filter?: MindooDBAppBooleanExpression | string;
  /** Named totals over the related documents, as in `documents.aggregate()`. A total must not be named `count`. */
  totals?: Record<string, MindooDBAppAggregateTotal>;
  /**
   * `"some"`: keep only rows with at least one related document;
   * `"none"`: only rows without one. Omit to keep every row.
   */
  require?: "some" | "none";
  /**
   * Condition on the figures, as an expression or formula source over the
   * fields `count` and the names of {@link totals}, e.g.
   * `'v.gt(v.field("open"), 1000)'`.
   */
  having?: MindooDBAppBooleanExpression | string;
}

/** The figures of one {@link MindooDBAppDocumentQuery.related} entry for one row. */
export interface MindooDBAppQueryRelatedFigures {
  /** Related documents. */
  count: number;
  /** The requested totals; `null` when no related document had a number (`count` totals: `0`). */
  totals: Record<string, number | null>;
}

export interface MindooDBAppDocumentQuery {
  filter?: MindooDBAppBooleanExpression | string;
  /**
   * Figures about related documents per row (count and totals), computed
   * before paging so they can filter and order the rows; reported under
   * {@link MindooDBAppQueryRow.related}. At most 4 entries.
   *
   * Only documents the host has locally and can decrypt count: with
   * partial sync, `"none"` means "none visible".
   */
  related?: Record<string, MindooDBAppQueryRelated>;
  /**
   * Nested lookups, keyed by the slot name the related documents appear
   * under in {@link MindooDBAppQueryRow.includes}. Resolved for the
   * returned page only, at one scan per slot rather than one query per
   * row.
   */
  include?: Record<string, MindooDBAppQueryInclude>;
  /**
   * Full-text clause: additionally require documents to match this
   * full-text search (combined with `filter` as a logical AND). Adds a
   * relevance score per row ({@link MindooDBAppQueryRow.textScore});
   * without an explicit `sortBy`, results are ordered best score first.
   * Requires full-text indexing to be enabled for the database.
   */
  text?: MindooDBAppQueryTextClause;
  /**
   * Vector clause: only the documents nearest to a given vector, of those
   * that everything else in the query allows. Adds a
   * {@link MindooDBAppQueryRow.nearness} per row; without an explicit
   * `sortBy` the nearest come first. {@link limit}, {@link offset} and
   * {@link after} page through the documents that were found.
   *
   * Older hosts ignore the clause and return rows without `nearness`.
   */
  near?: MindooDBAppQueryNearClause;
  /**
   * Place clause: only documents in a circle or box on the map. With a point
   * (`around`) every row gets a {@link MindooDBAppQueryRow.distance}, and
   * without an explicit `sortBy` the nearest come first (a `near` clause goes
   * before).
   *
   * Older hosts ignore the clause and return rows without `distance`.
   */
  geo?: MindooDBAppQueryGeoClause;
  /**
   * Restrict the query to documents whose id matches this prefix or one of
   * these prefixes. Matching is boundary-aware: `"m_r3"` matches `m_r3` and
   * `m_r3_…`, but not `m_r30_…`, and a prefix must end at a `_` segment
   * boundary (`"m_r3_2026"` does not match `m_r3_202611_x` — list the months
   * instead). Useful when ids encode where a document belongs, e.g. chat
   * messages `m_<roomId>_<yyyymm>_<ulid>`.
   *
   * When the database's summary is scoped
   * ({@link MindooDBAppSummarySetup.idPrefixes}), the query must pass
   * prefixes inside that scope, otherwise the host rejects it. Requires a
   * host with view id-prefix support (MindooDB 0.0.96+).
   */
  idPrefix?: string | string[];
  /**
   * Order of the rows. Rows with equal sort values are ordered by document
   * id; a query without `sortBy` is ordered by document id.
   */
  sortBy?: MindooDBAppQuerySortKey[];
  /**
   * Maximum number of rows returned. The host enforces a cap; omitting the
   * limit yields the host default page size.
   */
  limit?: number;
  /**
   * Rows to skip. Every skipped row is selected again on each call, so for
   * paging through large results prefer {@link after}.
   */
  offset?: number;
  /**
   * Keyset paging: the {@link MindooDBAppQueryResult.nextCursor} of the
   * previous page. The page starts right after the last row of that page,
   * so every page costs the same however deep it is. Keep the same
   * `sortBy`; `filter`, `fields` and `limit` may change. `offset` still
   * applies, counted from the cursor.
   *
   * Requires a host with MindooDB keyset paging (`nextCursor` in results).
   * Older hosts ignore `after` and return the first page again, so check
   * that results carry `nextCursor` before relying on it.
   */
  after?: string;
  /**
   * Projection: restrict the fields returned per row. Defaults to all
   * summary fields of the matching document.
   */
  fields?: string[];
}

/** One database of {@link MindooDBAppSession.queryAcross}. */
export interface MindooDBAppQueryAcrossSource {
  /** A database the app is mapped to with the `read` capability. */
  databaseId: string;
  /** Replaces the query's `filter` for this source. */
  filter?: MindooDBAppBooleanExpression | string;
  /** Replaces the query's `idPrefix` for this source. */
  idPrefix?: string | string[];
  /** Replaces the query's `text` clause for this source. */
  text?: MindooDBAppQueryTextClause;
  /**
   * Name of the source in the rows ({@link MindooDBAppQueryRow.origin}) and
   * the last tie-breaker of the order. Must be unique. Defaults to
   * `databaseId`.
   */
  origin?: string;
}

/** A total per group of {@link MindooDBAppDocumentApi.aggregate}. */
export interface MindooDBAppAggregateTotal {
  /**
   * `sum`, `avg`, `min`, `max`: over the documents whose `field` holds a
   * number (others are left out; `avg` divides by their count). `count`:
   * documents whose `field` has a value (not missing, null or "").
   */
  op: "sum" | "avg" | "min" | "max" | "count";
  field: string;
}

/**
 * Request of {@link MindooDBAppDocumentApi.aggregate}: the matching
 * documents grouped by the values of `groupBy`, like SQL `GROUP BY`.
 */
export interface MindooDBAppAggregateRequest {
  /** Which documents count, as in {@link MindooDBAppDocumentQuery.filter}. */
  filter?: MindooDBAppBooleanExpression | string;
  /** Full-text restriction, as in {@link MindooDBAppDocumentQuery.text}. */
  text?: MindooDBAppQueryTextClause;
  /** Id-prefix restriction, as in {@link MindooDBAppDocumentQuery.idPrefix}. */
  idPrefix?: string | string[];
  /**
   * Summary fields to group by (one or more). A list value puts the
   * document into one group per distinct element (an empty list into
   * none); a missing or null value groups under `null`. `1`, `"1"` and
   * `true` are different groups.
   */
  groupBy: string[];
  /** Named totals computed per group. */
  totals?: Record<string, MindooDBAppAggregateTotal>;
  /** Order of the groups: by key (default) or by document count. */
  orderBy?: "key" | "count";
  direction?: "ascending" | "descending";
  /** At most this many groups (after ordering). The host caps it. */
  limit?: number;
}

/** One group of {@link MindooDBAppDocumentApi.aggregate}. */
export interface MindooDBAppAggregateGroup {
  /** The group's values, one per `groupBy` field. */
  key: unknown[];
  /** Number of documents in the group. */
  count: number;
  /** The requested totals; `null` when no document of the group had a number. */
  totals: Record<string, number | null>;
}

export interface MindooDBAppAggregateResult {
  groups: MindooDBAppAggregateGroup[];
  /** Number of matching documents (each counted once, whatever its groups). */
  total: number;
  coverage: MindooDBAppQueryCoverage;
}

/** One result row of a summary-backed document query. */
export interface MindooDBAppQueryRow<
  TIncludes extends MindooDBAppQueryIncludeSlots = MindooDBAppQueryIncludeSlots,
> {
  docId: string;
  fields: Record<string, unknown>;
  lastModified: number;
  /**
   * Relevance score of the query's `text` clause (higher = better match).
   * Only present when the query had a `text` clause.
   */
  textScore?: number;
  /**
   * How near the document is to the vector of the query's `near` clause: 1
   * for the same direction, 0 for nothing in common, down to -1. Only present
   * when the query had a `near` clause.
   */
  nearness?: number;
  /**
   * Meters between the document's place and the point of the query's `geo`
   * clause. Only present when the query had one with `around`.
   */
  distance?: number;
  /**
   * The source of the row in {@link MindooDBAppSession.queryAcross} (its
   * `origin`). Absent in single-database queries.
   */
  origin?: string;
  /**
   * Related documents fetched through the query's `include` clause, keyed
   * by slot name. Absent when the query carried no `include`, so results
   * of plain queries keep exactly the shape they always had.
   *
   * Included rows are ordinary rows, so a nested lookup reads as
   * `row.includes.customer.includes.address`.
   */
  includes?: TIncludes;
  /**
   * Figures of the query's `related` entries, keyed by entry name. Absent
   * when the query had no `related`.
   */
  related?: Record<string, MindooDBAppQueryRelatedFigures>;
}

/**
 * Which data answered the query: `"full"` when the summary buffer is
 * complete, `"rebuilding"` while a backfill is still running (results may
 * be incomplete), `"full-scan"` when documents were materialized.
 */
export type MindooDBAppQueryCoverage = "full" | "rebuilding" | "full-scan";

/**
 * Result of a summary-backed document query.
 *
 * Slot types of an `include` clause are not inferred from the query
 * object; callers who want them pass them explicitly:
 *
 * ```typescript
 * const result = await database.documents.query<{
 *   customer: MindooDBAppQueryRow | null;
 *   lines: MindooDBAppQueryRow[];
 * }>({ ... });
 * result.rows[0]?.includes?.lines[0]?.fields.amount;
 * ```
 */
export interface MindooDBAppQueryResult<
  TIncludes extends MindooDBAppQueryIncludeSlots = MindooDBAppQueryIncludeSlots,
> {
  rows: MindooDBAppQueryRow<TIncludes>[];
  /** Number of matching documents before `after`/`offset`/`limit` were applied. */
  total: number;
  coverage: MindooDBAppQueryCoverage;
  /**
   * Opaque cursor for the next page: pass it as
   * {@link MindooDBAppDocumentQuery.after}. Present when more rows follow
   * this page.
   *
   * ```typescript
   * let page = await database.documents.query({ sortBy, limit: 500 });
   * while (page.nextCursor) {
   *   page = await database.documents.query({ sortBy, limit: 500, after: page.nextCursor });
   * }
   * ```
   */
  nextCursor?: string;
}

/**
 * Handle returned by `documents.liveQuery()`. Dispose it when the UI that
 * consumes the results goes away — live subscriptions otherwise stay
 * active until the app disconnects.
 */
export interface MindooDBAppLiveQuerySubscription {
  /**
   * Force a re-evaluation now. The new result is delivered through the
   * subscription's `onResult` callback even when nothing changed.
   */
  refresh(): Promise<void>;
  /** Stop the subscription; no further `onResult` calls occur afterwards. */
  dispose(): Promise<void>;
}

/** Document operations exposed by an opened database handle. */
export interface MindooDBAppDocumentApi {
  /**
   * Run an ad-hoc query against the database's document summary buffer:
   * declarative filter, full-text `text` clause, dynamic sorting, paging,
   * and field projection — without materializing documents on the host.
   *
   * Requires the summary buffer to cover all referenced fields; queries
   * that need encrypted or uncovered fields are rejected with a
   * `query-not-supported` error. A `text` clause requires full-text
   * indexing to be enabled for the database, otherwise the query is
   * rejected with `fulltext-not-enabled`.
   *
   * An `include` clause additionally fetches related documents, from this
   * or another mapped database; pass the slot types as `TIncludes` to
   * type `row.includes`.
   */
  query<TIncludes extends MindooDBAppQueryIncludeSlots = MindooDBAppQueryIncludeSlots>(
    query?: MindooDBAppDocumentQuery,
  ): Promise<MindooDBAppQueryResult<TIncludes>>;
  /**
   * Live variant of {@link query}: delivers the initial result, then keeps
   * watching the database and calls `onResult` again whenever the result
   * actually changed (membership, order, or row content). Updates are
   * coalesced on the host, so bursts of writes produce a single push.
   *
   * With an `include` clause the subscription also watches every related
   * database, so a change to a joined document pushes a new result too.
   */
  liveQuery<TIncludes extends MindooDBAppQueryIncludeSlots = MindooDBAppQueryIncludeSlots>(
    query: MindooDBAppDocumentQuery,
    onResult: (result: MindooDBAppQueryResult<TIncludes>) => void,
  ): Promise<MindooDBAppLiveQuerySubscription>;
  /**
   * Facets and totals per group of the matching documents, like SQL
   * `GROUP BY`, answered from the summary buffer on the host (no view to
   * build): document counts per status, revenue per region, filter bars
   * with counts. Filters, `text` and `idPrefix` work as in {@link query},
   * with the same coverage rules (`query-not-supported`,
   * `fulltext-not-enabled`).
   *
   * Requires a host with MindooDB `db.aggregate()` support; older hosts
   * reject the call with `unsupported`.
   */
  aggregate(request: MindooDBAppAggregateRequest): Promise<MindooDBAppAggregateResult>;
  /**
   * Page through the database's changefeed. Pass the returned `nextCursor`
   * back in to resume — this is the primitive for incremental sync and
   * app-side derived indexes (use `status: "all"` there so deletions are
   * visible). For plain "find matching documents" use cases prefer
   * {@link query}. Requires the `read` capability.
   */
  list(
    query?: MindooDBAppDocumentListQuery,
  ): Promise<MindooDBAppDocumentListResult>;
  /**
   * Documents present in this database that the current user cannot decrypt
   * (not a recipient, or missing `decryptionKeyId`). They do not appear in
   * {@link list} or {@link get}. Each row is store-metadata only: id,
   * origin timestamp, key id, and the author's directory label when known.
   * Requires the `read` capability.
   */
  listInaccessible(
    query?: MindooDBAppInaccessibleDocumentListQuery,
  ): Promise<MindooDBAppInaccessibleDocumentListResult>;
  /**
   * The database's latest changefeed cursor without loading any documents.
   * Useful as a baseline checkpoint before starting an incremental
   * {@link list} loop. Requires the `read` capability.
   */
  getHeadCursor(): Promise<MindooDBAppDocumentHeadCursorResult>;
  /**
   * Load a single document by id, including its current Automerge `heads`
   * (needed as `baseHeads` for granular text/rich-text/JSON patches) and
   * attachment metadata. Resolves to `null` when the document does not
   * exist or is deleted. Requires the `read` capability.
   */
  get(docId: string): Promise<MindooDBAppDocument | null>;
  /**
   * Read the rich-text spans of an Automerge rich-text field at `path`,
   * plus the heads they were read at. Pass `options.revisionId` (from
   * {@link listHistory}) for a read-only historical snapshot. Feed the
   * result into `createMindooDBRichTextHandle` or diff against it before
   * writing back via `update({ richText: [...] })`.
   */
  getRichText(
    docId: string,
    path: Array<string | number>,
    options?: MindooDBAppRichTextGetOptions,
  ): Promise<MindooDBAppRichTextSnapshot>;
  /**
   * Create stable cursors for character positions in the text field at
   * `path`. A cursor identifies a character rather than an index, so it keeps
   * pointing at the same spot while other users insert or delete text before
   * it. A cursor names the character at its index: anchor a range on its first
   * and last character and add 1 to the resolved end. Store cursors in the
   * document (preferably as `MindooDBAppValue.atomic()`)
   * to anchor comments, highlights or bookmarks, and turn them back into
   * indexes with {@link resolveTextCursors}. The field must be collaborative
   * text (a string written with `set`/text patches, or rich text).
   * Requires the `read` capability.
   */
  getTextCursors(
    docId: string,
    path: Array<string | number>,
    positions: MindooDBAppTextCursorPosition[],
    options?: MindooDBAppTextCursorOptions,
  ): Promise<MindooDBAppTextCursorsResult>;
  /**
   * Resolve cursors from {@link getTextCursors} to current character indexes
   * (or, with `options.heads` / `options.revisionId`, to indexes in that
   * version). A cursor whose character was deleted resolves to where the
   * character used to be. Requires the `read` capability.
   */
  resolveTextCursors(
    docId: string,
    path: Array<string | number>,
    cursors: string[],
    options?: Omit<MindooDBAppTextCursorOptions, "move">,
  ): Promise<MindooDBAppTextCursorPositionsResult>;
  /**
   * Export the full internal Automerge document as binary.
   *
   * **Discouraged** — prefer `getRichText`, `get`, and `documents.update` (`set`,
   * `unset`, `text`, `richText`, `json`) unless those APIs cannot express your
   * edits. Added for TeamEdit Word/.docx (local Automerge replica + binary flush).
   */
  getAutomergeSnapshot(
    docId: string,
    options?: MindooDBAppAutomergeGetOptions,
  ): Promise<MindooDBAppAutomergeSnapshot>;
  /**
   * Merge raw Automerge change bytes into the canonical document on Haven.
   *
   * Include `replicaHeads` to receive incremental `changesSince` in the response.
   * Word chunk journals use {@link applyAutomergeChangesBatch} so one save can
   * write several small documents. Prefer `documents.update` when a JSON patch
   * already expresses the edit.
   */
  applyAutomergeChanges(
    docId: string,
    patch: MindooDBAppAutomergeChangesPatch,
  ): Promise<MindooDBAppAutomergePatchResult>;
  /**
   * Merge Automerge change bytes for several documents in one call.
   *
   * Supported path for Word chunk journals: each chunk is its own document,
   * and a save sends only the chunks that changed. Hosts without this method
   * are served by sequential {@link applyAutomergeChanges} calls.
   */
  applyAutomergeChangesBatch(
    items: Array<{ docId: string; patch: MindooDBAppAutomergeChangesPatch }>,
  ): Promise<MindooDBAppAutomergePatchResult[]>;
  /**
   * Create a new document from `input.set` (or return the existing one
   * when a caller-provided `input.id` already exists — idempotent create,
   * see {@link MindooDBAppCreateDocumentInput}). Requires the `create`
   * capability; the database's write access policy is enforced on the host
   * and violations reject with an access error. Use {@link canCreate} to
   * predict the outcome without writing.
   */
  create(input: MindooDBAppCreateDocumentInput): Promise<MindooDBAppDocument>;
  /**
   * Bulk-create documents in one host round trip.
   *
   * The host persists the whole batch in a single append-only store write and
   * runs one sync pass, which is dramatically faster than per-document
   * `create()` calls for large imports. The response is deliberately lean —
   * only the created document ids, in input order — so no per-document
   * projection work is performed. Use `get()` afterwards when full documents
   * are needed.
   *
   * On hosts that do not support the bulk RPC yet, the client transparently
   * falls back to sequential `create()` calls.
   */
  createMany(
    inputs: MindooDBAppCreateDocumentInput[],
  ): Promise<{ ids: string[] }>;
  /**
   * Apply a sparse patch to an existing document and return the updated
   * state. `set`/`unset` address top-level fields; `json`, `text`,
   * `richText`, and `richTextSteps` apply granular collaborative edits at
   * any path and are merged on the host using the patch's `baseHeads`, so
   * concurrent edits from other replicas converge instead of overwriting
   * each other. Requires the `update` capability.
   */
  update(
    docId: string,
    patch: MindooDBAppUpdateDocumentInput,
  ): Promise<MindooDBAppDocument>;
  /**
   * Update many documents in one host round trip, much faster than one
   * {@link update} after the other. Every document gets the same revision as
   * with `update()`; documents that are missing, deleted or not readable are
   * skipped and reported. Repeated ids are applied in the given order.
   * Requires the `update` capability; the write access policy is checked for
   * every document.
   *
   * The host writes in parts (up to 200 documents or 4 MiB). When a part
   * fails, nothing of it is written, earlier parts stay, and the call rejects;
   * the error's `message` says how many documents are changed. Repeating the
   * call is safe for patches that set values.
   *
   * On hosts that do not support the bulk RPC yet, the client falls back to
   * sequential `update()` calls, which stop at the first error.
   */
  updateMany(updates: MindooDBAppDocumentUpdate[]): Promise<MindooDBAppUpdateManyResult>;
  /**
   * Add readers to a document created with {@link MindooDBAppCreateDocumentInput.recipients}.
   * One key wrap per new user, no rotation — new readers can decrypt the
   * whole history. The launching user is already on the list and does not
   * need to be passed. Requires the `update` capability.
   *
   * With `history: "none"` the key rotates first and the new readers only get
   * the new generation: nothing written before they were added is readable
   * for them (for a group document: none of the older documents that use its
   * key). Their entry in `_encryptFor` then carries `historyFrom`; hand them
   * the history later with {@link revealHistory}.
   */
  addRecipients(
    docId: string,
    recipients: string[],
    options?: MindooDBAppAddRecipientsOptions,
  ): Promise<MindooDBAppDocument>;
  /**
   * Give readers that were added with `history: "none"` the older key
   * generations after all, so they read the history as far back as the caller
   * holds it. No rotation. Cannot be taken back
   * for what was already received. Requires the `update` capability.
   */
  revealHistory(
    docId: string,
    recipients: string[],
  ): Promise<MindooDBAppDocument>;
  /**
   * Drop readers from a sealed document. Rotates the document key so
   * removed readers keep what they already have and cannot read later
   * changes. Do not write `_encryptFor` via {@link update}. Requires the
   * `update` capability.
   */
  removeRecipients(
    docId: string,
    recipients: string[],
  ): Promise<MindooDBAppDocument>;
  /**
   * Replace the extra-recipient list of a sealed document. Diffs against
   * the current set (additions wrap, removals rotate). The launching user
   * stays on the list unless {@link MindooDBAppRecipientOptions.includeSelf}
   * is `false`. Requires the `update` capability.
   */
  setRecipients(
    docId: string,
    recipients: string[],
    options?: MindooDBAppRecipientOptions,
  ): Promise<MindooDBAppDocument>;
  /**
   * Create a deposit key for a key group document of this database (a document created
   * with {@link MindooDBAppCreateDocumentInput.recipients}): a key pair whose public half
   * someone who may only deposit seals deliveries to, and whose private half only the
   * group's members open. The caller must be a member. Rotating means creating another;
   * older ones stay readable. Requires the `create` capability. Optional: a host before
   * SDK 0.4.4 does not offer it.
   */
  createDepositKey?(groupDocId: string): Promise<MindooDBAppDepositKey>;
  /**
   * The deposit keys of this database the user can read, newest first; only those of
   * `groupDocId` when given. Optional like {@link createDepositKey}.
   */
  listDepositKeys?(groupDocId?: string): Promise<MindooDBAppDepositKey[]>;
  /**
   * Mark a document as deleted by writing a lifecycle tombstone. The
   * append-only history keeps the document body, so {@link undelete} can
   * restore it and {@link listHistory} still shows past revisions. To
   * record a deletion reason, `update` a reason field first, then delete.
   * Requires the `delete` capability.
   */
  delete(docId: string): Promise<{ ok: true }>;
  /**
   * Bulk-delete documents in one host round trip.
   *
   * The host persists all delete markers in a single append-only store write
   * and runs one sync pass. Missing or already-deleted documents are skipped
   * (idempotent bulk semantics for destructive re-imports).
   *
   * On hosts that do not support the bulk RPC yet, the client transparently
   * falls back to sequential `delete()` calls.
   */
  deleteMany(docIds: string[]): Promise<{ ok: true }>;
  /**
   * Make the latest state of a deleted document live again (the inverse of
   * {@link delete}). Requires the `delete` capability.
   */
  undelete(docId: string): Promise<{ ok: true }>;
  /**
   * Bring many deleted documents back in one host round trip, much faster than
   * one {@link undelete} after the other. Written in parts and reported like
   * {@link updateMany}: `changed` lists the documents that are back, `skipped`
   * those that are missing, purged, not deleted or not readable. The write
   * access policy is checked for every document. Repeating the call is safe.
   *
   * On hosts that do not support the bulk RPC yet, the client falls back to
   * sequential `undelete()` calls, which stop at the first error.
   */
  undeleteMany(docIds: string[]): Promise<MindooDBAppUpdateManyResult>;
  /**
   * Hard-delete documents for good: their whole history, attachments
   * included, on every device and on the server. Only for documents that are
   * already deleted ({@link delete} them first) and only in a personal
   * database of the user: one whose id starts with a prefix the tenant treats
   * as personal (the built-in `mmail_`, `mcal_`, `mcon_`, `mbusy_`, … or a
   * prefix the tenant's MindooDB policy adds with `personalDatabasePrefixes`).
   * The user needs no admin rights.
   *
   * MindooDB writes a purge request into the database; the server accepts it
   * from the owner (or a service or delegate with access) and only for
   * deleted documents, and every replica removes the documents when it next
   * pulls the accepted request. Until then they stay deleted, so nothing is
   * lost should the server refuse it.
   *
   * Fails with error `not-personal-database` in any other database and with
   * `not-deleted` when a document is not deleted. Requires the `delete`
   * capability. A host before SDK 0.4.8 answers `method-not-found`.
   *
   * @returns The id of the purge request document.
   */
  requestPurge(docIds: string[]): Promise<{ ok: true; requestId: string }>;
  /**
   * Predict whether `create` would be allowed, without writing anything. Useful
   * for disabling a "New" action and surfacing `decision.reason` up front.
   */
  canCreate(input?: {
    decryptionKeyId?: string;
    groupKeyDocId?: string;
    recipients?: string[];
    recipientOptions?: MindooDBAppRecipientOptions;
  }): Promise<MindooDBAppAccessDecision>;
  /**
   * Predict whether `update` would be allowed for the given document, without
   * writing. The current document state is used as the candidate edit, so this
   * gates baseline (Tier 1) policy; content-dependent (Tier 2) rules are still
   * enforced on the actual `update`.
   */
  canChange(docId: string): Promise<MindooDBAppAccessDecision>;
  /** Predict whether `delete` would be allowed for the given document. */
  canDelete(docId: string): Promise<MindooDBAppAccessDecision>;
  /** Predict whether `undelete` would be allowed for the given document. */
  canUndelete(docId: string): Promise<MindooDBAppAccessDecision>;
  /**
   * The effective default document key id used when `create` is called without
   * an explicit `decryptionKeyId`. Resolves the database/tenant policy default
   * and falls back to `"default"`.
   */
  getDefaultCreateKeyId(): Promise<string>;
  /**
   * Shared document keys this user can create with in this database, plus
   * which one {@link getDefaultCreateKeyId} would pick. Use this to populate a
   * "New document" key picker. Requires the `create` capability.
   */
  listCreateKeys(): Promise<MindooDBAppCreateKeyInfo[]>;
  /**
   * List the document's revision timeline (newest first), including author
   * identity metadata and the stable `revisionId` per entry. Entries are
   * metadata-only — document bodies are not included; load a revision with
   * {@link getAtRevision} or {@link getAtTimestamp}. Requires the `history`
   * capability.
   */
  listHistory(docId: string): Promise<MindooDBAppDocumentHistoryEntry[]>;
  /**
   * Read-only snapshot of the document as it existed at an epoch-millisecond
   * timestamp. Prefer {@link getAtRevision} with a `revisionId` from
   * {@link listHistory} when you need an exact revision — timestamps can be
   * ambiguous around concurrent edits. Requires the `history` capability.
   */
  getAtTimestamp(
    docId: string,
    timestamp: number,
  ): Promise<MindooDBAppHistoricalDocument>;
  /**
   * Read-only snapshot of the document at an exact revision. `revisionId`
   * values come from {@link listHistory} and are stable, DAG-backed
   * identifiers — the preferred way to load historical states and the value
   * to pass to historical attachment APIs. Requires the `history`
   * capability.
   *
   * Pass `{ phase: "before" }` to read the state the revision was written
   * against instead of the state it produced, which is how you show what one
   * revision changed. See {@link MindooDBAppRevisionPhase}.
   */
  getAtRevision(
    docId: string,
    revisionId: MindooDBAppDocumentRevisionId,
    options?: { phase?: MindooDBAppRevisionPhase },
  ): Promise<MindooDBAppHistoricalDocument>;
  /**
   * Read-only snapshot of the document as it stood at a set of concurrent
   * revisions: the merge of those heads, with nothing that came after them.
   *
   * Use it to reconstruct a specific point in the change graph rather than in
   * the timeline — for example, pass a revision's
   * {@link MindooDBAppDocumentHistoryEntry.dependencyIds} to see exactly the
   * document its author was editing. An empty or unresolvable head list means
   * there was no document yet and reports a `missing` snapshot. Requires the
   * `history` capability.
   */
  getAtHeads(
    docId: string,
    headIds: MindooDBAppDocumentRevisionId[],
  ): Promise<MindooDBAppHistoricalDocument>;
  /**
   * Read-only snapshot of exactly the state a {@link MindooDBAppDocumentVersion}
   * names — with none of the changes made after it or in parallel to it, even
   * ones that reached this device later. A version this device cannot resolve
   * reports a `missing` snapshot. Requires the `history` capability.
   */
  getAtVersion(
    docId: string,
    version: MindooDBAppDocumentVersion,
  ): Promise<MindooDBAppHistoricalDocument>;
  /**
   * How version `a` relates to version `b`; `b` defaults to the document's
   * current version. Against the current version, an approval of `a` still
   * holds when the result is `equal`; `before` means the document changed
   * since — on top of `a` or in parallel to it, which
   * {@link changesSince} tells apart. See {@link MindooDBAppVersionRelation}.
   * Requires the `history` capability.
   */
  compareVersions(
    docId: string,
    a: MindooDBAppDocumentVersion,
    b?: MindooDBAppDocumentVersion,
  ): Promise<MindooDBAppVersionRelation>;
  /**
   * The changes in the current document that `version` lacks: who made them,
   * when (author clock and witness time), and whether they were made on top
   * of `version` or in parallel to it. Pass `{ details: true }` for the fields
   * each change touched and its AI-agent mark — that decrypts every change,
   * so ask for it when showing them, not for a yes/no check. Requires the
   * `history` capability.
   */
  changesSince(
    docId: string,
    version: MindooDBAppDocumentVersion,
    options?: { details?: boolean },
  ): Promise<MindooDBAppVersionChanges>;
  /**
   * The signatures and witness receipts behind a document's revisions —
   * everything {@link listHistory} leaves out because a timeline UI does not
   * need it and an audit cannot do without it.
   *
   * Pass `revisionIds` to fetch only the revisions being sealed; omit it for
   * the whole document. Requires the `history` capability.
   */
  listVerification(
    docId: string,
    revisionIds?: MindooDBAppDocumentRevisionId[],
  ): Promise<MindooDBAppRevisionVerification[]>;
}

/**
 * Signing with the launching user's MindooDB identity key.
 *
 * The app never touches the key, and never signs silently: every call opens a
 * Haven dialog showing what is about to be signed. Requires the `sign`
 * capability, which only grants the *right to ask*.
 */
export interface MindooDBAppIdentityApi {
  /**
   * Ask the user to sign `input.statement` under `input.domain`.
   *
   * Resolves with `ok: false` when the user declines or when the preview SVG
   * does not match the `renderDigest` inside the statement — neither is an
   * error, and both should leave the app's UI intact.
   */
  signStatement(
    input: MindooDBAppSignStatementInput,
  ): Promise<MindooDBAppSignStatementResult>;
}

/** RFC 3161 timestamps over app-supplied digests. */
export interface MindooDBAppTimestampApi {
  /**
   * Obtain a timestamp token. Haven calls a browser-reachable TSA directly
   * where it can, and otherwise proxies through the tenant's server; the
   * returned `transport` says which happened.
   *
   * A token proves the digest existed *no later than* `genTime`. It cannot
   * prove a lower bound, and no amount of UI wording should imply otherwise.
   * Requires the `timestamps` capability.
   */
  rfc3161(
    input: MindooDBAppTimestampInput,
  ): Promise<MindooDBAppTimestampResult>;
  /** Providers this host can currently reach, best first. */
  listProviders(): Promise<MindooDBAppTimestampProvider[]>;
}

/** A shared document key the launching user can create with. */
export interface MindooDBAppCreateKeyInfo {
  /** Key id as stored on the document (`"default"`, `"$publicinfos"`, …). */
  keyId: string;
  /** True when this is the database/tenant default for new documents. */
  isDefault: boolean;
}

/** Read-only lookups against the tenant's user directory. */
export interface MindooDBAppDirectoryApi {
  /**
   * Resolve the directory's claims about specific signing keys.
   *
   * Only the keys asked for are returned, and unknown keys come back with
   * `status: "unknown"` rather than being dropped — an evidence excerpt should
   * name the keys it could not resolve. Requires the `directory` capability.
   */
  excerpt(publicKeys: string[]): Promise<MindooDBAppDirectoryEntry[]>;
  /**
   * Active directory usernames in this tenant, for recipient pickers.
   * Requires the `directory` capability.
   *
   * Without options: every username. With options: one page, filtered by a
   * case-insensitive `query` and continued with `nextCursor` — use this for large
   * directories. Hosts without paging support return the full list; the SDK then
   * filters and pages it on the client, so the paged form works everywhere.
   */
  listUsers(): Promise<string[]>;
  listUsers(options: MindooDBAppListUsersOptions): Promise<MindooDBAppListUsersPage>;
  /**
   * First and last name (and display name) of directory users, as a tenant
   * admin entered them under "Manage user" in Haven. Only these name fields
   * are shared, never address or phone. One entry per username asked for, in
   * that order; fields nobody entered are left out, so fall back to the common
   * name of the username (`abbreviateCanonicalName(username).split("/")[0]`).
   * Hosts that do not know the call (older Haven) give the usernames alone.
   * Requires the `directory` capability; at most 200 usernames per call.
   */
  lookupUsers(usernames: string[]): Promise<MindooDBAppDirectoryPerson[]>;
  /**
   * People whose username, first, last or display name matches `query`, with
   * their names: one call per keystroke of a recipient typeahead. Every word of
   * the query must occur (case-insensitive); words that start a name part rank
   * first, so "kar leh" finds `CN=kl/O=Mindoo` when the admin entered the name
   * Karsten Lehmann. Active users only, best matches first, at most `limit`
   * (default 20, at most 100). An empty query finds nobody.
   *
   * Hosts that do not know the call (older Haven) search the usernames only:
   * the SDK then combines `listUsers({ query })` and `lookupUsers` and ranks
   * the result the same way. Requires the `directory` capability.
   */
  searchUsers(options: MindooDBAppSearchUsersOptions): Promise<MindooDBAppDirectoryPerson[]>;
  /**
   * The MindooMail gateways of the tenant: from the configuration documents a
   * tenant admin keeps in the directory (`mmailgw_<gatewayGrantDocId>`, form
   * "mindoomail", type "gatewayconfig"; see mindoomail-gateway
   * docs/config-and-outbox.md). Each names the gateway's username (seal
   * outgoing internet mail to it), the domains it serves and the current
   * user's own addresses there; other members' addresses come from
   * {@link mailAddressesFor}. Empty when the tenant has no gateway, and on
   * hosts that do not know the call. Requires the `directory` capability.
   */
  mailGateways(): Promise<MindooDBAppMailGateway[]>;
  /**
   * Internet addresses of members the app already knows (e.g. picked
   * recipients), from the same gateway configurations as {@link mailGateways}
   * and with the same rules. One entry per username asked for, in that order;
   * `addresses` is empty for someone no gateway lists, and for everyone on
   * hosts that do not know the call. Requires the `directory` capability; at
   * most 200 usernames per call.
   */
  mailAddressesFor(usernames: string[]): Promise<MindooDBAppMailAddresses[]>;
}

/**
 * When colleagues are busy, for a scheduling assistant: times only, never what
 * the appointments are. Each member's Haven publishes them into a small
 * personal database (`mbusy_<grantDocId>`) that the other members may read.
 */
export interface MindooDBAppCalendarApi {
  /**
   * Busy times of members between `from` and `to`. One entry per username
   * asked for, in that order; `busy` is sorted, merged and clipped to
   * `[from, to]`. `state` says whether the times can be trusted: `"ok"` (free
   * where `busy` has nothing), `"unpublished"` (the person switched publishing
   * off) or `"unknown"` (never published, not a member, or the tenant's policy
   * does not let you read it). `computedAt` is when the person's device last
   * computed them; show its age when it is old.
   *
   * At most 50 people and 14 weeks per call (else a `RangeError`). Hosts that
   * do not know the call (older Haven) answer `"unknown"` for everyone.
   * Requires the `freebusy` capability.
   */
  freeBusy(request: MindooDBAppFreeBusyRequest): Promise<MindooDBAppFreeBusyResult[]>;
  /**
   * Colleagues' calendars as each of them shares them with the user: at
   * `"business"` their business appointments, at `"all"` also private ones
   * (title, time, place, status; never description or attendees). Whatever a
   * person does not share with the user in detail is in `busy` (busy times not
   * covered by `events`), at `"busy"` that is all there is, at `"none"`
   * nothing. One entry per username asked for, in that order.
   *
   * At most 20 people and 14 weeks per call (else a `RangeError`). Hosts that
   * do not know the call (older Haven) answer `level: "none"`, `"unknown"`.
   * Requires the `calendarshare` capability.
   */
  colleagueEvents(request: MindooDBAppFreeBusyRequest): Promise<MindooDBAppColleagueCalendar[]>;
  /**
   * The members who share more than free/busy with the user, to offer their
   * calendars without a search. Older hosts answer `[]`.
   * Requires the `calendarshare` capability.
   */
  sharedCalendars(): Promise<MindooDBAppSharedCalendar[]>;
}

/** One of a person's three mail databases (mindoomail-format layout 2). */
export type MindooDBAppMailboxKind = "mail" | "calendar" | "contacts";

/** What a delegate may do in one of the databases: sync and read, or also write. */
export type MindooDBAppDelegationRight = "read" | "edit";

/** The own group documents, from {@link MindooDBAppMailApi.groups}. */
export interface MindooDBAppMailboxGroups {
  /** False when the host's MindooDB has no group keys yet; the app then keeps per-document sealing. */
  supported: boolean;
  /** The user's grant id: the `<id>` of `mmail_<id>`, `mcal_<id>`, `mcon_<id>`. */
  grantDocId?: string;
  /** Per account id: the group document id per kind, for `groupKeyDocId` when creating documents. */
  accounts?: Record<string, Record<MindooDBAppMailboxKind, string>>;
}

/** One delegate of the user, from {@link MindooDBAppMailApi.delegations}. */
export interface MindooDBAppMailDelegation {
  grant: string;
  /** Null when the name could not be resolved (grant without devices). */
  username: string | null;
  /** Right per database prefix as the server enforces it: `mmail_`, `mcal_`, `mcon_` ("read"/"edit"), `mmailout_` ("send"). */
  rights: Record<string, string>;
  /** Per account: the delegate's right per kind (they can decrypt those). */
  accounts: Record<string, Partial<Record<MindooDBAppMailboxKind, MindooDBAppDelegationRight>>>;
}

/** What someone shared with the user, from {@link MindooDBAppMailApi.sharedWithMe}. */
export interface MindooDBAppMailSharedWithMe {
  /** The owner's grant: open their databases as family members `mmail_${id}`, `mcal_${id}`, `mcon_${id}`. */
  ownerGrant: string;
  owner: string | null;
  rights: Record<string, string>;
}

/**
 * A team mailbox the user is a member of, from {@link MindooDBAppMailApi.teams}:
 * one shared mailbox (`tmail_${mailboxId}`) and calendar (`tcal_${mailboxId}`)
 * for the members of a directory group.
 */
export interface MindooDBAppTeamMailbox {
  /** Open the databases as family members `tmail_${mailboxId}` and `tcal_${mailboxId}`. */
  mailboxId: string;
  /** The directory group (members join and leave with it). */
  groupName: string;
  /** The team's mail address; members may send with it as From. Null without one. */
  address: string | null;
  /** Key documents: encrypt the team's documents with `groupKeyDocId` = these ids. */
  groups: { mail: string; calendar: string };
  /** Set when the host could not bring the team's keys up to date this time (offline, refused). */
  error?: string;
}

export interface MindooDBAppSetDelegationRequest {
  username: string;
  accountId: string;
  /** Per kind: a right, or null to take it away; kinds left out stay. */
  rights: Partial<Record<MindooDBAppMailboxKind, MindooDBAppDelegationRight | null>>;
  /** Send on the user's behalf through their outbox. Left out: unchanged. */
  send?: boolean;
  /** For kinds newly given: whether the delegate also reads what is already there (default "all"). */
  history?: "all" | "none";
}

/**
 * Group keys and delegation of the user's mailbox, calendar and contacts
 * (mindoodb docs/accesscontrol.md §6.11 "Delegation", mindoomail-format
 * layout 2). Haven does the key work: group membership (who can decrypt), the
 * deposit keys for deliveries, and the record the server enforces (who may sync).
 * Older hosts answer `groups()` with `supported: false` and the rest with `[]`.
 */
export interface MindooDBAppMailApi {
  /** Ensures and returns the user's group documents for these accounts (the Mindoo Mail account always). */
  groups(accounts?: string[]): Promise<MindooDBAppMailboxGroups>;
  /** Who the user delegated what to. */
  delegations(): Promise<MindooDBAppMailDelegation[]>;
  /** Give, change or take away a delegate's rights for one account. */
  setDelegation(request: MindooDBAppSetDelegationRequest): Promise<void>;
  /** Whose mailbox, calendar or contacts the user may open. */
  sharedWithMe(): Promise<MindooDBAppMailSharedWithMe[]>;
  /**
   * The team mailboxes the user is a member of. The host first brings each
   * team's key documents in line with its group (members added or removed).
   * Older hosts answer `[]`.
   */
  teams(): Promise<MindooDBAppTeamMailbox[]>;

  /**
   * Secured links (requires the `securelinks` capability): send a message to
   * someone outside the tenant behind a link and a secret, or ask them for
   * files. Haven issues the guest tickets (mindoodb docs/accesscontrol.md
   * §6.14), keeps their keys and builds the link; the app only gets the link
   * and the secret to pass on. Whether the tenant allows it at all:
   * {@link secureLinkPolicy}.
   */
  secureLinkPolicy(): Promise<MindooDBAppSecureLinkPolicy>;
  /**
   * Put a composed message (with attachments) behind a link. The guest reads it
   * on the haven-ext page after entering the secret and can answer through
   * the link (unless `allowReply: false`); answers arrive in the account's inbox.
   */
  createSecureMessage(input: MindooDBAppSecureMessageInput): Promise<MindooDBAppSecureLinkCreated>;
  /** A link through which someone sends files and a message into the account's inbox. */
  requestFiles(input: MindooDBAppRequestFilesInput): Promise<MindooDBAppSecureLinkCreated>;
  /** The user's links, newest first, with what the server reports (sign-ins, deliveries, lock). */
  secureLinks(): Promise<MindooDBAppSecureLink[]>;
  /** Withdraw a link (and its reply link): the guest can no longer use it. */
  revokeSecureLink(id: string): Promise<void>;
  /** A new secret for a link, e.g. after it was locked for wrong attempts; answers the new secret. */
  setSecureLinkSecret(id: string, secret: MindooDBAppSecureLinkSecret): Promise<{ secret: string }>;
}

/**
 * How a guest proves to be the intended person (the "PIN"): Haven checks it on
 * the server, and five wrong attempts lock the link.
 *
 * - `generated`: Haven makes a 6-character PIN, for passing on by SMS or phone.
 * - `shared`: something both know, e.g. a date of birth or a customer number;
 *   `hint` tells the guest what to enter. Pass dates as `YYYY-MM-DD` (from a
 *   date picker): the guest page asks for a date in the same form.
 * - `password`: a free text the user chooses.
 *
 * Case and spaces do not matter.
 */
export interface MindooDBAppSecureLinkSecret {
  kind: "generated" | "shared" | "password";
  /** `shared` and `password`: the value. Ignored for `generated`. */
  value?: string;
  /** Shown to the guest before they enter it ("Your date of birth"). */
  hint?: string;
  /** `date`: the value is `YYYY-MM-DD` and the guest page asks with a date picker. */
  format?: "text" | "date";
}

/** `once`: one sign-in (read) or one delivery (files); `multi`: several. */
export type MindooDBAppSecureLinkUses = "once" | "multi";

/** Whether the tenant lets the user create secured links, from {@link MindooDBAppMailApi.secureLinkPolicy}. */
export interface MindooDBAppSecureLinkPolicy {
  enabled: boolean;
  /** Why not: `off` (the administrator switched guest links off), `not-allowed` (no rule names the user), `unsupported` (host or server too old). */
  reason?: "off" | "not-allowed" | "unsupported";
  /** Longest a link may live, in days. */
  maxLifetimeDays: number;
  /** Most bytes a guest may send through one link. */
  maxBytes: number;
}

/** A message for {@link MindooDBAppMailApi.createSecureMessage}. */
export interface MindooDBAppSecureMessageInput {
  /** The Mindoo Mail account it is sent from; answers arrive there. */
  accountId: string;
  /** For a team mailbox account: the team (`tmail_${teamMailboxId}` receives the answers). */
  teamMailboxId?: string;
  /** The account's inbox folder id (where answers are filed). Default `inbox`. */
  inboxMailboxId?: string;
  /** Shown to the guest ("Message from Jane Doe"). Default: the user's name. */
  displayName?: string;
  draft: {
    subject: string;
    textBody: string;
    htmlBody?: string;
    from?: { name: string; email: string } | null;
    to?: Array<{ name: string; email: string }>;
    cc?: Array<{ name: string; email: string }>;
  };
  attachments?: Array<{ name: string; type: string; data: Uint8Array }>;
  /** ISO date-time. Capped by the tenant's limit. */
  expiresAt: string;
  uses: MindooDBAppSecureLinkUses;
  secret: MindooDBAppSecureLinkSecret;
  /** Let the guest answer through the link. Default true. */
  allowReply?: boolean;
}

/** A request for files, for {@link MindooDBAppMailApi.requestFiles}. */
export interface MindooDBAppRequestFilesInput {
  accountId: string;
  /** For a team mailbox account: the team (`tmail_${teamMailboxId}` receives the files). */
  teamMailboxId?: string;
  inboxMailboxId?: string;
  displayName?: string;
  /** What the user asks for; only kept with the user's link list. */
  subject?: string;
  expiresAt: string;
  uses: MindooDBAppSecureLinkUses;
  secret: MindooDBAppSecureLinkSecret;
}

/** What the server reports about a link. Absent when the server could not be asked. */
export interface MindooDBAppSecureLinkStatus {
  /** Successful sign-ins. */
  signIns: number;
  /** Messages delivered through the link (files and answers). */
  deliveries: number;
  failedAttempts: number;
  /** Locked after five wrong attempts: set a new secret to open it again. */
  locked: boolean;
  lastUsedAt?: string;
}

/** One of the user's secured links. */
export interface MindooDBAppSecureLink {
  /** Pass it to {@link MindooDBAppMailApi.revokeSecureLink} and {@link MindooDBAppMailApi.setSecureLinkSecret}. */
  id: string;
  kind: "message" | "files";
  accountId: string;
  subject: string;
  /** The link to give the guest. */
  url: string;
  createdAt: string;
  expiresAt: string;
  uses: MindooDBAppSecureLinkUses;
  secretKind: MindooDBAppSecureLinkSecret["kind"];
  hint?: string;
  revoked: boolean;
  expired: boolean;
  status?: MindooDBAppSecureLinkStatus;
}

/** Answer of {@link MindooDBAppMailApi.createSecureMessage} and {@link MindooDBAppMailApi.requestFiles}. */
export interface MindooDBAppSecureLinkCreated {
  link: MindooDBAppSecureLink;
  url: string;
  /** The secret to pass on (the generated PIN, or the value the user chose). Shown once; Haven does not keep it. */
  secret: string;
}

/**
 * Guest folders (requires the `guestfolders` capability on a shared ticket
 * database such as `gfolders_<name>`, mindoodb docs/accesscontrol.md §6.14): a
 * folder a team keeps up to date for one person outside the tenant (a speaker:
 * dates, contract, feedback reports) and, optionally, a way for them to hand
 * in files (slides, receipts, bio and photo). Haven issues the guest tickets,
 * keeps the keys and builds the haven-ext link (`/folder#…`); the app only
 * gets the link and the secret to pass on.
 *
 * - The folder is one document, encrypted with a key that only the link and
 *   the team carry; the guest reads it after entering the secret.
 * - Hand-ins are documents whose id starts with {@link MindooDBAppGuestFolder.uploadPrefix},
 *   sealed to the team's deposit key: every member of `team` opens them with
 *   the normal document API (fields `subject`, `textBody`, `from`; attachments).
 *   The guest can never read them back.
 * - Everyone in the team sees and manages every folder of the database.
 */
export interface MindooDBAppGuestFolderApi {
  /** Whether the tenant allows guest links here, and its limits. */
  policy(): Promise<MindooDBAppSecureLinkPolicy>;
  /** A new folder with its link. */
  create(input: MindooDBAppGuestFolderInput): Promise<MindooDBAppGuestFolderCreated>;
  /** Replace what the folder shows (fields and attachments). */
  update(folderId: string, content: MindooDBAppGuestFolderContent): Promise<void>;
  /** The database's folders, newest first, with what the server reports. */
  list(): Promise<MindooDBAppGuestFolder[]>;
  /** Withdraw the link: the guest can no longer open the folder or hand anything in. */
  revoke(folderId: string): Promise<void>;
  /**
   * A new secret, e.g. after the link was locked; answers the new secret. A password
   * link carries the folder key wrapped with the password, so it then answers a new
   * `url` too: pass that one on, the old link no longer opens the folder.
   */
  setSecret(folderId: string, secret: MindooDBAppSecureLinkSecret): Promise<{ secret: string; url?: string }>;
  /**
   * Who opens the hand-ins: the team's members (user names). Haven keeps the
   * team group and its deposit key; the current user always belongs to it.
   */
  setTeam(members: string[]): Promise<void>;
}

/** What a folder shows. */
export interface MindooDBAppGuestFolderContent {
  /** Plain JSON the guest page renders (the app's own format, `kind` says which). */
  fields: Record<string, unknown>;
  /** Files in the folder (replace all of them). */
  attachments?: Array<{ name: string; type: string; data: Uint8Array }>;
}

export interface MindooDBAppGuestFolderInput extends MindooDBAppGuestFolderContent {
  /** Lower-case letters and digits; one folder per id (e.g. the speaker's id). */
  folderId: string;
  /** Shown to the guest before the secret ("Mindoo Events: Dr. Lena Hoffmann"). */
  displayName: string;
  /** Who opens hand-ins and manages the folder, besides the current user. */
  team?: string[];
  /** Hand-ins: how many documents and bytes in all; `false` for a folder only to read. */
  upload?: { maxDocs: number; maxBytes?: number } | false;
  /** ISO date-time. Capped by the tenant's limit. */
  expiresAt: string;
  /** Most sign-ins (default 200). */
  maxSignIns?: number;
  secret: MindooDBAppSecureLinkSecret;
  /**
   * The app's own guest page for this folder: an `id` of `guest.entries` in
   * haven-app.json that lists this database. The link then opens that page (from the
   * app's public origin) in the guest host instead of the generic folder page.
   */
  guestEntry?: string;
  /**
   * "Remember this device": days (1 to 30) the guest's browser may come back
   * without the secret after entering it once, if the guest ticks the box. Bound to
   * a key in that browser; revoking, a new secret or the lock end it. Omit for
   * shared or public devices.
   */
  rememberDays?: number;
}

export interface MindooDBAppGuestFolder {
  folderId: string;
  displayName: string;
  url: string;
  createdAt: string;
  /** User name of the team member who made it. */
  createdBy: string;
  expiresAt: string;
  secretKind: MindooDBAppSecureLinkSecret["kind"];
  hint?: string;
  revoked: boolean;
  expired: boolean;
  /** Hand-ins are the documents whose id starts with this (absent: a folder only to read). */
  uploadPrefix?: string;
  /** The app's guest page the link opens, if one was chosen. */
  guestEntry?: string;
  status?: MindooDBAppSecureLinkStatus;
}

export interface MindooDBAppGuestFolderCreated {
  folder: MindooDBAppGuestFolder;
  url: string;
  /** The secret to pass on. Shown once; Haven does not keep it. */
  secret: string;
}

/** What a person shares of their calendar with the user. */
export type MindooDBAppCalendarShareLevel = "none" | "busy" | "business" | "all";

/** One appointment of {@link MindooDBAppColleagueCalendar}. */
export interface MindooDBAppColleagueEvent {
  /** Stable per appointment and occurrence (not the iCalendar UID). */
  key: string;
  /** ISO date-time (UTC). For an all-day entry midnight UTC of the first day. */
  start: string;
  end: string;
  allDay: boolean;
  title: string;
  location: string;
  /** How it blocks time; `"free"` for an all-day entry that does not. */
  status: MindooDBAppFreeBusyStatus | "free";
  recurring?: boolean;
}

/** One person of {@link MindooDBAppCalendarApi.colleagueEvents}. */
export interface MindooDBAppColleagueCalendar {
  username: string;
  level: MindooDBAppCalendarShareLevel;
  /** As for free/busy: `"ok"` when something is known about the person's times. */
  state: MindooDBAppFreeBusyState;
  /** Appointments the user may see, sorted by start, within `[from, to)`. */
  events: MindooDBAppColleagueEvent[];
  /** Busy times not covered by `events` (shown as "busy"). */
  busy: MindooDBAppFreeBusyInterval[];
  computedAt?: string;
}

/** One entry of {@link MindooDBAppCalendarApi.sharedCalendars}. */
export interface MindooDBAppSharedCalendar {
  username: string;
  level: "business" | "all";
  displayName?: string;
  firstName?: string;
  lastName?: string;
  computedAt?: string;
}

/** Input of {@link MindooDBAppCalendarApi.freeBusy}. */
export interface MindooDBAppFreeBusyRequest {
  /** Canonical usernames (as in the directory), at most 50. */
  usernames: string[];
  /** Start of the range, ISO date-time. */
  from: string;
  /** End of the range, ISO date-time; at most 14 weeks after `from`. */
  to: string;
}

/** How a busy interval is marked: busy, tentative, or out of office. */
export type MindooDBAppFreeBusyStatus = "busy" | "tentative" | "oof";

/** One busy interval of {@link MindooDBAppFreeBusyResult}. */
export interface MindooDBAppFreeBusyInterval {
  /** ISO date-time (UTC). */
  start: string;
  /** ISO date-time (UTC), after `start`. */
  end: string;
  status: MindooDBAppFreeBusyStatus;
}

/** Whether a person's busy times are known. */
export type MindooDBAppFreeBusyState = "ok" | "unpublished" | "unknown";

/** One person of {@link MindooDBAppCalendarApi.freeBusy}. */
export interface MindooDBAppFreeBusyResult {
  /** The username asked for. */
  username: string;
  state: MindooDBAppFreeBusyState;
  /** Empty unless `state` is `"ok"`. */
  busy: MindooDBAppFreeBusyInterval[];
  /** When the person's device last computed the times (ISO), when known. */
  computedAt?: string;
  /**
   * End of the weeks the person published (ISO), set when the request reaches
   * past them: times from here on are not known, so do not show them as free.
   * Haven publishes one week back and the tenant's weeks ahead (default 12);
   * a request entirely outside them answers `"unknown"`. Older hosts leave it out.
   */
  publishedUntil?: string;
  /**
   * The person's working hours, when they publish them (Haven Settings ›
   * Free/busy). Shade the time outside them in a scheduling assistant;
   * {@link workingTimeIntervals} turns them into instants. Older hosts leave
   * it out: then nothing is known about working hours.
   */
  workingHours?: MindooDBAppWorkingHours;
}

/** Day keys of {@link MindooDBAppWorkingHours.days}, Monday first. */
export type MindooDBAppWeekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** One working time window, `HH:MM` wall-clock in {@link MindooDBAppWorkingHours.timeZone}; `end` may be `24:00`. */
export interface MindooDBAppWorkingWindow {
  start: string;
  end: string;
}

/** A person's usual working hours (free/busy). */
export interface MindooDBAppWorkingHours {
  /** `"fixed"`: the windows in `days`; `"none"`: no fixed working hours (e.g. shift work), shade nothing. */
  mode: "fixed" | "none";
  /** IANA zone of the windows, e.g. `Europe/Berlin`. */
  timeZone: string;
  /** Per weekday the working windows, sorted; an empty list is a day off. */
  days: Record<MindooDBAppWeekday, MindooDBAppWorkingWindow[]>;
  /**
   * Public holidays of this ISO 3166 country or subdivision (`DE`, `DE-NW`)
   * count as outside working hours, never as busy. Absent: holidays are
   * working days. The app computes the dates (e.g. with a holiday library).
   */
  holidayRegion?: string;
}

/** Options of {@link MindooDBAppDirectoryApi.searchUsers}. */
export interface MindooDBAppSearchUsersOptions {
  /** What was typed: words matched against username and names. */
  query: string;
  /** Most results, default 20, at most 100. */
  limit?: number;
}

/** One person of {@link MindooDBAppDirectoryApi.mailAddressesFor}. */
export interface MindooDBAppMailAddresses {
  /** The username asked for. */
  username: string;
  /** Lower-cased addresses at the tenant's gateways (per gateway the primary first); empty when none. */
  addresses: string[];
}

/**
 * A gateway configuration document as stored in the directory (the part the
 * host reads for {@link MindooDBAppDirectoryApi.mailGateways} and
 * {@link MindooDBAppDirectoryApi.mailAddressesFor}). Usernames may be
 * abbreviated there. Used by the mock host's `mailGateways` option.
 */
export interface MindooDBAppMailGatewayConfig {
  gatewayUsername: string;
  domains: string[];
  users: Array<{ username: string; addresses: string[] }>;
  /**
   * Distribution lists: directory groups with a mail address, the members as
   * the host expanded them (nested groups resolved). Absent when there are none.
   */
  lists?: Array<{ address: string; members: string[]; group?: string }>;
  /**
   * Team mailboxes: one shared mailbox per group, its members may send with the
   * address. Counted like lists for {@link MindooDBAppMailGateway.ownListAddresses}.
   */
  teamMailboxes?: Array<{ address: string; mailboxId: string; members: string[]; group?: string }>;
}

/** One gateway of {@link MindooDBAppDirectoryApi.mailGateways}. */
export interface MindooDBAppMailGateway {
  /** Canonical username of the gateway, the reader of outgoing internet mail. */
  gatewayUsername: string;
  /** Lower-cased mail domains the gateway receives and sends for. */
  domains: string[];
  /**
   * The current user's addresses at this gateway (first = primary), empty when
   * none. Addresses outside `domains` and addresses listed for two people are
   * left out, as the gateway does.
   */
  ownAddresses: string[];
  /**
   * Distribution list and team mailbox addresses at this gateway the current
   * user is a member of, sorted. The gateway lets members send with such an address as From
   * ("send as list"). Lists outside `domains` and addresses that are also a
   * person's or another list's are left out, as the gateway does. Absent on
   * hosts that do not know lists.
   */
  ownListAddresses?: string[];
  /**
   * True for exactly one gateway: the first that gives the current user an
   * address, else the first one. It sends the user's internet mail.
   */
  isDefault: boolean;
}

/** One user of {@link MindooDBAppDirectoryApi.lookupUsers}. */
export interface MindooDBAppDirectoryPerson {
  /** The username asked for. */
  username: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
}

/** Paging and search for {@link MindooDBAppDirectoryApi.listUsers}. */
export interface MindooDBAppListUsersOptions {
  /** Case-insensitive substring of the username. */
  query?: string;
  /** `nextCursor` of the previous page; omit for the first page. */
  cursor?: string | null;
  /** Page size, default 50, at most 500. */
  limit?: number;
}

/** One page of {@link MindooDBAppDirectoryApi.listUsers}. */
export interface MindooDBAppListUsersPage {
  users: string[];
  /** Cursor for the next page, `null` on the last page. */
  nextCursor: string | null;
}

// ---------------------------------------------------------------------------
// Signing, timestamping and directory excerpts (approval seals)
// ---------------------------------------------------------------------------

/**
 * The only signing domain apps may request today. Domain separation is not
 * decoration: the same Ed25519 key signs store entries and auth challenges, and
 * an app that could choose its own prefix could have the user unwittingly sign
 * something that replays as one of those.
 */
export const MINDOODB_APP_SEAL_SIGNING_DOMAIN = "mindoodb-seal/v1";

/** What the seal asserts about the material it covers. */
export type MindooDBAppSealIntent = "approval" | "countersign" | "authorship";

/**
 * What Haven shows the user before signing.
 *
 * This is the WYSIWYS ("what you see is what you sign") surface. The app hands
 * over the exact picture and wording it wants attested; Haven checks the SVG
 * against `renderDigest` — which is inside the signed bytes — and refuses to
 * sign when they disagree. Without that check a signature would attest to bytes
 * nobody ever looked at.
 */
export interface MindooDBAppSignPreview {
  /** Headline of the consent dialog, e.g. "Approve page 3 of Site survey". */
  title: string;
  intent: MindooDBAppSealIntent;
  /**
   * SVG source of what is being sealed, shown inline. Haven verifies that its
   * SHA-256 equals {@link renderDigest} before rendering it.
   */
  svg?: string;
  /** Lower-case hex SHA-256 of `svg`, as it appears in the statement. */
  renderDigest?: string;
  /** One row per sealed document, shown as a list the user can read. */
  scope: MindooDBAppSignPreviewScope[];
  /** Free-text note that is part of the signed statement. */
  note?: string;
}

/** One sealed document as presented in the consent dialog. */
export interface MindooDBAppSignPreviewScope {
  label: string;
  detail?: string;
}

/** Request to sign a canonical statement with the launching user's identity key. */
export interface MindooDBAppSignStatementInput {
  /** Must be {@link MINDOODB_APP_SEAL_SIGNING_DOMAIN}. */
  domain: string;
  /** Canonical (RFC 8785) statement bytes. Signed verbatim under `domain`. */
  statement: Uint8Array;
  preview: MindooDBAppSignPreview;
}

/**
 * Outcome of a signing request.
 *
 * Declining is an ordinary outcome, not an error: `ok: false` with a `reason`,
 * so an app can distinguish "the user said no" from "the bridge broke" without
 * inspecting error strings.
 */
export type MindooDBAppSignStatementResult =
  | {
      ok: true;
      /** Base64 Ed25519 signature over `domain || 0x00 || statement`. */
      signature: string;
      /** PEM public key of the signing identity. */
      publicKey: string;
      /** Lower-case hex SHA-256 of the DER SubjectPublicKeyInfo. */
      fingerprint: string;
      domain: string;
      /** Client wall-clock at signing. Not evidence — the TSA token is. */
      signedAt: number;
    }
  | {
      ok: false;
      reason: "declined" | "render-mismatch";
    };

/** Request for an RFC 3161 token over a digest the app computed. */
export interface MindooDBAppTimestampInput {
  /** Raw digest bytes to be timestamped (32 bytes for SHA-256). */
  digest: Uint8Array;
  /** @defaultValue `"SHA-256"` */
  hashAlgorithm?: "SHA-256" | "SHA-512";
  /**
   * Preferred provider id from {@link MindooDBAppTimestampProvider}. Apps name
   * a provider, never a URL — the URL set is server configuration, so a hostile
   * app cannot aim the host at an address of its choosing.
   */
  providerId?: string;
  /** Ask the TSA to include its certificate chain in the token. @defaultValue `true` */
  requestCertificates?: boolean;
}

/** A timestamp token, with enough context to verify it offline later. */
export interface MindooDBAppTimestampResult {
  /** Base64 DER `TimeStampResp`. */
  token: string;
  providerId: string;
  providerName?: string;
  /** Where the token came from: a direct browser call or the tenant's server. */
  transport: "direct" | "proxy";
  /** TSA-asserted time, epoch ms, as parsed from the token. */
  genTime?: number;
  policyOid?: string;
  /** True when the token chains to a root in public trust stores. */
  rootInPublicTrustStores?: boolean;
  /** PEM chain extracted from the token, for a verifier with no trust store. */
  certificateChainPem?: string;
}

/** A timestamping provider this host can reach. */
export interface MindooDBAppTimestampProvider {
  id: string;
  name: string;
  /** eIDAS-qualified. Free and non-qualified are the common case. */
  qualified: boolean;
  rootInPublicTrustStores: boolean;
  policyOid?: string;
  /** Reachable straight from the browser (CORS-enabled), no server needed. */
  browserReachable: boolean;
}

/**
 * One directory entry, for the identity excerpt a bundle carries.
 *
 * This is the weakest link in the evidence and the docs say so plainly: it
 * records what the tenant's directory claimed about a key, which is an
 * agreement between the parties, not a cryptographic fact.
 */
export interface MindooDBAppDirectoryEntry {
  /** PEM Ed25519 signing key, as it appears in entry metadata. */
  signingPublicKey: string;
  fingerprint: string;
  label?: string;
  email?: string;
  status: "active" | "revoked" | "unknown";
}

export type MindooDBAppViewEntryKind = "category" | "document";

/** Unique document identity within a multi-source view. */
export interface MindooDBAppScopedDocId {
  origin: string;
  docId: string;
}

/** Serialized view entry returned by the navigator APIs. */
export interface MindooDBAppViewEntry {
  /** Unique occurrence key within the current navigator session. */
  key: string;
  kind: MindooDBAppViewEntryKind;
  origin: string;
  docId: string | null;
  level: number;
  parentKey: string | null;
  categoryPath: unknown[];
  categoryValue: unknown | null;
  /**
   * Column values by column name. On category entries the total columns
   * (`role: "total"`) hold the category's sum/average — e.g. unread
   * messages per folder.
   */
  columnValues: Record<string, unknown>;
  childCount?: number;
  descendantDocumentCount?: number;
  descendantCount?: number;
  descendantCategoryCount?: number;
  childCategoryCount?: number;
  childDocumentCount?: number;
  siblingCount?: number;
  /** Stable continuation token for the current occurrence. */
  position: string | null;
  expanded: boolean;
  selected: boolean;
  isVisible: boolean;
}

/**
 * How far a view is, as `updateView` of the MindooDB SDKs answers it. The
 * numbers of a phase go on over several calls until the view is complete.
 */
export interface MindooDBAppViewUpdate {
  /**
   * `summary`: reads the fields of new and changed documents. `fulltext`:
   * reads their words, for views that search. `view`: makes the rows.
   */
  phase: "summary" | "fulltext" | "view";
  /** Names the database it works for; empty when the host does not say. */
  source: string;
  /** Documents of this phase that are done. */
  processed: number;
  /** Documents of this phase in all. */
  total: number;
  /** The view is complete. */
  done: boolean;
}

/** For whoever waits until a view is complete. */
export interface MindooDBAppViewUpdateOptions {
  /** Hears how far the view is, at most about 20 times a second. A Haven without it stays silent. */
  onProgress?: (update: MindooDBAppViewUpdate) => void;
  /**
   * Stops: the call rejects with an `AbortError`. What is done stays, and the
   * next call goes on from there. Other navigators of the same view that
   * still wait for it get it complete.
   */
  signal?: AbortSignal;
}

/** Options that shape which subtree and entry kinds a navigator exposes. */
export interface MindooDBAppViewNavigatorOpenOptions extends MindooDBAppViewUpdateOptions {
  /**
   * Open the view as it is, also when it is not complete, instead of waiting
   * for that (default `false`). Rows may be missing and counts and totals too
   * low until {@link MindooDBAppViewNavigator.isComplete}. Nothing fills it
   * by itself: call `refresh()` or `updateView()`; `onDidUpdate` fires as
   * rows arrive. A Haven without it opens the complete view.
   */
  asIs?: boolean;
  /** Emit category entries (default `true`). */
  includeCategories?: boolean;
  /** Emit document entries (default `true`). */
  includeDocuments?: boolean;
  /** Skip categories whose subtree contains no visible documents. */
  hideEmptyCategories?: boolean;
  /** Restrict the navigator to the subtree below this category-value path. */
  rootCategoryPath?: unknown[];
  /** Restrict the navigator to the subtree below this entry key (alternative to `rootCategoryPath`). */
  rootEntryKey?: string;
  /**
   * Read the documents of SEVERAL categories as one list, merged by the
   * view's document sort columns, each document once — e.g. the inbox
   * folders of several accounts from one "mail by folder" view, without
   * rebuilding it. Each path is a category-value path from the top, like
   * `["acc1/inbox"]`. The navigator then yields documents only (no
   * categories); positions stay valid paging tokens. Takes precedence over
   * `rootCategoryPath` / `rootEntryKey`.
   */
  rootCategoryPaths?: unknown[][];
}

/** Input used when creating a dynamic view and immediately opening a navigator. */
export interface MindooDBAppCreateViewNavigatorInput {
  databaseIds: string[];
  definition: MindooDBAppViewDefinition;
  categorizationStyle?: MindooDBAppConfiguredViewCategorizationStyle;
  options?: MindooDBAppViewNavigatorOpenOptions;
  /**
   * Filing stores the view joins, so its expressions can use
   * `v.folders(name)` (folder ids of a document — typically a multi-value
   * category) and `v.inFolder(name, folderId?)` (a filter). Needs `read` on
   * each filing database. Filing changes update the view live.
   */
  filingStores?: MindooDBAppViewFilingStore[];
  /**
   * Force the host to index from fully materialized documents instead of
   * the document summary buffer. Expensive by design — without it the host
   * picks the summary buffer whenever the view definition allows it and
   * only falls back to documents when it must (e.g. decrypt expressions or
   * fields not covered by the summary configuration).
   */
  useFullDocuments?: boolean;
  /**
   * Restrict every source database of the view to documents whose id
   * matches this prefix or one of these prefixes (boundary-aware, see
   * {@link MindooDBAppDocumentQuery.idPrefix}). When the host has to index
   * from materialized documents, non-matching documents are skipped before
   * they are loaded or decrypted, so the first build only pays for the
   * matching slice of a large database. A source whose summary is scoped
   * ({@link MindooDBAppSummarySetup.idPrefixes}) stays on the fast summary
   * path only when these prefixes lie inside that scope.
   */
  idPrefix?: string | string[];
}

/** @deprecated Use `MindooDBAppCreateViewNavigatorInput`. */
export type MindooDBAppCreateViewInput = MindooDBAppCreateViewNavigatorInput;

/** Range query options for key and key-range lookups within a category. */
export interface MindooDBAppViewNavigatorRangeQuery {
  /** Inclusive lower bound on the sort key; omit for an open start. */
  startKey?: unknown;
  /** Inclusive upper bound on the sort key; omit for an open end. */
  endKey?: unknown;
  /** Return matches in reverse view order. */
  descending?: boolean;
  /** Require exact key matches at the bounds instead of prefix matching for strings. */
  exact?: boolean;
}

/** Options for batched navigator reads. */
export interface MindooDBAppViewNavigatorPageOptions {
  /** Maximum entries per page. */
  limit?: number;
  /** Only return entries that are currently selected. */
  selectedOnly?: boolean;
  /**
   * Continuation token from a previous page's `nextPosition` (or an entry's
   * `position`). Omit to start at the navigator's current cursor.
   */
  startPosition?: string | null;
}

/** Paged batch of navigator entries. */
export interface MindooDBAppViewNavigatorPageResult {
  entries: MindooDBAppViewEntry[];
  /** Pass back as `startPosition` to fetch the next page; `null` at the end. */
  nextPosition: string | null;
  hasMore: boolean;
}

/** Serializable selection state for restoring a navigator session. */
export interface MindooDBAppViewNavigatorSelectionState {
  selectAllByDefault: boolean;
  entryKeys: string[];
}

/** Serializable expansion state for restoring a navigator session. */
export interface MindooDBAppViewNavigatorExpansionState {
  expandAllByDefault: boolean;
  expandLevel: number;
  entryKeys: string[];
}

/** Change statistics delivered with a `view-changed` push event. */
export interface MindooDBAppViewUpdateStats {
  addedCount: number;
  removedCount: number;
}

/**
 * Stateful view navigator that closely mirrors the core VirtualViewNavigator.
 *
 * All navigation state (current position, selection, expansion) lives on the
 * host per navigator session. `goto*()` calls are cheap but cost one bridge
 * round trip each — prefer {@link entriesForward} / {@link entriesBackward}
 * when rendering lists. Always call {@link dispose} when the consuming UI
 * goes away so the host can release the session.
 */
export interface MindooDBAppViewNavigator {
  /** The effective view definition this navigator was opened with. */
  getDefinition(): Promise<MindooDBAppViewDefinition>;
  /**
   * Opaque cursor describing the database state currently reflected in the
   * view. Pass it to `session.listDocumentsSinceViewCursor()` for
   * delta-sync use cases (legacy polling path — prefer
   * {@link onDidUpdate}).
   */
  getViewCursor(): Promise<string | null>;
  /**
   * Force an incremental catch-up of the underlying view and return the new
   * view cursor. Rarely needed when {@link onDidUpdate} is used — the host
   * keeps live views current on its own. Completes a view opened `asIs`.
   */
  refresh(options?: MindooDBAppViewUpdateOptions): Promise<string | null>;
  /**
   * Bring the view up to date for about `milliseconds` (default 50) and tell
   * how far it is. Call it again until `done`; each call goes on where the
   * last one ended. It can take longer: the time is looked at between small
   * groups of documents. For a view opened `asIs`; a Haven without it does
   * everything in the first call.
   */
  updateView(milliseconds?: number): Promise<MindooDBAppViewUpdate>;
  /**
   * Whether the view had all rows when Haven last told: `false` only after
   * opening it `asIs`, until it is filled.
   */
  isComplete(): boolean;
  /**
   * Subscribe to host-pushed view updates: the host keeps the underlying
   * view bound to its databases' change feeds and fires this listener
   * after every applied change batch. Apps no longer need to poll or call
   * {@link refresh} — just re-read the visible page when the listener
   * fires. Returns an unsubscribe function.
   */
  onDidUpdate(
    listener: (stats: MindooDBAppViewUpdateStats) => void,
  ): () => void;
  /** The entry at the navigator's current cursor position, if any. */
  getCurrentEntry(): Promise<MindooDBAppViewEntry | null>;
  /**
   * Cursor movement. Each method moves the host-side cursor and resolves to
   * `true` when a matching entry exists (read it with
   * {@link getCurrentEntry}), `false` when the move was not possible.
   */
  gotoFirst(): Promise<boolean>;
  gotoLast(): Promise<boolean>;
  gotoNext(): Promise<boolean>;
  gotoPrev(): Promise<boolean>;
  gotoNextSibling(): Promise<boolean>;
  gotoPrevSibling(): Promise<boolean>;
  gotoParent(): Promise<boolean>;
  gotoFirstChild(): Promise<boolean>;
  gotoLastChild(): Promise<boolean>;
  /** Move the cursor to a `position` token taken from a previously read entry or page result. */
  gotoPos(position: string): Promise<boolean>;
  /** Read the entry at a `position` token without moving the cursor. */
  getPos(position: string): Promise<MindooDBAppViewEntry | null>;
  /**
   * Look up a category entry by its category-value path, e.g.
   * `["Sales", "2026"]` for a two-level categorization.
   */
  findCategoryEntryByParts(
    parts: unknown[],
  ): Promise<MindooDBAppViewEntry | null>;
  /**
   * Read a batch of entries starting at the cursor (or at
   * `options.startPosition`) — the preferred call for rendering lists, since
   * it replaces many `goto*()` round trips with one. Page onwards by passing
   * the result's `nextPosition` back as `startPosition`.
   */
  entriesForward(
    options?: MindooDBAppViewNavigatorPageOptions,
  ): Promise<MindooDBAppViewNavigatorPageResult>;
  /** Like {@link entriesForward}, but walking backwards. */
  entriesBackward(
    options?: MindooDBAppViewNavigatorPageOptions,
  ): Promise<MindooDBAppViewNavigatorPageResult>;
  /** Move the cursor to the next/previous selected entry. */
  gotoNextSelected(): Promise<boolean>;
  gotoPrevSelected(): Promise<boolean>;
  /**
   * Selection state lives on the host per navigator session. `origin` is the
   * source binding name of the entry (see `MindooDBAppViewEntry.origin`);
   * `selectParentCategories` also marks the ancestor categories as selected.
   */
  select(
    origin: string,
    docId: string,
    selectParentCategories?: boolean,
  ): Promise<void>;
  deselect(origin: string, docId: string): Promise<void>;
  selectAllEntries(): Promise<void>;
  deselectAllEntries(): Promise<void>;
  isSelected(origin: string, docId: string): Promise<boolean>;
  /** Snapshot the selection for persistence; restore it with {@link setSelectionState}. */
  getSelectionState(): Promise<MindooDBAppViewNavigatorSelectionState>;
  setSelectionState(
    state: MindooDBAppViewNavigatorSelectionState,
  ): Promise<void>;
  /**
   * Expansion state controls which category subtrees are visible to cursor
   * movement and paging. Like selection, it lives on the host per session.
   */
  expand(origin: string, docId: string): Promise<void>;
  collapse(origin: string, docId: string): Promise<void>;
  expandAll(): Promise<void>;
  collapseAll(): Promise<void>;
  /** Expand categories down to `level` (0 = top-level) and collapse deeper ones. */
  expandToLevel(level: number): Promise<void>;
  isExpanded(entryKey: string): Promise<boolean>;
  /** Snapshot the expansion state for persistence; restore it with {@link setExpansionState}. */
  getExpansionState(): Promise<MindooDBAppViewNavigatorExpansionState>;
  setExpansionState(
    state: MindooDBAppViewNavigatorExpansionState,
  ): Promise<void>;
  /**
   * Direct children of a category entry (`entryKey` from a previously read
   * entry): all entries, categories only, or documents only. These helpers
   * ignore expansion state and read the full child list in one round trip.
   */
  childEntries(
    entryKey: string,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]>;
  childCategories(
    entryKey: string,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]>;
  childDocuments(
    entryKey: string,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]>;
  /**
   * Children of a category whose sort key matches `key`. With
   * `exact: false`, prefix matching is used for string keys.
   */
  childCategoriesByKey(
    entryKey: string,
    key: unknown,
    exact?: boolean,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]>;
  childDocumentsByKey(
    entryKey: string,
    key: unknown,
    exact?: boolean,
    descending?: boolean,
  ): Promise<MindooDBAppViewEntry[]>;
  /** Children of a category whose sort key falls inside `range` (`startKey`..`endKey`). */
  childCategoriesBetween(
    entryKey: string,
    range: MindooDBAppViewNavigatorRangeQuery,
  ): Promise<MindooDBAppViewEntry[]>;
  childDocumentsBetween(
    entryKey: string,
    range: MindooDBAppViewNavigatorRangeQuery,
  ): Promise<MindooDBAppViewEntry[]>;
  /** All document ids in view order, across every category. */
  getSortedDocIds(descending?: boolean): Promise<MindooDBAppScopedDocId[]>;
  /** Document ids in view order below one category subtree. */
  getSortedDocIdsScoped(
    entryKey: string,
    descending?: boolean,
  ): Promise<MindooDBAppScopedDocId[]>;
  /**
   * Release the host-side navigator session (view binding, selection and
   * expansion state, update listeners). Always call this when the consuming
   * UI unmounts.
   */
  dispose(): Promise<void>;
}

/**
 * Attachment operations exposed by an opened database handle. All methods
 * require the `attachments` capability; historical reads (passing
 * `timestamp`/`revisionId` options) additionally require `history`, and
 * mutations (`openWriteStream`, `remove`, `scan`) require `update`.
 */
/**
 * Output format for {@link MindooDBAppAttachmentApi.extractText}.
 * `"markdown"` (default) keeps anydoc's GFM; `"plainText"` strips markup.
 * OCR / plain-file paths return the same string for either value.
 */
export type MindooDBAppExtractTextFormat = "markdown" | "plainText";

/** Bytes-in extraction request for {@link MindooDBAppAttachmentApi.extractText}. */
export interface MindooDBAppExtractDocumentTextInput {
  bytes: Uint8Array;
  mimeType: string;
  fileName?: string;
  /** Default `"markdown"`. */
  format?: MindooDBAppExtractTextFormat;
  /** Optional OCR language hints when the host falls back to OCR. */
  languages?: string[];
}

/** Result of {@link MindooDBAppAttachmentApi.extractText}. */
export interface MindooDBAppExtractDocumentTextResult {
  text: string;
  /** False when the host has no extractor for this format. */
  handled: boolean;
  /** Resolved output format (defaults to `"markdown"`). */
  format: MindooDBAppExtractTextFormat;
  /** Engine label, e.g. `anydoc@0.1.2` or `tesseract`. */
  engine?: string;
}

export interface MindooDBAppAttachmentApi {
  /**
   * Attachment metadata of a document. Pass `options.revisionId` (preferred
   * over `timestamp`) to read the attachment list of an exact historical
   * revision.
   */
  list(
    docId: string,
    options?: MindooDBAppAttachmentPreviewOptions,
  ): Promise<MindooDBAppAttachmentInfo[]>;
  /** Remove an attachment from the current document state. */
  remove(docId: string, attachmentName: string): Promise<{ ok: true }>;
  /**
   * Download via a pull-based chunk stream: call `read()` until it resolves
   * to `null`, then `close()`. Chunks travel as transferable binary over the
   * bridge port, so large files never materialize as one buffer. Accepts
   * historical `options` like {@link list}.
   */
  openReadStream(
    docId: string,
    attachmentName: string,
    options?: MindooDBAppAttachmentPreviewOptions,
  ): Promise<MindooDBAppReadableAttachmentStream>;
  /**
   * Upload via a push-based chunk stream: `write()` chunks, then `close()`
   * to finalize — or `abort()` to discard the partial upload. Always targets
   * the current document state.
   */
  openWriteStream(
    docId: string,
    attachmentName: string,
    contentType?: string,
  ): Promise<MindooDBAppWritableAttachmentStream>;
  /**
   * Open Haven's document-scanner dialog (camera capture with perspective
   * correction) and attach the scan to the document. Resolves with the new
   * attachment, or `ok: false` when the user cancelled.
   */
  scan(
    docId: string,
    options?: MindooDBAppScanAttachmentOptions,
  ): Promise<MindooDBAppScanAttachmentResult>;
  /**
   * Resolve a preview session (`previewUrl`) that the app can open itself
   * in a separate tab or window — the low-level variant of
   * {@link openPreview} for window-mode apps or custom link handling.
   */
  preparePreviewSession(
    docId: string,
    attachmentName: string,
    options?: MindooDBAppAttachmentPreviewOptions,
  ): Promise<MindooDBAppAttachmentPreviewSession>;
  /**
   * Open Haven's built-in attachment viewer (images, PDF, Markdown, text,
   * Office formats, streaming audio/video). Use `canPreviewAttachment()`
   * to gate preview buttons in the app UI. Accepts historical `options`
   * like {@link list}.
   */
  openPreview(
    docId: string,
    attachmentName: string,
    options?: MindooDBAppAttachmentPreviewOptions,
  ): Promise<{ ok: true }>;
  /**
   * "Send to …" for an attachment: Haven reads the file itself (it does not pass
   * through the app) and sends it from this app, to `targetId` (from
   * `session.apps.targets`, e.g. Haven's shelf {@link MINDOODB_APP_SHELF_TARGET_ID})
   * or, without one, through Haven's picker. The preview Haven opens with
   * {@link openPreview} offers the same as a button. Needs the `attachments` permission.
   */
  sendToApp(
    docId: string,
    attachmentName: string,
    options?: { targetId?: string; hints?: MindooDBAppSendHints },
  ): Promise<MindooDBAppSendResult>;
  /**
   * Keep attachments on this device so they open without a connection, e.g.
   * a presentation for a meeting in a dead zone. Matters for databases with
   * `attachmentStorage: "onDemand"`; elsewhere files are local anyway and the
   * pin only takes effect if the database switches to on-demand later.
   *
   * Omit `attachmentName` to pin every attachment of the document, including
   * ones added later. Resolves at once: `"local"` when nothing is missing,
   * `"queued"` while Haven downloads in the background (progress via
   * {@link onAvailabilityChange}; a failed download is retried on the next
   * sync). Pins belong to this app and this device. Rejects with
   * `unsupported` for `attachmentStorage: "remote"` and on hosts without pins.
   */
  pin(docId: string, attachmentName?: string): Promise<MindooDBAppAttachmentPinResult>;
  /**
   * Release this app's pin (the same `attachmentName` as for {@link pin}, or
   * none for a document pin). A running download stops. Haven frees the local
   * copy once no pin covers it, but only if the server holds the whole file,
   * so a file not uploaded yet is never lost. Releasing a pin that does not
   * exist is not an error.
   */
  unpin(docId: string, attachmentName?: string): Promise<{ ok: true }>;
  /**
   * Whether attachments are on this device, for marking rows of an attachment
   * list ("only on the server", "pinned", download progress). A ref without
   * `attachmentName` stands for all attachments of the document. Hosts that
   * predate pins report every attachment as `"local"`.
   */
  availability(refs: MindooDBAppAttachmentRef[]): Promise<MindooDBAppAttachmentAvailability[]>;
  /** The pins this app holds in this database. Empty on hosts without pins. */
  listPins(): Promise<MindooDBAppAttachmentPin[]>;
  /**
   * Called whenever an attachment's availability changes in this database:
   * a download is queued, progresses (at most about four calls per second
   * per file), finishes, fails, or a pin is released. On hosts without pins
   * the listener is never called.
   */
  onAvailabilityChange(
    listener: (availability: MindooDBAppAttachmentAvailability) => void,
  ): Promise<MindooDBAppAttachmentAvailabilitySubscription>;
  /**
   * Extract searchable / displayable text from document bytes the app already
   * holds (e.g. after {@link openReadStream}). Haven runs anydoc for Office/PDF
   * (Markdown by default), UTF-8 decode for plain text, and OCR for images /
   * scanned PDFs. Requires the `attachments` capability.
   */
  extractText(
    input: MindooDBAppExtractDocumentTextInput,
  ): Promise<MindooDBAppExtractDocumentTextResult>;
}

/** Database handle returned from `session.openDatabase()`. */
/**
 * A document to file, as the app names it: a document id in the filing
 * database itself, or `{ databaseId, docId }` for a document of another
 * database the app has opened (its logical binding id — the host stores the
 * physical identity, so references stay valid across tenants and devices).
 */
export type MindooDBAppFilingRef = string | { databaseId?: string; docId: string };

/** A filed document, as listed by {@link MindooDBAppFilingApi.contents}. */
export interface MindooDBAppFilingEntry {
  /**
   * The app's binding id of the database the document lives in, or `null`
   * when that database is not bound to this app (the document can then not
   * be opened by the app).
   */
  databaseId: string | null;
  docId: string;
  /** When the document was filed into the folder (epoch ms). */
  filedAt: number;
}

/** A folder of a filing store. */
export interface MindooDBAppFilingFolder {
  /** Stable id — the value `folders()` yields and view categories use. */
  folderId: string;
  name: string;
  /** Parent folder for hierarchies, `null` for top-level folders. */
  parentId: string | null;
  /** System role such as `"inbox"`, `null` for user folders. */
  role: string | null;
  /** View design the folder is shown with, `null` for the default. */
  design: string | null;
}

/** Input of {@link MindooDBAppFilingApi.createFolder}. */
export interface MindooDBAppCreateFolderInput {
  name: string;
  /**
   * Fixed folder id, e.g. `"inbox"` for system folders every device creates
   * (they converge on one definition). Omit to generate one. No backslash.
   */
  folderId?: string;
  parentId?: string | null;
  role?: string | null;
  design?: string | null;
}

/** One page of {@link MindooDBAppFilingApi.contents}. */
export interface MindooDBAppFilingContentsPage {
  items: MindooDBAppFilingEntry[];
  /** Pass back as `cursor` for the next page; `null` at the end. */
  nextCursor: string | null;
}

/**
 * Folders ("filing") of one filing store in a database — see
 * {@link MindooDBAppDatabase.filing}.
 *
 * Filing never changes the filed document: each filed document gets a small
 * sidecar document in this (the filing) database holding its folders. So
 * filing needs the `update` capability on the filing database only; for a
 * document of another database, `read` access to that database is enough.
 * Show folders in a view with `filingStores` on `createViewNavigator` and the
 * expressions `v.folders(name)` / `v.inFolder(name, folderId?)`.
 */
export interface MindooDBAppFilingApi {
  /** Name of the filing store. */
  readonly store: string;
  /** File a document into one or more folders (`update`). */
  add(ref: MindooDBAppFilingRef, folderIds: string | string[]): Promise<void>;
  /** Remove a document from folders; without `folderIds` from all folders of the store (`update`). */
  remove(ref: MindooDBAppFilingRef, folderIds?: string | string[]): Promise<void>;
  /**
   * Move a document — one small change of its sidecar (`update`). Without
   * `from` it leaves every other folder of the store.
   */
  move(ref: MindooDBAppFilingRef, options: { from?: string | string[]; to: string | string[] }): Promise<void>;
  /** Folder ids the document is filed in (`read`). */
  foldersOf(ref: MindooDBAppFilingRef): Promise<string[]>;
  /** Documents in a folder, oldest filing first, paged (`read`). */
  contents(folderId: string, options?: { limit?: number; cursor?: string | null }): Promise<MindooDBAppFilingContentsPage>;
  /** Number of documents in a folder (`read`). */
  count(folderId: string): Promise<number>;
  /** Create a folder, or revive a deleted one with the same `folderId` (`update`). */
  createFolder(input: MindooDBAppCreateFolderInput): Promise<MindooDBAppFilingFolder>;
  /** Change name, parent, role or design (`update`). */
  updateFolder(folderId: string, changes: Partial<Omit<MindooDBAppCreateFolderInput, "folderId">>): Promise<void>;
  /** Rename a folder; filed rows do not change, views categorize by folder id (`update`). */
  renameFolder(folderId: string, name: string): Promise<void>;
  /**
   * Delete a folder (`update`). Documents are removed from it unless
   * `keepFiling` is set (their memberships then stay hidden until a folder
   * with the same id is created again).
   */
  deleteFolder(folderId: string, options?: { keepFiling?: boolean }): Promise<void>;
  /** A folder, or `null` when unknown or deleted (`read`). */
  getFolder(folderId: string): Promise<MindooDBAppFilingFolder | null>;
  /** All folders of the store (`read`). */
  listFolders(): Promise<MindooDBAppFilingFolder[]>;
  /**
   * Take deleted documents out of all their folders (`update`). Only
   * documents that are really deleted, and deleted longer ago than the grace
   * period (default 30 days, so an undelete keeps the folders); documents
   * the user cannot read are never touched. Documents of the filing
   * database are also cleaned up automatically; pass `databaseIds` to check
   * filed documents of other mapped databases too.
   */
  prune(options?: { databaseIds?: string[]; gracePeriodMs?: number }): Promise<MindooDBAppFilingPruneResult>;
}

/** Result of {@link MindooDBAppFilingApi.prune}. */
export interface MindooDBAppFilingPruneResult {
  /** Documents taken out of all their folders. */
  removed: number;
  /** Deleted documents still within the grace period. */
  pending: number;
}

/** A filing store joined into a view (see {@link MindooDBAppCreateViewNavigatorInput.filingStores}). */
export interface MindooDBAppViewFilingStore {
  /** Name the view's expressions use: `v.folders(name)`, `v.inFolder(name, …)`. */
  name: string;
  /** Binding id of the filing database. */
  databaseId: string;
  /** Filing store in that database (`database.filing(store)`). */
  store: string;
}

export interface MindooDBAppDatabase {
  /** Metadata (id, title, role, granted capabilities) of this database binding. */
  info(): Promise<MindooDBAppDatabaseInfo>;
  documents: MindooDBAppDocumentApi;
  attachments: MindooDBAppAttachmentApi;
  /**
   * Signing, timestamping and directory lookups.
   *
   * These hang off a database rather than the session because each one is
   * granted per binding and resolves through that binding's tenant — the
   * signing identity, the server that proxies timestamps and the directory
   * being quoted are all the tenant's, not the app's.
   */
  identity: MindooDBAppIdentityApi;
  timestamps: MindooDBAppTimestampApi;
  directory: MindooDBAppDirectoryApi;
  /** Colleagues' busy times (`calendar.freeBusy`); requires the `freebusy` capability. */
  calendar: MindooDBAppCalendarApi;
  /**
   * Mailbox, calendar and contacts with group keys, and their delegation
   * (`mail.*`); requires the `maildelegation` capability.
   */
  mail: MindooDBAppMailApi;
  /**
   * Folders for people outside the tenant, kept up to date by the team, with
   * hand-ins (`guestFolders.*`); requires the `guestfolders` capability on a
   * shared ticket database (`gfolders_<name>`).
   */
  guestFolders: MindooDBAppGuestFolderApi;
  /**
   * Read the database's full-text index configuration from the synced
   * `dbsetup` document. Resolves to `null` when full-text indexing has
   * never been configured. Requires the `read` capability.
   */
  getFulltextSetup(): Promise<MindooDBAppFulltextSetup | null>;
  /**
   * Write the database's full-text index configuration (persisted in the
   * synced `dbsetup` document, so it applies on every replica; each device
   * builds its own local index). Pass `null` to remove the configuration
   * (disables indexing). Typically called once during app setup, e.g.
   * `setFulltextSetup({ enabled: true, attachments: true })`.
   *
   * Requires the `update` capability; the change is idempotent, so calling
   * it on every app start with the same config is fine (no-op write when
   * nothing changed).
   */
  setFulltextSetup(config: MindooDBAppFulltextSetup | null): Promise<void>;
  /**
   * Read the database's attachment extraction configuration from the
   * synced `dbsetup` document. Resolves to `null` when extraction has
   * never been configured. Requires the `read` capability.
   */
  getExtractionSetup(): Promise<MindooDBAppExtractionSetup | null>;
  /**
   * Write the database's attachment extraction configuration (persisted
   * in the synced `dbsetup` document). Enables host-side extraction
   * services (e.g. Haven's OCR): extracted text is persisted at the
   * attachment entry and syncs with the document, so every replica can
   * search it without re-extracting. Pass `null` to remove the
   * configuration.
   *
   * Requires the `update` capability; idempotent like
   * {@link setFulltextSetup}.
   */
  setExtractionSetup(config: MindooDBAppExtractionSetup | null): Promise<void>;
  /**
   * Read the database's document summary buffer configuration from the
   * synced `dbsetup` document. Resolves to `null` when it has never been
   * configured (the host then uses the default auto-include config).
   * Requires the `read` capability.
   */
  getSummarySetup(): Promise<MindooDBAppSummarySetup | null>;
  /**
   * Write the database's document summary buffer configuration (persisted
   * in the synced `dbsetup` document, so it applies on every replica). A
   * change triggers a resumable background re-extraction; documents are
   * never rewritten, and queries report `coverage: "rebuilding"` until it
   * finishes. Pass `null` to fall back to the default auto-include config.
   *
   * Typical use: `include` nested fields a list UI needs (e.g. an array of
   * objects), so `documents.query` can return them instead of the app
   * calling `documents.get` per document.
   *
   * Requires the `update` capability; idempotent like
   * {@link setFulltextSetup}.
   */
  setSummarySetup(config: MindooDBAppSummarySetup | null): Promise<void>;
  /**
   * The filing store `store` of this database: folders plus the documents
   * filed into them, without changing the documents (see
   * {@link MindooDBAppFilingApi}). Synchronous — calls go to the host when
   * used.
   */
  filing(store: string): MindooDBAppFilingApi;
  /**
   * Who changed what in this database, as Haven's change feeds show it
   * (see `activity` in haven-app.json). Requires the `read` capability;
   * hosts without feeds answer with an empty page.
   */
  activity: MindooDBAppActivityApi;
}

/** One document an activity event touched, with the revisions around the event. */
export interface MindooDBAppActivityEventDoc {
  docId: string;
  /** Revisions the event's first changes were written on top of (empty: created in the event). Pass to `documents.getAtHeads`. */
  before: MindooDBAppDocumentRevisionId[];
  /** Revisions of the document right after the event. */
  after: MindooDBAppDocumentRevisionId[];
  /** Number of stored changes of this document in the event. */
  changes: number;
  /** The part's fields its rule keeps (`activity.parts[].fields`), e.g. a node's title. */
  fields?: Record<string, unknown>;
}

/**
 * One line of a change feed: changes of one subject (a document as users see
 * it, e.g. a Word document with its chunks) by one person in one sitting, or
 * a business event from a field change (`highlight`).
 */
export interface MindooDBAppActivityEvent {
  id: string;
  subjectDocId: string;
  /** Id of the `activity.subjects` rule that matched. */
  kind?: string;
  /** `create`, `edit`, `delete`, `restore`, a part verb (`comment`) or a field event id (`won`). */
  verb: string;
  /** Field snapshot of the subject (`title` and the rule's `fields`). */
  fields: Record<string, unknown>;
  actor: {
    username?: string;
    displayName?: string;
    /** The person using the app (from any of their devices). */
    isMe: boolean;
  };
  /** First and last change (trusted time: witness time when witnessed). */
  from: number;
  to: number;
  /** Every change was witnessed by a trusted server. */
  trusted: boolean;
  /** Number of stored changes in the event. */
  changes: number;
  docs: MindooDBAppActivityEventDoc[];
  highlight?: boolean;
}

/** Options for {@link MindooDBAppActivityApi.list}. */
export interface MindooDBAppActivityListOptions {
  /** Only events of this subject (the history of one document, deal, …). */
  subjectDocId?: string;
  /** Only events whose last change is at or after this time. */
  since?: number;
  /** `nextCursor` of the previous page. */
  cursor?: string | null;
  /** Default 50, at most 200. */
  limit?: number;
  /** Include the person's own changes (default `false`). */
  includeOwn?: boolean;
}

export interface MindooDBAppActivityPage {
  /** Newest first. */
  events: MindooDBAppActivityEvent[];
  nextCursor: string | null;
}

/** `database.activity`. */
export interface MindooDBAppActivityApi {
  list(options?: MindooDBAppActivityListOptions): Promise<MindooDBAppActivityPage>;
  /**
   * The event behind a link target `changes=<ref>` (`links.onOpened`): which
   * documents changed and their revisions before and after, so the app can
   * show and focus the change. `null` when the event is unknown here (feeds
   * are local to a device).
   */
  getChange(ref: string): Promise<MindooDBAppActivityEvent | null>;
}

/** Request to open a host-owned encrypted channel to a tenant-joined service. */
export interface MindooDBAppSealedChannelOpenInput {
  /** Binding whose `sealedchannel` capability authorises the channel. */
  databaseId: string;
  /**
   * Base URL of the service, e.g. `https://bridge.example.com`. Must be
   * `https:` unless it is a loopback host, and carries no path, query or
   * fragment.
   */
  baseUrl: string;
}

/**
 * Outcome of {@link MindooDBAppSession.openSealedChannel}.
 *
 * Declining is an ordinary outcome, not an error, so an app can tell "the user
 * said no" from "the handshake failed" without inspecting error strings.
 */
export type MindooDBAppSealedChannelOpenResult =
  | {
      ok: true;
      /** Handle for {@link MindooDBAppSession.sealedChannelRequest}. Not a secret. */
      channelId: string;
      /** Tenant username the far side authenticated this channel as. */
      username: string;
      /** Epoch milliseconds after which the far side stops accepting the channel. */
      expiresAt: number;
    }
  | {
      ok: false;
      reason: "declined";
    };

/** The media gateway for calls, see {@link MindooDBAppSession.getMediaGateway}. */
export interface MindooDBAppMediaGateway {
  /** Origin of the gateway, e.g. `https://calls.example.com`. */
  gatewayUrl: string;
  /** Origins of the media server(s) the gateway's access tokens are for, e.g. `wss://media.example.com`. */
  mediaUrls: string[];
  /** `tenant`: named by the tenant's admin. `host`: the host's own fallback. */
  source: "tenant" | "host";
}

/**
 * The tenant's event and booking gateway, see
 * {@link MindooDBAppSession.getEventGateway}.
 */
export interface MindooDBAppEventGateway {
  /** Origin of the gateway, e.g. `https://eventgw1.example.com`. */
  gatewayUrl: string;
  /**
   * Address of the tenant's Mindoo Events website, for "Open", "Copy link"
   * and QR codes, e.g. `https://e-acme.eventgw1.example.com` or an own domain
   * the admin set. `null` when it is not known (a gateway without fixed site
   * names, and no address in the tenant policy).
   */
  eventsUrl: string | null;
  /** Address of the tenant's Mindoo Booking website, like {@link eventsUrl}. */
  bookingUrl: string | null;
  /**
   * The host the fixed site names live under on a shared gateway
   * (`e-<tenantId>.<siteBaseHost>`), when the host knows it.
   */
  siteBaseHost?: string;
  /**
   * The gateway's MindooDB user in the tenant directory, as a canonical name
   * (`CN=events-gateway/O=acme`), when the host knows it. Pass it as is to
   * `documents.addRecipients` (e.g. to put the gateway into a website's key
   * group so it can read and publish the site). Absent on hosts that do not
   * tell it, and when the gateway has not joined the tenant yet.
   */
  gatewayUsername?: string;
  /** The tenant the app runs in. */
  tenantId: string;
}

/** One request over an open sealed channel. */
export interface MindooDBAppSealedChannelRequestInput {
  channelId: string;
  /** Path below the channel's base URL, e.g. `/jmap/api`. */
  path: string;
  /** JSON-serialisable body. Sealed by the host before it leaves the device. */
  payload: unknown;
}

/**
 * Small key/value store the host keeps on the app's behalf.
 *
 * Scoped to the app *registration*, so two registrations of the same app do not see each
 * other's keys, and the data survives a bundle update. Values are strings; the host
 * enforces a per-value and a total byte budget and rejects writes beyond it with a
 * `quota-exceeded` bridge error.
 *
 * This exists because a hosted app runs in an opaque origin where `localStorage` is not
 * available. It is meant for preferences and similar small state — documents belong in a
 * database, not here.
 */
export interface MindooDBAppStorageApi {
  /**
   * Read many keys in one round trip. Without `prefixes` it returns everything the app
   * has stored.
   *
   * Apps that replace synchronous `localStorage` access need the whole working set up
   * front, and doing that as one call instead of N keeps it to a single boot round trip.
   */
  snapshot(options?: { prefixes?: string[] }): Promise<Record<string, string>>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  keys(options?: { prefix?: string }): Promise<string[]>;
  /** Remove every key, or only those starting with `prefix`. */
  clear(options?: { prefix?: string }): Promise<void>;
}

export interface MindooDBAppProposeAppInput {
  /**
   * Origin of the app to install, or the full `haven-app.json` URL. Haven reads the
   * definition from there itself.
   */
  url: string;
  /** Suggested label. The user sees the publisher's own label alongside it. */
  label?: string;
}

/**
 * A place in Haven's tenant settings an app can send the user to with
 * {@link MindooDBAppSession.openSettings}, for a setup step that happens in Haven:
 * - `server`: put the tenant on a MindooDB server ("Transfer to a server"); a tenant
 *   that exists only on this device cannot have an event and booking gateway.
 * - `eventGateway`: the tenant's event and booking gateway (address, server, keys).
 * - `eventGatewayMail`: how that gateway sends mail.
 * - `keyDistribution`: the distribution of one named key (`keyId`), to add colleagues.
 */
export type MindooDBAppSettingsTarget = "server" | "eventGateway" | "eventGatewayMail" | "keyDistribution";

export interface MindooDBAppOpenSettingsInput {
  target: MindooDBAppSettingsTarget;
  /**
   * For `keyDistribution`: the key, e.g. `evgw_events`, `bkgw_booking` or a website key
   * `cmsweb_<database>` (other key ids are refused).
   */
  keyId?: string;
}

/**
 * What became of {@link MindooDBAppSession.openSettings}:
 * - `opened`: the page shows, for an admin with the dialog open.
 * - `notAdmin`: the user is no admin of the tenant; Haven shows the tenant's overview.
 *   `admin` names the tenant admin when Haven knows it, for "ask … to do this".
 * - `unavailable`: an older Haven, a build that hides the page, or no tenant.
 */
export interface MindooDBAppOpenSettingsResult {
  status: "opened" | "notAdmin" | "unavailable";
  admin?: string;
  message?: string;
}

/** Which declared databases {@link MindooDBAppSession.requestDatabases} asks for. */
export interface MindooDBAppRequestDatabasesInput {
  /** Logical database ids from the app's definition; default: every one not mapped yet. */
  databaseIds?: string[];
}

/**
 * What became of {@link MindooDBAppSession.requestDatabases}:
 * - `granted`: the user agreed; `granted` lists the new databases. Open the app again
 *   to use them (`relaunch: true`).
 * - `unchanged`: nothing to ask for, everything is mapped already.
 * - `declined`: the user said no.
 * - `unavailable`: an older Haven, or the definition could not be read; `message` says why.
 */
export interface MindooDBAppRequestDatabasesResult {
  status: "granted" | "unchanged" | "declined" | "unavailable";
  granted: string[];
  relaunch?: boolean;
  message?: string;
}

export type MindooDBAppProposeAppResult =
  | {
      ok: true;
      /** The app id Haven registered. */
      appId: string;
      /** The registration instance id, stable across later updates of this app. */
      appInstanceId: string;
      label: string;
      /**
       * Non-fatal problems from the install, such as a database that could not be
       * created. The app is registered; these still need the user's attention.
       */
      warnings: string[];
    }
  | {
      ok: false;
      /** `declined` — the user said no. `unavailable` — the definition could not be read. */
      reason: "declined" | "unavailable";
      message?: string;
    };

/**
 * The Haven installation this app runs in, from {@link MindooDBAppSession.getDevice}.
 *
 * Lets an app tell its devices apart, e.g. to let only the device where the
 * user pressed "Send" send a queued message.
 */
export interface MindooDBAppDeviceInfo {
  /**
   * Stable for this app on this Haven installation; another app sees a
   * different id for the same device, and a restored backup gets a new one.
   * Not a secret.
   */
  id: string;
  /** For people, e.g. "Haven Desktop (macOS)". Not unique. */
  label: string;
  platform: "browser" | "desktop" | "ios" | "android";
}

/** Connected session between the running app and the Haven host. */
export interface MindooDBAppSession {
  /**
   * The full launch context supplied by Haven: runtime, theme, viewport,
   * locale, user, tenant, launch parameters, plus the databases and views
   * mapped to this app. Cached — repeated calls do not hit the host again.
   */
  getLaunchContext(): Promise<MindooDBAppLaunchContext>;
  /**
   * Open an end-to-end encrypted channel to a service that has joined the
   * user's tenant, such as a mail bridge.
   *
   * Haven performs the key exchange with the user's identity key and keeps the
   * resulting AES key host-side, so the app sends and receives plain JSON and
   * never handles key material. Requires the `sealedchannel` capability on
   * `databaseId` plus the user's consent for the target origin.
   *
   * Resolves with `ok: false` when the user declines — an ordinary outcome, not
   * an error.
   */
  openSealedChannel(
    input: MindooDBAppSealedChannelOpenInput,
  ): Promise<MindooDBAppSealedChannelOpenResult>;
  /**
   * Send `payload` through an open channel and return the decrypted reply.
   * `path` is resolved against the channel's base URL and may not escape it.
   */
  sealedChannelRequest<T = unknown>(input: MindooDBAppSealedChannelRequestInput): Promise<T>;
  /** Discard a channel and its key. Idempotent. */
  closeSealedChannel(channelId: string): Promise<void>;
  /**
   * Product license identifiers active for the current Haven user, for apps
   * that gate features on licensing.
   */
  getLicensedProducts(): Promise<string[]>;
  /**
   * Opens one of Haven's own screens for an app that is Haven's whole UI (a kiosk
   * start app of a customer build, see {@link MindooDBAppHostProfile}): `"sync"`
   * shows as a dialog over this app, `"preferences"` as Haven's settings page
   * (Haven's handle leads back). The app keeps running either way. Resolves once
   * the screen shows.
   *
   * Rejects with `forbidden` when the host's build hides that screen, and fails on
   * hosts that predate the method: offer such an entry only after a first call
   * succeeded, or catch and hide it.
   */
  openHavenView(view: MindooDBAppHavenView): Promise<void>;
  /**
   * The media gateway for calls in the tenant this app runs in, or `null` when
   * there is none (and on hosts that predate the method).
   *
   * The tenant's admin names the gateway in the tenant directory; a host may
   * fall back to a gateway of its own. Ask it for access to a call over a
   * sealed channel ({@link openSealedChannel} with `gatewayUrl` as the base
   * URL), then connect to the media server it answers with. The host lets the
   * app reach the listed `mediaUrls`; an app does not have to declare them in
   * its network allowlist.
   */
  getMediaGateway(): Promise<MindooDBAppMediaGateway | null>;
  /**
   * The event and booking gateway of the tenant this app runs in (Mindoo
   * Events, Mindoo Booking), or `null` when the tenant names none (and on
   * hosts that predate the method).
   *
   * `eventsUrl` and `bookingUrl` are the addresses to show for "Open", "Copy
   * link" and QR codes: what the tenant's admin set in the tenant policy (an
   * own domain behind a reverse proxy, or the fixed name), else the fixed
   * name the host computed from the gateway's base host and the tenant id
   * ({@link eventSiteOrigin}).
   *
   * `gatewayUsername` names the gateway's member in the tenant directory
   * (canonical, `CN=…/O=…`), for granting it access to a sealed group with
   * `documents.addRecipients`.
   */
  getEventGateway(): Promise<MindooDBAppEventGateway | null>;
  /**
   * This Haven installation, as seen by this app. `null` on hosts that do
   * not provide it.
   */
  getDevice(): Promise<MindooDBAppDeviceInfo | null>;
  /**
   * The databases visible to this app together with their granted
   * capabilities. Same data as `launchContext.databases`, re-fetched from
   * the host.
   */
  listDatabases(): Promise<MindooDBAppDatabaseInfo[]>;
  /**
   * Open one of the granted databases by its binding id (from
   * {@link listDatabases} / the launch context) and get the `documents` and
   * `attachments` APIs for it. With `options.timeTravelDate` the handle is a
   * read-only snapshot of that moment (see {@link MindooDBAppOpenDatabaseOptions}).
   */
  openDatabase(databaseId: string, options?: MindooDBAppOpenDatabaseOptions): Promise<MindooDBAppDatabase>;
  /**
   * One ad-hoc query over several databases: the rows of every source in
   * one order, counted and paged together (`limit`, `offset`, and
   * `after`/`nextCursor` across all sources), each row tagged with its
   * source's {@link MindooDBAppQueryRow.origin}. Rows with equal sort values
   * are ordered by document id, then origin. Filters, sorting, `text` and
   * projection work as in `documents.query()`; `include` is not supported.
   * Requires the `read` capability on every source.
   *
   * Requires a host with MindooDB `queryAcross()`; older hosts reject the
   * call with `unsupported`.
   */
  queryAcross(
    sources: MindooDBAppQueryAcrossSource[],
    query?: Omit<MindooDBAppDocumentQuery, "include" | "related">,
  ): Promise<MindooDBAppQueryResult>;
  /**
   * Legacy polling/delta-sync path: list documents that changed across all
   * granted databases since a view cursor previously obtained from
   * `navigator.getViewCursor()` / `refresh()`. Prefer the push-based
   * `navigator.onDidUpdate()` and `documents.liveQuery()` for keeping UI
   * current; this remains useful for app-side derived state that needs an
   * explicit multi-database checkpoint.
   */
  listDocumentsSinceViewCursor(
    cursor: string | null,
  ): Promise<MindooDBAppViewCursorDocumentListResult>;
  /**
   * Create an app-defined (multi-database) view from a
   * `MindooDBAppViewDefinition` and immediately open a navigator on it.
   * The host builds the view summary-first (see
   * {@link MindooDBAppCreateViewNavigatorInput.useFullDocuments}) and keeps
   * it live-bound to the source databases. Requires the `views` capability
   * on every referenced database. Dispose the navigator when done.
   */
  createViewNavigator(
    input: MindooDBAppCreateViewNavigatorInput,
  ): Promise<MindooDBAppViewNavigator>;
  /**
   * Open a navigator on a Haven-configured view mapping (from
   * `launchContext.views`, referenced by its `id`). Requires the `read`
   * capability on the view's source databases. Dispose the navigator when
   * done.
   */
  openViewNavigator(
    viewId: string,
    options?: MindooDBAppViewNavigatorOpenOptions,
  ): Promise<MindooDBAppViewNavigator>;
  /**
   * Ask Haven to install another app from its own origin.
   *
   * Requires the registration-level `proposeapps` permission, and even then this
   * only *asks*: Haven fetches `haven-app.json` from `url` itself, shows the user
   * the origin, the permissions, the network allowlist and the databases the app
   * would get, and installs nothing unless they confirm.
   *
   * The app passes a URL and nothing else. It cannot supply the definition inline,
   * choose the tenant, or name a physical database — which is what keeps a proposer
   * from describing one app and installing another.
   *
   * Resolves with `ok: false` when the user declines or the definition could not be
   * read — ordinary outcomes, not errors.
   */
  proposeApp(input: MindooDBAppProposeAppInput): Promise<MindooDBAppProposeAppResult>;
  /**
   * Asks for databases the app's own `haven-app.json` declares but this installation
   * does not map yet, e.g. after an update that added one (an update never widens what
   * the user granted). Haven reads the definition itself, shows the user what the app
   * would get and maps nothing without their yes. The app sees new databases only after
   * it is opened again (`relaunch`).
   */
  requestDatabases(input?: MindooDBAppRequestDatabasesInput): Promise<MindooDBAppRequestDatabasesResult>;
  /**
   * Sends the user to the place in Haven's tenant settings where a setup step happens
   * (e.g. a Mindoo Events checklist: put the tenant on a server, connect the event
   * gateway, add colleagues to the key distribution). For an admin Haven opens the
   * dialog; every change is still made and confirmed there by the user, nothing is
   * changed by this call. A member gets the tenant's overview and `notAdmin`.
   */
  openSettings(input: MindooDBAppOpenSettingsInput): Promise<MindooDBAppOpenSettingsResult>;
  menus: MindooDBAppMenuApi;
  /** Copy and paste through Haven. See {@link MindooDBAppClipboardApi}. */
  clipboard: MindooDBAppClipboardApi;
  /** Gateway keys the app declares: status and the admin's setup in Haven. */
  keys: MindooDBAppKeysApi;
  /** Components (embeddable editors) that installed apps offer. */
  components: MindooDBAppComponentsApi;
  /** Show another app's component inside this app. */
  embeds: MindooDBAppEmbedsApi;
  /** Only meaningful when this launch is itself an embedded component. */
  embedding: MindooDBAppEmbeddingApi;
  /** Host-owned cross-iframe drag. Iframe-only; copy-only in v1. */
  drag: MindooDBAppDragApi;
  /**
   * Host-backed key/value storage for this app registration. Usable in both hosting
   * modes; required in `"hosted"` mode, where `localStorage` throws.
   */
  storage: MindooDBAppStorageApi;
  /**
   * Subscribe to host-pushed theme changes (light/dark mode and preset).
   * The initial theme is in `launchContext.theme`. Returns an unsubscribe
   * function.
   */
  onThemeChange(listener: (theme: MindooDBAppHostTheme) => void): () => void;
  /**
   * Subscribe to host-pushed iframe viewport size changes. Only fires for
   * `runtime === "iframe"` (window-mode apps observe their own window).
   * Returns an unsubscribe function.
   */
  onViewportChange(
    listener: (viewport: MindooDBAppViewport) => void,
  ): () => void;
  /**
   * Subscribe to host-pushed UI preference changes (e.g. iOS multitasking
   * optimizations). The initial value is in `launchContext.uiPreferences`.
   * Returns an unsubscribe function.
   */
  onUiPreferencesChange(
    listener: (uiPreferences: MindooDBAppUiPreferences) => void,
  ): () => void;
  /**
   * Subscribe to host-pushed UI language changes. The listener receives the
   * new BCP-47 language tag (e.g. `"de"`). Returns an unsubscribe function.
   */
  onLocaleChange(listener: (locale: string) => void): () => void;
  /**
   * Receive content the user hands to this app: files from the share sheet,
   * "open with", the Files import folder, or dropped/picked in Haven. The app
   * declares what it takes in its definition's `accepts`; Haven only offers it
   * for matching content and only after the user picked it.
   *
   * Register once, early: Haven waits for a handler before it delivers, so a
   * launch started for a delivery receives it as soon as this is called.
   * Content arriving before that is held and handed over on registration.
   * Returns an unsubscribe function.
   */
  onIncomingContent(handler: MindooDBAppIncomingContentHandler): () => void;
  /**
   * Reminders as local notifications (Haven's native app; `unsupported`
   * elsewhere). See {@link MindooDBAppRemindersApi}.
   */
  reminders: MindooDBAppRemindersApi;
  /**
   * Handwriting recognition on the device (Haven's native app; `unsupported`
   * elsewhere). See {@link MindooDBAppInkApi}.
   */
  ink: MindooDBAppInkApi;
  /**
   * Database families: one database per room, project or class, opened at runtime
   * and kept on the person's devices by subscription. See
   * {@link MindooDBAppDatabaseFamiliesApi}.
   */
  families: MindooDBAppDatabaseFamiliesApi;
  /**
   * Content from outside (HTML mail) under Haven's policy, e.g. with remote
   * images the app's own policy blocks. See {@link MindooDBAppForeignContentApi}.
   */
  foreignContent: MindooDBAppForeignContentApi;
  /** Quick actions from `actions` (iOS Shortcuts, Action Button). See {@link MindooDBAppActionsApi}. */
  actions: MindooDBAppActionsApi;
  /** Work Haven asks for while the app is closed (`backgroundTasks`). See {@link MindooDBAppBackgroundTasksApi}. */
  backgroundTasks: MindooDBAppBackgroundTasksApi;
  /** Links to the app's documents that open in Haven. See {@link MindooDBAppLinksApi}. */
  links: MindooDBAppLinksApi;
  /** Content sent to other apps ("Send to Chat"). See {@link MindooDBAppSendApi}. */
  apps: MindooDBAppSendApi;
  /** Haven's shelf: items the user put aside, picked for this app. See {@link MindooDBAppShelfApi}. */
  shelf: MindooDBAppShelfApi;
  /** Ephemeral messages per database ("is typing", presence). See {@link MindooDBAppLiveApi}. */
  live: MindooDBAppLiveApi;
  /** Guests from outside the tenant in calls. See {@link MindooDBAppGuestsApi}. */
  guests: MindooDBAppGuestsApi;
  /** Files handed directly to another person's device, never stored. See {@link MindooDBAppTransferApi}. */
  transfer: MindooDBAppTransferApi;
  /**
   * Mail, calendar and contacts accounts the user connected in Haven, reached
   * through JMAP. See {@link MindooDBAppAccountsApi}.
   */
  accounts: MindooDBAppAccountsApi;
  /** PDF services that need the user, such as signing with a certificate. */
  pdf: MindooDBAppPdfApi;
  /** Hand files to the user's other apps through the system share sheet. */
  files: MindooDBAppFilesApi;
  /**
   * Large files on this device, kept encrypted by Haven for this app. See
   * {@link MindooDBAppLocalFilesApi}.
   */
  localFiles: MindooDBAppLocalFilesApi;
  /**
   * Run work before the host tears this launch down, e.g. flushing buffered writes.
   *
   * The host waits for all registered listeners to settle, but only for a short grace
   * period — return quickly and do not start new work here. A rejected listener is logged
   * and does not stop the teardown. Returns an unsubscribe function.
   *
   * This does not fire when the browser tab itself goes away; a crash or a killed tab can
   * still lose whatever was buffered.
   */
  onBeforeClose(listener: () => void | Promise<void>): () => void;
  /**
   * Ask Haven to treat this launch as the focused surface.
   *
   * A click inside the iframe already does this. Call it when the app should
   * take focus without a click, for example after the user picks this app
   * from an in-app list.
   */
  requestHostFocus(): Promise<void>;
  /**
   * True only when this launch is the surface the user is looking at: the
   * focused tile on the active workspace page, or this launch open as a
   * standalone runner. A background tile, another page, or another app is
   * false. Use this before `notify()` so a long task stays quiet while the
   * user is already looking at the app.
   */
  hasHostFocus(): Promise<boolean>;
  /**
   * Fires when {@link hasHostFocus} would change, so a long task can decide
   * whether to notify without polling. Returns an unsubscribe function.
   */
  onHostFocusChange(listener: (focused: boolean) => void): () => void;
  /**
   * Let this app's frame run under the device's unsafe areas (on an iPhone:
   * behind the Dynamic Island and the home indicator) where Haven shows it
   * full screen, instead of Haven keeping clear of them. The app then pads its
   * own top and bottom bars by `viewport.safeAreaInsets`, most simply with the
   * CSS variables the SDK keeps current:
   * `var(--mindoodb-safe-area-top, env(safe-area-inset-top))` and so on.
   *
   * Resolves `true` when the host honours it, `false` on hosts that predate
   * it (the frame then stays clear of the unsafe areas and the variables stay
   * `0px`).
   */
  setEdgeToEdge(enabled: boolean): Promise<boolean>;
  /**
   * Ask Haven to keep this app visible in a small floating window while the
   * user works in another app or another part of Haven, for example during a
   * call. The frame keeps running either way; this only decides whether it is
   * shown. Haven moves the frame (it is not reloaded), so the app sees a small
   * viewport and gets {@link onFloatingChange}`(true)`; it should then show
   * only what matters (the call), without navigation. The user can hide the
   * window or go back to the app from its title bar. Ask again with
   * `enabled: false` when the reason is gone (the call ended).
   *
   * Resolves `true` when the host supports it, `false` on older hosts.
   */
  setFloating(input: MindooDBAppFloatingInput): Promise<boolean>;
  /**
   * Fires when Haven starts or stops showing this launch in the floating
   * window. Returns an unsubscribe function.
   */
  onFloatingChange(listener: (floating: boolean) => void): () => void;
  /**
   * Fires after the user took back changes to documents: an AI agent worked in
   * the app, Haven collected its changes (and the user's own in this window) in
   * a draft, and the user discarded some of them. The app is not reloaded.
   *
   * Views and live queries show the result by themselves, before this fires.
   * An editor that holds a document in memory acts here: close it when the
   * document was `removed`; when it was `restored`, load the document anew and
   * replace the content instead of merging it. Changes, heads and Automerge
   * replicas from before must not be written any more: they would bring back
   * what the user discarded. Input not saved yet belongs to the old state too;
   * offer to keep it as a new document or a copy rather than saving it over
   * the document.
   *
   * Haven asks an app without a listener to save (`onBeforeClose`) before the
   * discard and reloads its frame afterwards, so register the listener right
   * after connecting. Older hosts never fire it. Returns an unsubscribe function.
   */
  onDocumentsReverted(listener: (event: MindooDBAppDocumentsRevertedEvent) => void): () => void;
  /**
   * Ask Haven to show a notice. The headline is the app name Haven already
   * knows; `text` is the body. Pass the same `id` to update that notice in
   * place. Omit `id` to add a new notice. A notice from this launch cannot
   * replace one from another launch.
   */
  notify(input: MindooDBAppNotifyInput): Promise<MindooDBAppNotifyResult>;
  /**
   * Offer operations to AI agents through Haven. Absent on hosts that predate
   * agent tools, so check before use.
   */
  agent?: MindooDBAppAgentApi;
  /**
   * Tear down the session: close the bridge port and release all host-side
   * resources of this launch (navigators, live queries, streams). The
   * session object is unusable afterwards.
   */
  disconnect(): Promise<void>;
}

/** Root SDK bridge object used to establish a session. */
export interface MindooDBAppBridge {
  /**
   * Perform the `postMessage` handshake with the Haven host and resolve
   * with a connected session. Reads the `mindoodbAppLaunchId` query
   * parameter injected by Haven when `options.launchId` is omitted; rejects
   * when no host answers within `connectTimeoutMs`.
   */
  connect(
    options?: MindooDBAppBridgeConnectOptions,
  ): Promise<MindooDBAppSession>;
}
