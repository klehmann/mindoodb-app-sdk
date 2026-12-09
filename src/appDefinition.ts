/**
 * Shared description of a deployed application, served by the app itself from its own
 * origin as `haven-app.json`.
 *
 * This is the publisher contract: one URL is enough to install an app. Haven fetches
 * this file, shows the user what it asks for, and turns it into an app registration —
 * label, permissions, and the databases the app needs.
 *
 * The definition deliberately carries no tenant ids, no physical database targets, and
 * no identity: those belong to the installing Haven, not to the publisher. A publisher
 * names a *logical* database ("notes") and may suggest a physical id; Haven decides
 * which tenant it lands in.
 *
 * Note for maintainers: Haven validates `haven-app.json` with its own copy of these
 * rules (`features/apps/lib/appDefinition.ts`) because a Haven release runs against a
 * published SDK version, not the workspace source. Both sides must stay wire
 * compatible; add fields as optional and never repurpose an existing name.
 */

import { isMindooDBAppSupportsEntry } from "./inspection";
import { readMindooDBAppActivitySpec, type MindooDBAppActivitySpec } from "./activity";

/**
 * Work Haven may ask an app to do while nobody looks at it, declared in
 * `backgroundTasks` in haven-app.json. `"calendar"`: fetch the appointments of
 * the app's external accounts into its databases, so Haven's free/busy and
 * calendar sharing stay current while the app is closed (MindooMail).
 */
export type MindooDBAppBackgroundTaskKind = "calendar" | (string & {});

export const MINDOODB_APP_DEFINITION_FORMAT = "mindoodb.haven.app";
export const MINDOODB_APP_DEFINITION_VERSION = 1;

export const MINDOODB_APP_DEFINITION_FILE_NAME = "haven-app.json";

/**
 * Permissions a publisher may request. `read` is not listed because it is implied by a
 * database mapping existing at all.
 *
 * `sign` and `proposeapps` grant only the right to *ask*: Haven still runs a consent
 * dialog for every signature and every proposed app.
 */
export const MINDOODB_APP_DEFINITION_PERMISSIONS = [
  "write",
  "delete",
  "history",
  "attachments",
  "views",
  "sign",
  "timestamps",
  "directory",
  "freebusy",
  "calendarshare",
  "maildelegation",
  "securelinks",
  "guestfolders",
  "sealedchannel",
  "live",
  "proposeapps",
] as const;

export type MindooDBAppDefinitionPermission = (typeof MINDOODB_APP_DEFINITION_PERMISSIONS)[number];

/** Permissions that are properties of the app as a whole, not of one database. */
export const MINDOODB_APP_DEFINITION_REGISTRATION_PERMISSIONS = ["proposeapps"] as const;

export type MindooDBAppDefinitionRegistrationPermission =
  (typeof MINDOODB_APP_DEFINITION_REGISTRATION_PERMISSIONS)[number];

export interface MindooDBAppDefinitionDatabase {
  /**
   * The id the app passes to `session.openDatabase()`. Stable part of the app's own
   * source code, independent of where the data physically lives.
   */
  logicalDatabaseId: string;
  /**
   * Shown to the user during install and in sync settings. Defaults to
   * `logicalDatabaseId`. A string, or per-locale strings with an `en` fallback
   * (`{ "en": "Mailbox", "de": "Postfach" }`); hosts show the user's language.
   */
  label?: MindooDBAppLocalizedText;
  /**
   * Suggested physical database id. Haven may substitute a different one; the app must
   * never assume this value and always address the database by `logicalDatabaseId`.
   */
  databaseId?: string;
  /**
   * Requested per-database permissions. Registration-level permissions
   * (see {@link MINDOODB_APP_DEFINITION_REGISTRATION_PERMISSIONS}) do not belong here.
   */
  permissions?: MindooDBAppDefinitionPermission[];
  /**
   * Whether Haven should create the database during install when it does not
   * exist yet. Defaults to `true`, because an app that declares a database
   * needs it to start. Set `false` for a database the app only joins if the
   * user already has it.
   */
  create?: boolean;
  /**
   * A **database family**: not one database but any number of them from one
   * pattern, e.g. one per chat room. `databaseId` must contain
   * {@link MINDOODB_APP_FAMILY_MEMBER_PLACEHOLDER} exactly once (`"mchat_${id}"`);
   * the app picks the member id at runtime with
   * `session.families.open("<logicalDatabaseId>", memberId)`. The permissions apply
   * to every member, and the user grants them once for the whole family. Haven
   * creates nothing at install; a member comes into being when the app opens it.
   */
  family?: boolean;
}

/** The part of a family's `databaseId` that the member id replaces. */
export const MINDOODB_APP_FAMILY_MEMBER_PLACEHOLDER = "${id}";

/** Member ids of a database family: lowercase letters, digits and `_`, 1-64 characters. */
export const MINDOODB_APP_FAMILY_MEMBER_ID_PATTERN = /^[a-z0-9][a-z0-9_]{0,63}$/;

/** The binding id a family member is opened and addressed by: `<family>:<memberId>`. */
export function mindoodbAppFamilyBindingId(family: string, memberId: string): string {
  return `${family}:${memberId}`;
}

/** Splits a binding id from {@link mindoodbAppFamilyBindingId}; `null` for an ordinary database id. */
export function parseMindooDBAppFamilyBindingId(
  bindingId: string,
): { family: string; memberId: string } | null {
  const index = bindingId.indexOf(":");
  if (index <= 0) return null;
  const family = bindingId.slice(0, index);
  const memberId = bindingId.slice(index + 1);
  return MINDOODB_APP_FAMILY_MEMBER_ID_PATTERN.test(memberId) ? { family, memberId } : null;
}

/** The physical database id of one family member (`mchat_${id}` + `abc` = `mchat_abc`). */
export function resolveMindooDBAppFamilyDatabaseId(pattern: string, memberId: string): string {
  if (!MINDOODB_APP_FAMILY_MEMBER_ID_PATTERN.test(memberId)) {
    throw new Error(`Family member id "${memberId}" must match ${String(MINDOODB_APP_FAMILY_MEMBER_ID_PATTERN)}.`);
  }
  return pattern.split(MINDOODB_APP_FAMILY_MEMBER_PLACEHOLDER).join(memberId);
}

/** A gateway key the app declares, see {@link MindooDBAppDefinition.keys}. */
export interface MindooDBAppDefinitionKey {
  /** `bkgw_` or `evgw_` followed by 1-48 lowercase letters, digits or `_`. */
  keyId: string;
}

export interface MindooDBAppDefinition {
  format: typeof MINDOODB_APP_DEFINITION_FORMAT;
  formatVersion: number;
  /** Stable publisher-side identifier, e.g. `mindoodb-app-builder`. */
  appId: string;
  label: string;
  description?: string;
  /** Human-readable version, shown in the install dialog. */
  version?: string;
  /**
   * How the app wants to be launched. `iframe` is the default and correct for almost
   * every app; `window` exists for apps that cannot run framed.
   */
  runtime?: "iframe" | "window";
  /**
   * `external` keeps the app live at its own origin. `hosted` asks Haven to download
   * the built assets from `haven-bundle.json` on this same origin and serve them
   * locally, which also works offline.
   */
  hosting?: "external" | "hosted";
  /** Origins the app needs to reach at runtime. Shown to the user before install. */
  networkAllowlist?: string[];
  allowPopups?: boolean;
  allowCamera?: boolean;
  allowMicrophone?: boolean;
  allowGeolocation?: boolean;
  /** Lets the app write to the clipboard, e.g. for a "Copy" button. Reading stays denied. */
  allowClipboardWrite?: boolean;
  /**
   * Motion and orientation sensors (Permissions-Policy `accelerometer`, `gyroscope`,
   * `magnetometer`): `devicemotion`/`deviceorientation` events, e.g. to tilt a game or
   * read the compass. iOS still asks the user (`DeviceOrientationEvent.requestPermission`).
   */
  allowMotion?: boolean;
  /**
   * The user's installed fonts (Permissions-Policy `local-fonts`, `window.queryLocalFonts`),
   * e.g. to show documents in their real fonts. The browser still asks the user once.
   * Not needed for Haven: it delegates `local-fonts` to every app frame; only hosts that
   * gate it per app read this field.
   */
  allowLocalFonts?: boolean;
  /**
   * Capturing the screen or a window (Permissions-Policy `display-capture`,
   * `navigator.mediaDevices.getDisplayMedia`), e.g. to share a screen in a call. The
   * browser asks the user what to share every time.
   */
  allowScreenCapture?: boolean;
  allowWebRtc?: boolean;
  allowWorkers?: boolean;
  /**
   * Large files on the device through `session.localFiles` (offline maps, caches).
   * `true` or an object; the user still allows it per app. `purpose` explains why, per
   * language, in the consent. `backup`: `false` (default) keeps the files out of
   * Haven's backup, `true` includes all, `"perFile"` lets the app decide per file.
   */
  allowFiles?: boolean | MindooDBAppFilesPermission;
  /**
   * Prefix for the app's agent tools: `vega` turns `map_get` into `vega_map_get`.
   * Lowercase letters, digits and `_`, starting with a letter, at most 16 characters;
   * `haven` is reserved. Without it Haven derives a prefix from the app id or label.
   */
  agentToolPrefix?: string;
  /**
   * Gateway keys the app writes with (Mindoo Booking `bkgw_booking`, Mindoo Events
   * `evgw_events`), only `bkgw_…` and `evgw_…`. An app cannot create a named key itself;
   * Haven creates it for the user when the app starts, but only when nobody in the tenant
   * has a key with that id yet, and otherwise asks the user to get it from the admin.
   */
  keys?: MindooDBAppDefinitionKey[];
  /** Permissions that apply to the app itself rather than to one database. */
  permissions?: MindooDBAppDefinitionRegistrationPermission[];
  /** Static launch parameters the app expects in its launch context. */
  launchParameters?: Record<string, string>;
  /** `logicalDatabaseId` the app should open first. */
  defaultLaunchDatabaseId?: string;
  databases?: MindooDBAppDefinitionDatabase[];
  /**
   * Content this app can receive from the share sheet, "open with", the Files
   * import folder, or a drop/picker in Haven. Each entry is one choice in
   * Haven's "send to app" picker; the app gets it through
   * `session.onIncomingContent` with the entry's `id` as `acceptId`.
   */
  accepts?: MindooDBAppAcceptSpec[];
  /**
   * Quick actions the app offers outside itself: in Haven's native app they
   * show up in iOS Shortcuts ("Run Haven action"), so the user can put them on
   * the Action Button, Siri or a home-screen shortcut. Haven opens the app and
   * delivers the action through `session.actions.onInvoked`. Only the user
   * triggers them; a link or another app cannot, except for an action that
   * declares `links` (a mailto link while Haven is the device's mail app).
   * See {@link MindooDBAppActionSpec}.
   */
  actions?: MindooDBAppActionSpec[];
  /**
   * Work Haven may start the app for while nobody looks at it, e.g.
   * `["calendar"]`: in its background refresh (and now and then while Haven is
   * open and the app is closed) Haven starts the app without a window and
   * delivers the run through `session.backgroundTasks.onRun`. Kinds this Haven
   * does not know are ignored. See {@link MindooDBAppBackgroundTaskKind}.
   */
  backgroundTasks?: MindooDBAppBackgroundTaskKind[];
  /**
   * Editors this app offers to other apps. A host app (a CRM, a project file) asks
   * Haven for the components that fit a document and shows one embedded in its own
   * page; Haven runs this app in a sandbox that holds only that document and its
   * children. See {@link MindooDBAppComponentSpec}.
   */
  components?: MindooDBAppComponentSpec[];
  /**
   * Other apps whose components this app shows (a CRM showing editors, Vega showing
   * TeamGrid's spreadsheet). When this app is installed, Haven offers them in the
   * same step: required ones are installed with it, optional ones as the user picks,
   * and this app may show their components in its databases without asking again.
   * See {@link MindooDBAppUsedApp}.
   */
  uses?: MindooDBAppUsedApp[];
  /**
   * What a person sees before installing: the app's landing page when its URL is
   * opened directly, and Haven's setup wizard when it arrives through a shared link.
   * Display-only; nothing in here affects what the app is granted.
   */
  listing?: MindooDBAppDefinitionListing;
  /**
   * What AI agents learn about the app before they open it: what it is for, what its
   * agent tools can do, example requests and a longer how-to. Haven shows it through
   * `haven_apps_describe`. See {@link MindooDBAppAgentProfile}.
   */
  agent?: MindooDBAppAgentProfile;
  /**
   * Whether and how the app's documents appear in Haven's change feeds:
   * which document types are reported, which belong to which (a Word chunk
   * to its document), the line templates and what "More" opens. Apps without
   * it do not take part. See {@link MindooDBAppActivitySpec}.
   */
  activity?: MindooDBAppActivitySpec;
  /**
   * Pages for people outside the tenant (a speaker's folder, a client's document
   * list). A guest link that Haven issues for one of them opens the page inside the
   * guest host (haven-ext), which keeps keys and the PIN and gives the page only
   * what the link's tickets allow, through `mindoodb-app-sdk/guest`.
   * See {@link MindooDBAppGuestSpec}.
   */
  guest?: MindooDBAppGuestSpec;
}

/** `guest` in haven-app.json. */
export interface MindooDBAppGuestSpec {
  entries: MindooDBAppGuestEntry[];
}

/** One guest page of the app. */
export interface MindooDBAppGuestEntry {
  /** Lowercase letters, digits, `-` and `_`, at most 48; links name it. */
  id: string;
  /**
   * Path of the page on the app's public origin (`guest/speaker.html`), where its
   * haven-app.json lives: relative, no `..`, no query or fragment. The guest host
   * loads it from there, also for `hosting: "hosted"` apps; Haven issues no guest
   * page link for an app without a public origin.
   */
  path: string;
  title: MindooDBAppLocalizedText;
  /**
   * What the page may do; the host never gives it more, whatever the link carries.
   * `read`/`deposit`: folder links; `live`: call and chat links (knock, chat, call).
   */
  uses: Array<"read" | "deposit" | "live">;
  /** Logical databases (`databases[].logicalDatabaseId`) whose guest links may open this page. */
  databases: string[];
}

/**
 * Per-locale text: `en` is required and the fallback for every locale it does not
 * name. Unlike {@link MindooDBAppLocalizedText} a plain string is not accepted.
 */
export type MindooDBAppLocaleMap<T> = { en: T } & Record<string, T>;

/** One thing an agent can do with the app, and the tools it takes. */
export interface MindooDBAppAgentCapability {
  /** Stable id, unique within the profile. Lowercase letters, digits, `-` and `_`. */
  id: string;
  /** Short title, e.g. "Find, open and create maps". At most 80 characters. */
  title: MindooDBAppLocaleMap<string>;
  /**
   * The tools behind it, named as in `registerTools` (without the app's prefix):
   * `nodes_add`, not `vega_nodes_add`. Haven's own `haven_*` tools do not belong here.
   */
  tools: string[];
}

/**
 * The app as an agent should know it before opening it (`agent` in haven-app.json).
 * Everything here is text the publisher writes for agents; it grants nothing.
 */
export interface MindooDBAppAgentProfile {
  /** Neutral description in 1-3 sentences, at most 400 characters per locale. */
  summary: MindooDBAppLocaleMap<string>;
  /** 1-8 capabilities that together cover the app's agent tools. */
  capabilities: MindooDBAppAgentCapability[];
  /** Example requests a user might give an agent, per locale. */
  examples?: MindooDBAppLocaleMap<string[]>;
  /** What the app deliberately does not do, so an agent does not try. */
  limits?: MindooDBAppLocaleMap<string[]>;
  /**
   * Markdown how-to per locale (`agent/agent.en.md`): typical steps, where ids come
   * from, pitfalls. A path relative to haven-app.json, at most
   * {@link MINDOODB_APP_AGENT_GUIDE_MAX_BYTES} bytes.
   */
  guide?: MindooDBAppLocaleMap<string>;
}

/** One kind of content an app takes, as a choice in Haven's picker. */
export interface MindooDBAppAcceptSpec {
  /** Stable id, handed back as `acceptId`. Lowercase letters, digits, `-` and `_`. */
  id: string;
  /** What the choice does, e.g. "Attach to the open document". */
  label: MindooDBAppLocalizedText;
  /**
   * MIME patterns: `image/*`, `application/pdf`, `*\/*`. Use `text/plain`
   * for shared text and `text/uri-list` for shared links.
   */
  types: string[];
  /** Whether whole folders (with relative paths) are welcome. Default false. */
  folders?: boolean;
  /** Whether more than one item at once is welcome. Default true. */
  multiple?: boolean;
  /** Largest total size the app handles; larger deliveries are not offered. */
  maxBytes?: number;
}

/**
 * One quick action, e.g. "Start timer" or "New task". Haven lists it per
 * installed app (with the tenant's name when the app is installed more than
 * once) and hands the app its `id` when the user runs it.
 */
export interface MindooDBAppActionSpec {
  /** Stable id, handed back as `id`. Lowercase letters, digits, `-` and `_`. */
  id: string;
  /** Short title, e.g. "Start timer". Haven puts the app's name in front. */
  title: MindooDBAppLocalizedText;
  /** One sentence on what the action does, shown where the system has room. */
  description?: MindooDBAppLocalizedText;
  /**
   * Text the action takes, e.g. the title of a new task. Shortcuts asks for it
   * (or passes it from an earlier step); `required: false` (default) lets the
   * action run without.
   */
  text?: { label: MindooDBAppLocalizedText; required?: boolean };
  /**
   * Links the device hands to Haven that this action opens, with the link as
   * `text` and source `"link"`: `["mailto"]` makes it the action for mail
   * links while Haven is the device's mail app (Android: "Send e-mail"; iOS:
   * the default mail app). The action should only prepare something, such as
   * a new message, since any app or web page can send such a link. Unknown
   * schemes are ignored.
   */
  links?: MindooDBAppActionLinkScheme[];
}

/** Link schemes an action may take (see {@link MindooDBAppActionSpec.links}). */
export const MINDOODB_APP_ACTION_LINK_SCHEMES = ["mailto"] as const;
export type MindooDBAppActionLinkScheme = (typeof MINDOODB_APP_ACTION_LINK_SCHEMES)[number];

/** What a host may ask a component for. */
export type MindooDBAppComponentIntent = "create" | "edit" | "view";

/** See {@link MindooDBAppComponentSpec.scope}. */
export type MindooDBAppComponentScope = "document" | "app";

/** A plain field value a component matches documents on. */
export type MindooDBAppComponentFieldValue = string | number | boolean;

/** How a component's child documents point at their root document. */
export interface MindooDBAppComponentChildren {
  /** Top-level field on a child that holds the root document's id, e.g. `parentId`. */
  linkField: string;
  /** Fields every child carries, e.g. `{ "type": "wordChunk" }`. */
  match?: Record<string, MindooDBAppComponentFieldValue>;
}

/**
 * What kind of component this is, so a host can pick what fits its purpose: an
 * `editor` edits content (a Word document, a spreadsheet, a mind map), a `form` a
 * record (a company, a person). Other values are allowed for kinds to come.
 */
export type MindooDBAppComponentCategory = "editor" | "form" | (string & {});

/**
 * A contract the component's documents fulfil, so a host can rely on their shape
 * without knowing the app: e.g. `mindoo.contacts.person@1`. Another app offering the
 * same contract can take this one's place.
 */
export interface MindooDBAppComponentContract {
  /** `<namespace>.<name>@<major version>`, e.g. `mindoo.contacts.company@1`. */
  contract: string;
  /**
   * Where the contract's fields are on this component's root documents: contract
   * field → top-level document field, e.g. `{ "parents": "companyIds" }`. Fields not
   * named here have the contract's own names.
   */
  fields?: Record<string, string>;
}

/**
 * A field of the root document that points at other root documents (not parts of
 * this one, unlike `children`): e.g. a person's company. Embedded, the component can
 * look up the documents it may point at (`session.embedding.lookup`), and Haven only
 * lets it write ids of such documents into the field.
 */
export interface MindooDBAppComponentReference {
  /** Top-level field holding the ids of the referenced documents (a string array). */
  field: string;
  /** Contract of the referenced documents, e.g. `mindoo.contacts.company@1` (for hosts). */
  to?: string;
  /** Fields every referenced document carries, e.g. `{ "form": "contactcompany" }`. At least one. */
  match: Record<string, MindooDBAppComponentFieldValue>;
  /** Fields of a referenced document a lookup returns besides its id, e.g. `["subject"]`. 1-8. */
  show: string[];
}

/**
 * An editor this app offers to other apps, declared in `components` of haven-app.json.
 *
 * A component works on one **root document** (the spreadsheet, the Word file) plus,
 * optionally, child documents that point at it through `children.linkField`. The host
 * app owns the root document's database; Haven copies just the root and its children
 * into an in-memory sandbox, hands the sandbox to this app as its only database and
 * writes the changes back. The app cannot see anything else in the host's database,
 * and it may only create documents that are children of the root.
 */
export interface MindooDBAppComponentSpec {
  /** Stable id, unique within the app. Lowercase letters, digits, `-` and `_`. */
  id: string;
  /**
   * `document` (default): works on one root document of the host's database, as
   * described above. `app`: shows a part of this app with its own databases, e.g. a
   * mail app's mailbox inside a CRM. Haven launches it like the app itself, with
   * the app's own database mappings and network access; the host gets no access to
   * that data, only what the component hands over (`session.embedding.request`).
   * Such a component has no `match`, `create`, `children` or `references`, and its
   * only intent is `view`.
   */
  scope?: MindooDBAppComponentScope;
  /** Shown in the host's "New" and "Open with" menus, e.g. "Spreadsheet". */
  label: MindooDBAppLocalizedText;
  description?: MindooDBAppLocalizedText;
  /** Icon path relative to the app origin, or an `https:` URL. */
  icon?: string;
  /** What hosts may ask for. `create` makes the component appear under "New". */
  intents: MindooDBAppComponentIntent[];
  /**
   * Top-level fields a root document carries, e.g. `{ "form": "teamgrid" }`. At least
   * one. Empty (and not declared) for `scope: "app"`: such a component has no documents.
   */
  match: Record<string, MindooDBAppComponentFieldValue>;
  /**
   * Further top-level fields of a new, empty root document (`create` intent). The
   * host writes these plus `match` and then opens the component on it.
   */
  create?: Record<string, unknown>;
  /** Child documents that belong to a root, e.g. the chunks of a Word document. */
  children?: MindooDBAppComponentChildren;
  /** What kind of component this is (hosts may treat one without as an `editor`). */
  category?: MindooDBAppComponentCategory;
  /** Contracts its root documents fulfil. */
  provides?: MindooDBAppComponentContract[];
  /** Fields of the root document that point at other root documents. */
  references?: MindooDBAppComponentReference[];
  /**
   * What the component can do for its hosts beyond showing the document, so a host
   * can pick one that fits (`components.list({ requires })`): `inspect:<contract>`
   * (describes its document, e.g. `inspect:mindoo.inspect.document@1`), `validate`
   * (asks before it saves, `session.embedding.validate`), `issues` (shows a host's
   * findings, `embed.showIssues`), `reveal` (scrolls to an anchor, `embed.reveal`),
   * `variables` (offers the host's fields to insert, `embed.setVariables`),
   * `template` (starts a new document from a template, `embeds.open({ template })`),
   * `export:<format>` (hands over a file, `embed.export`, e.g. `export:pdf`).
   * Changing it does not ask users again: it grants no access.
   */
  supports?: string[];
}

/**
 * Text in one language, or a map from locale (`de`, `fr`, …) to text. A map must carry
 * `en`, the fallback for every locale it does not name.
 */
export type MindooDBAppLocalizedText = string | ({ en: string } & Record<string, string>);

/** Definition field `allowFiles` in its object form. */
export interface MindooDBAppFilesPermission {
  /** Why the app keeps files, shown when the user allows it. */
  purpose?: MindooDBAppLocalizedText;
  /** `false` (default): not in Haven's backup; `true`: all files; `"perFile"`: per `create` option. */
  backup?: boolean | "perFile";
}

export interface MindooDBAppDefinitionScreenshot {
  /** Image path relative to the app origin, or an absolute `https:` URL. */
  file: string;
  caption?: MindooDBAppLocalizedText;
}

export interface MindooDBAppDefinitionListing {
  /** One or two sentences: what the app is for. */
  summary?: MindooDBAppLocalizedText;
  /** Longer plain text. Blank lines separate paragraphs; no markup is rendered. */
  description?: MindooDBAppLocalizedText;
  /**
   * The same description with formatting: the Markdown subset of `listingMarkdown.ts`
   * (paragraphs, headings, lists, bold/italic, code, `https:`/`mailto:` links).
   * Readers that know this field show it instead of `description`; older ones ignore it
   * and keep showing `description`, so set both when older Haven versions matter.
   */
  descriptionMarkdown?: MindooDBAppLocalizedText;
  /** Square icon, path relative to the app origin or an absolute `https:` URL. */
  icon?: string;
  /**
   * Link preview image, 1200×630 PNG or JPEG, path relative to the app origin or an
   * absolute `https:` URL. Messages, Slack, X and other link previews show it when the
   * app's address is shared. `mindoodb-share-image` in this SDK draws one from the icon,
   * the name and the first screenshot.
   */
  shareImage?: string;
  screenshots?: MindooDBAppDefinitionScreenshot[];
  /** Who publishes the app. Shown next to the app's origin, never instead of it. */
  publisher?: { name: string; url?: string };
}

export const MINDOODB_APP_LISTING_SUMMARY_MAX = 300;
export const MINDOODB_APP_LISTING_DESCRIPTION_MAX = 4000;
export const MINDOODB_APP_LISTING_MAX_SCREENSHOTS = 10;

export const MINDOODB_APP_AGENT_SUMMARY_MAX = 400;
export const MINDOODB_APP_AGENT_CAPABILITIES_MAX = 8;
export const MINDOODB_APP_AGENT_CAPABILITY_TITLE_MAX = 80;
/** Most tools one capability lists; an app registers at most 64 tools. */
export const MINDOODB_APP_AGENT_CAPABILITY_TOOLS_MAX = 64;
/** Most examples or limits per locale. */
export const MINDOODB_APP_AGENT_LIST_MAX = 8;
export const MINDOODB_APP_AGENT_EXAMPLE_MAX = 200;
export const MINDOODB_APP_AGENT_LIMIT_MAX = 300;
/** Largest agent guide a host loads; longer guides are cut. */
export const MINDOODB_APP_AGENT_GUIDE_MAX_BYTES = 8 * 1024;
/** An agent tool name as `registerTools` accepts it, without the app's prefix. */
export const MINDOODB_APP_AGENT_TOOL_NAME_PATTERN = /^[a-z][a-z0-9_]{0,47}$/;

export interface MindooDBAppDefinitionValidation {
  definition: MindooDBAppDefinition | null;
  errors: string[];
}

const LOGICAL_DATABASE_ID_PATTERN = /^[a-z0-9][a-z0-9._-]*$/i;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readOptionalString(raw: Record<string, unknown>, key: string, errors: string[]): string | undefined {
  const value = raw[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "string") {
    errors.push(`App definition ${key} must be a string.`);
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed || undefined;
}

function readOptionalBoolean(raw: Record<string, unknown>, key: string, errors: string[]): boolean | undefined {
  const value = raw[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "boolean") {
    errors.push(`App definition ${key} must be a boolean.`);
    return undefined;
  }
  return value || undefined;
}

function readStringRecord(
  raw: Record<string, unknown>,
  key: string,
  errors: string[],
): Record<string, string> | undefined {
  const value = raw[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!isPlainObject(value)) {
    errors.push(`App definition ${key} must be an object of string values.`);
    return undefined;
  }
  const result: Record<string, string> = {};
  for (const [entryKey, entryValue] of Object.entries(value)) {
    if (typeof entryValue !== "string") {
      errors.push(`App definition ${key}.${entryKey} must be a string.`);
      continue;
    }
    result[entryKey] = entryValue;
  }
  return Object.keys(result).length ? result : undefined;
}

function readPermissions(
  value: unknown,
  label: string,
  allowed: readonly string[],
  errors: string[],
): MindooDBAppDefinitionPermission[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push(`${label} must be an array of permission names.`);
    return undefined;
  }
  const result: MindooDBAppDefinitionPermission[] = [];
  for (const entry of value) {
    if (typeof entry !== "string" || !allowed.includes(entry)) {
      errors.push(`${label} contains the unknown permission ${JSON.stringify(entry)}.`);
      continue;
    }
    if (!result.includes(entry as MindooDBAppDefinitionPermission)) {
      result.push(entry as MindooDBAppDefinitionPermission);
    }
  }
  return result.length ? result : undefined;
}

function readNetworkAllowlist(value: unknown, errors: string[]): string[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push("App definition networkAllowlist must be an array of origins.");
    return undefined;
  }
  const result: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string" || !entry.trim()) {
      errors.push(`App definition networkAllowlist contains the invalid entry ${JSON.stringify(entry)}.`);
      continue;
    }
    const trimmed = entry.trim();
    if (!result.includes(trimmed)) {
      result.push(trimmed);
    }
  }
  return result.length ? result : undefined;
}

function readDatabases(
  value: unknown,
  errors: string[],
): MindooDBAppDefinitionDatabase[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push("App definition databases must be an array.");
    return undefined;
  }

  const result: MindooDBAppDefinitionDatabase[] = [];
  const seen = new Set<string>();
  value.forEach((entry, index) => {
    if (!isPlainObject(entry)) {
      errors.push(`App definition database #${index} must be an object.`);
      return;
    }
    const logicalDatabaseId =
      typeof entry.logicalDatabaseId === "string" ? entry.logicalDatabaseId.trim() : "";
    if (!logicalDatabaseId) {
      errors.push(`App definition database #${index} is missing a non-empty logicalDatabaseId.`);
      return;
    }
    if (!LOGICAL_DATABASE_ID_PATTERN.test(logicalDatabaseId)) {
      errors.push(
        `App definition database "${logicalDatabaseId}" must match ${String(LOGICAL_DATABASE_ID_PATTERN)}.`,
      );
      return;
    }
    if (seen.has(logicalDatabaseId)) {
      errors.push(`App definition lists the database "${logicalDatabaseId}" more than once.`);
      return;
    }
    seen.add(logicalDatabaseId);

    const databaseId = typeof entry.databaseId === "string" ? entry.databaseId.trim() : "";
    if (entry.databaseId !== undefined && entry.databaseId !== null && !databaseId) {
      errors.push(`App definition database "${logicalDatabaseId}" has an empty databaseId.`);
    }
    const family = entry.family === true;
    const placeholders = databaseId.split(MINDOODB_APP_FAMILY_MEMBER_PLACEHOLDER).length - 1;
    if (family && placeholders !== 1) {
      errors.push(
        `App definition database family "${logicalDatabaseId}" needs a databaseId with ${MINDOODB_APP_FAMILY_MEMBER_PLACEHOLDER} exactly once.`,
      );
    } else if (!family && placeholders > 0) {
      errors.push(
        `App definition database "${logicalDatabaseId}" uses ${MINDOODB_APP_FAMILY_MEMBER_PLACEHOLDER} but is not a family (set "family": true).`,
      );
    }

    result.push({
      logicalDatabaseId,
      label: readLocalizedText(entry.label, `App definition database "${logicalDatabaseId}" label`, 80, errors),
      databaseId: databaseId || undefined,
      permissions: readPermissions(
        entry.permissions,
        `App definition database "${logicalDatabaseId}" permissions`,
        MINDOODB_APP_DEFINITION_PERMISSIONS.filter(
          (permission) =>
            !(MINDOODB_APP_DEFINITION_REGISTRATION_PERMISSIONS as readonly string[]).includes(permission),
        ),
        errors,
      ),
      create: entry.create === false ? false : undefined,
      ...(family ? { family: true } : {}),
    });
  });

  return result.length ? result : undefined;
}

function readLocalizedText(
  value: unknown,
  label: string,
  maxLength: number,
  errors: string[],
): MindooDBAppLocalizedText | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length > maxLength) {
      errors.push(`${label} must not be longer than ${maxLength} characters.`);
      return undefined;
    }
    return trimmed || undefined;
  }
  if (!isPlainObject(value)) {
    errors.push(`${label} must be a string or an object of per-locale strings.`);
    return undefined;
  }
  const result: Record<string, string> = {};
  for (const [locale, text] of Object.entries(value)) {
    if (typeof text !== "string") {
      errors.push(`${label}.${locale} must be a string.`);
      continue;
    }
    const trimmed = text.trim();
    if (trimmed.length > maxLength) {
      errors.push(`${label}.${locale} must not be longer than ${maxLength} characters.`);
      continue;
    }
    if (trimmed) {
      result[locale] = trimmed;
    }
  }
  if (!Object.keys(result).length) {
    return undefined;
  }
  if (!result.en) {
    errors.push(`${label} must include an "en" entry as the fallback for other locales.`);
    return undefined;
  }
  return result as { en: string } & Record<string, string>;
}

function readFilesPermission(value: unknown, errors: string[]): boolean | MindooDBAppFilesPermission | undefined {
  if (value === undefined || value === null || value === false) {
    return undefined;
  }
  if (value === true) {
    return true;
  }
  if (!isPlainObject(value)) {
    errors.push("App definition allowFiles must be a boolean or an object.");
    return undefined;
  }
  const purpose = readLocalizedText(value.purpose, "App definition allowFiles.purpose", 200, errors);
  const backup = value.backup;
  if (backup !== undefined && backup !== true && backup !== false && backup !== "perFile") {
    errors.push('App definition allowFiles.backup must be true, false or "perFile".');
    return undefined;
  }
  return { ...(purpose ? { purpose } : {}), ...(backup ? { backup } : {}) };
}

export const MINDOODB_APP_ACCEPTS_MAX = 16;
const ACCEPT_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const ACCEPT_TYPE_PATTERN = /^(\*|[a-z0-9][a-z0-9.+-]*)\/(\*|[a-z0-9][a-z0-9.+-]*)$/i;

function readAccepts(value: unknown, errors: string[]): MindooDBAppAcceptSpec[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push("App definition accepts must be an array.");
    return undefined;
  }
  if (value.length > MINDOODB_APP_ACCEPTS_MAX) {
    errors.push(`App definition accepts must not have more than ${MINDOODB_APP_ACCEPTS_MAX} entries.`);
    return undefined;
  }
  const result: MindooDBAppAcceptSpec[] = [];
  const ids = new Set<string>();
  value.forEach((entry, index) => {
    const label = `App definition accepts[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${label} must be an object.`);
      return;
    }
    const id = typeof entry.id === "string" ? entry.id.trim() : "";
    if (!ACCEPT_ID_PATTERN.test(id)) {
      errors.push(`${label}.id must be 1-48 lowercase letters, digits, "-" or "_", received ${JSON.stringify(entry.id)}.`);
      return;
    }
    if (ids.has(id)) {
      errors.push(`${label}.id "${id}" is used twice.`);
      return;
    }
    ids.add(id);
    const text = readLocalizedText(entry.label, `${label}.label`, 80, errors);
    if (!text) {
      errors.push(`${label}.label is required.`);
      return;
    }
    if (!Array.isArray(entry.types) || !entry.types.length) {
      errors.push(`${label}.types must be a non-empty array of MIME patterns.`);
      return;
    }
    const types: string[] = [];
    for (const type of entry.types) {
      if (typeof type !== "string" || !ACCEPT_TYPE_PATTERN.test(type.trim())) {
        errors.push(`${label}.types contains an invalid MIME pattern ${JSON.stringify(type)}.`);
        return;
      }
      types.push(type.trim().toLowerCase());
    }
    const folders = readOptionalBoolean(entry, "folders", errors);
    // `multiple` defaults to true, so unlike the allow* flags its `false` is the
    // meaningful value and must survive.
    const multiple = entry.multiple === false ? false : readOptionalBoolean(entry, "multiple", errors);
    let maxBytes: number | undefined;
    if (entry.maxBytes !== undefined) {
      if (typeof entry.maxBytes !== "number" || !Number.isSafeInteger(entry.maxBytes) || entry.maxBytes <= 0) {
        errors.push(`${label}.maxBytes must be a positive integer.`);
        return;
      }
      maxBytes = entry.maxBytes;
    }
    result.push({ id, label: text, types, folders, multiple, maxBytes });
  });
  return result.length ? result : undefined;
}

/**
 * Validates an `accepts` list on its own, for hosts that read it from another
 * manifest format (Haven's app store catalog).
 */
export function validateMindooDBAppAccepts(value: unknown): {
  accepts: MindooDBAppAcceptSpec[] | undefined;
  errors: string[];
} {
  const errors: string[] = [];
  const accepts = readAccepts(value, errors);
  return { accepts: errors.length ? undefined : accepts, errors };
}

export const MINDOODB_APP_GUEST_ENTRIES_MAX = 8;
const GUEST_PATH_PATTERN = /^[A-Za-z0-9._~-][A-Za-z0-9._~/-]{0,299}$/;

function readGuest(
  value: unknown,
  databases: MindooDBAppDefinitionDatabase[] | undefined,
  errors: string[],
): MindooDBAppGuestSpec | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!isPlainObject(value) || !Array.isArray(value.entries)) {
    errors.push("App definition guest must be an object with an entries array.");
    return undefined;
  }
  if (value.entries.length > MINDOODB_APP_GUEST_ENTRIES_MAX) {
    errors.push(`App definition guest.entries must not have more than ${MINDOODB_APP_GUEST_ENTRIES_MAX} entries.`);
    return undefined;
  }
  const declared = new Set((databases ?? []).map((database) => database.logicalDatabaseId));
  const ids = new Set<string>();
  const entries: MindooDBAppGuestEntry[] = [];
  value.entries.forEach((entry, index) => {
    const label = `App definition guest.entries[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${label} must be an object.`);
      return;
    }
    const id = typeof entry.id === "string" ? entry.id.trim() : "";
    if (!ACCEPT_ID_PATTERN.test(id)) {
      errors.push(`${label}.id must be 1-48 lowercase letters, digits, "-" or "_", received ${JSON.stringify(entry.id)}.`);
      return;
    }
    if (ids.has(id)) {
      errors.push(`${label}.id "${id}" is used twice.`);
      return;
    }
    ids.add(id);
    const path = typeof entry.path === "string" ? entry.path.trim() : "";
    if (!GUEST_PATH_PATTERN.test(path) || path.split("/").some((segment) => segment === ".." || segment === ".")) {
      errors.push(`${label}.path must be a relative path on the app origin without "..", query or fragment, received ${JSON.stringify(entry.path)}.`);
      return;
    }
    const title = readLocalizedText(entry.title, `${label}.title`, 80, errors);
    if (!title) {
      errors.push(`${label}.title is required.`);
      return;
    }
    if (!Array.isArray(entry.uses) || !entry.uses.length || entry.uses.some((use) => use !== "read" && use !== "deposit" && use !== "live")) {
      errors.push(`${label}.uses must be a non-empty array of "read", "deposit" and "live".`);
      return;
    }
    if (!Array.isArray(entry.databases) || !entry.databases.length || entry.databases.some((db) => typeof db !== "string")) {
      errors.push(`${label}.databases must be a non-empty array of logicalDatabaseId values.`);
      return;
    }
    const unknown = (entry.databases as string[]).filter((db) => !declared.has(db));
    if (unknown.length) {
      errors.push(`${label}.databases names undeclared databases: ${unknown.join(", ")}.`);
      return;
    }
    entries.push({
      id,
      path,
      title,
      uses: [...new Set(entry.uses as Array<"read" | "deposit" | "live">)],
      databases: [...new Set(entry.databases as string[])],
    });
  });
  return entries.length ? { entries } : undefined;
}

export const MINDOODB_APP_ACTIONS_MAX = 12;

function readActions(value: unknown, errors: string[]): MindooDBAppActionSpec[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push("App definition actions must be an array.");
    return undefined;
  }
  if (value.length > MINDOODB_APP_ACTIONS_MAX) {
    errors.push(`App definition actions must not have more than ${MINDOODB_APP_ACTIONS_MAX} entries.`);
    return undefined;
  }
  const result: MindooDBAppActionSpec[] = [];
  const ids = new Set<string>();
  value.forEach((entry, index) => {
    const label = `App definition actions[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${label} must be an object.`);
      return;
    }
    const id = typeof entry.id === "string" ? entry.id.trim() : "";
    if (!ACCEPT_ID_PATTERN.test(id)) {
      errors.push(`${label}.id must be 1-48 lowercase letters, digits, "-" or "_", received ${JSON.stringify(entry.id)}.`);
      return;
    }
    if (ids.has(id)) {
      errors.push(`${label}.id "${id}" is used twice.`);
      return;
    }
    ids.add(id);
    const title = readLocalizedText(entry.title, `${label}.title`, 60, errors);
    if (!title) {
      errors.push(`${label}.title is required.`);
      return;
    }
    const description =
      entry.description === undefined ? undefined : readLocalizedText(entry.description, `${label}.description`, 160, errors);
    let text: MindooDBAppActionSpec["text"];
    if (entry.text !== undefined) {
      if (!isPlainObject(entry.text)) {
        errors.push(`${label}.text must be an object with a label.`);
        return;
      }
      const textLabel = readLocalizedText(entry.text.label, `${label}.text.label`, 60, errors);
      if (!textLabel) {
        errors.push(`${label}.text.label is required.`);
        return;
      }
      const required = readOptionalBoolean(entry.text, "required", errors);
      text = { label: textLabel, ...(required ? { required } : {}) };
    }
    let links: MindooDBAppActionLinkScheme[] | undefined;
    if (entry.links !== undefined) {
      if (!Array.isArray(entry.links)) {
        errors.push(`${label}.links must be an array of link schemes, e.g. ["mailto"].`);
        return;
      }
      const known = MINDOODB_APP_ACTION_LINK_SCHEMES.filter((scheme) => (entry.links as unknown[]).includes(scheme));
      links = known.length ? [...known] : undefined;
    }
    result.push({
      id,
      title,
      ...(description ? { description } : {}),
      ...(text ? { text } : {}),
      ...(links ? { links } : {}),
    });
  });
  return result.length ? result : undefined;
}

export const MINDOODB_APP_BACKGROUND_TASKS_MAX = 8;
const BACKGROUND_TASK_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;

function readBackgroundTasks(value: unknown, errors: string[]): MindooDBAppBackgroundTaskKind[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push("App definition backgroundTasks must be an array of task kinds.");
    return undefined;
  }
  if (value.length > MINDOODB_APP_BACKGROUND_TASKS_MAX) {
    errors.push(`App definition backgroundTasks must not have more than ${MINDOODB_APP_BACKGROUND_TASKS_MAX} entries.`);
    return undefined;
  }
  const kinds: MindooDBAppBackgroundTaskKind[] = [];
  for (const [index, entry] of value.entries()) {
    if (typeof entry !== "string" || !BACKGROUND_TASK_PATTERN.test(entry)) {
      errors.push(
        `App definition backgroundTasks[${index}] must be 1-32 lowercase letters, digits or "-", starting with a letter, received ${JSON.stringify(entry)}.`,
      );
      return undefined;
    }
    if (!kinds.includes(entry)) {
      kinds.push(entry);
    }
  }
  return kinds.length ? kinds : undefined;
}

/**
 * Validates a `backgroundTasks` list on its own, for hosts that read it from
 * another manifest format or from a stored registration.
 */
export function validateMindooDBAppBackgroundTasks(value: unknown): {
  backgroundTasks: MindooDBAppBackgroundTaskKind[] | undefined;
  errors: string[];
} {
  const errors: string[] = [];
  const backgroundTasks = readBackgroundTasks(value, errors);
  return { backgroundTasks: errors.length ? undefined : backgroundTasks, errors };
}

/**
 * Validates an `actions` list on its own, for hosts that read it from another
 * manifest format (Haven's app store catalog).
 */
export function validateMindooDBAppActions(value: unknown): {
  actions: MindooDBAppActionSpec[] | undefined;
  errors: string[];
} {
  const errors: string[] = [];
  const actions = readActions(value, errors);
  return { actions: errors.length ? undefined : actions, errors };
}

/** Whether `type` (e.g. `image/png`) matches a pattern like `image/*` or `*\/*`. */
export function mindooDBAppAcceptMatchesType(pattern: string, type: string): boolean {
  const [patternMajor, patternMinor] = pattern.toLowerCase().split("/");
  const [major, minor] = (type || "application/octet-stream").toLowerCase().split(";")[0]!.trim().split("/");
  return (
    (patternMajor === "*" || patternMajor === major) && (patternMinor === "*" || patternMinor === minor)
  );
}

export const MINDOODB_APP_COMPONENTS_MAX = 16;
const COMPONENT_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const COMPONENT_FIELD_PATTERN = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
const COMPONENT_INTENTS: readonly MindooDBAppComponentIntent[] = ["create", "edit", "view"];
const COMPONENT_CREATE_MAX_BYTES = 16 * 1024;

function readComponentFieldMatch(
  value: unknown,
  label: string,
  errors: string[],
): Record<string, MindooDBAppComponentFieldValue> | undefined {
  if (!isPlainObject(value)) {
    errors.push(`${label} must be an object of field values.`);
    return undefined;
  }
  const result: Record<string, MindooDBAppComponentFieldValue> = {};
  for (const [field, fieldValue] of Object.entries(value)) {
    if (!COMPONENT_FIELD_PATTERN.test(field)) {
      errors.push(`${label} has an invalid field name ${JSON.stringify(field)}.`);
      return undefined;
    }
    if (typeof fieldValue !== "string" && typeof fieldValue !== "number" && typeof fieldValue !== "boolean") {
      errors.push(`${label}.${field} must be a string, number or boolean.`);
      return undefined;
    }
    result[field] = fieldValue;
  }
  return result;
}

const COMPONENT_CATEGORY_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;
/** `mindoo.contacts.company@1`: dotted lowercase name, `@` and the major version. */
export const MINDOODB_APP_COMPONENT_CONTRACT_PATTERN = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+@[1-9][0-9]{0,3}$/;
const COMPONENT_CONTRACTS_MAX = 8;
const COMPONENT_REFERENCES_MAX = 8;
const COMPONENT_REFERENCE_SHOW_MAX = 8;
const COMPONENT_SUPPORTS_MAX = 16;

function readComponentSupports(value: unknown, label: string, errors: string[]): string[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.length > COMPONENT_SUPPORTS_MAX) {
    errors.push(`${label} must be an array of at most ${COMPONENT_SUPPORTS_MAX} entries.`);
    return undefined;
  }
  const result: string[] = [];
  for (const entry of value) {
    const text = typeof entry === "string" ? entry.trim() : "";
    if (!isMindooDBAppSupportsEntry(text, MINDOODB_APP_COMPONENT_CONTRACT_PATTERN)) {
      errors.push(`${label} entries must look like "validate", "export:pdf" or "inspect:mindoo.inspect.document@1", received ${JSON.stringify(entry)}.`);
      return undefined;
    }
    if (!result.includes(text)) {
      result.push(text);
    }
  }
  return result.length ? result : undefined;
}

function readComponentContracts(
  value: unknown,
  label: string,
  errors: string[],
): MindooDBAppComponentContract[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.length > COMPONENT_CONTRACTS_MAX) {
    errors.push(`${label} must be an array of at most ${COMPONENT_CONTRACTS_MAX} contracts.`);
    return undefined;
  }
  const result: MindooDBAppComponentContract[] = [];
  for (const [index, entry] of value.entries()) {
    const contract = isPlainObject(entry) && typeof entry.contract === "string" ? entry.contract.trim() : "";
    if (!MINDOODB_APP_COMPONENT_CONTRACT_PATTERN.test(contract)) {
      errors.push(`${label}[${index}].contract must look like "mindoo.contacts.company@1".`);
      return undefined;
    }
    let fields: Record<string, string> | undefined;
    if (isPlainObject(entry) && entry.fields !== undefined) {
      if (!isPlainObject(entry.fields)) {
        errors.push(`${label}[${index}].fields must map contract fields to document fields.`);
        return undefined;
      }
      fields = {};
      for (const [from, to] of Object.entries(entry.fields)) {
        if (!COMPONENT_FIELD_PATTERN.test(from) || typeof to !== "string" || !COMPONENT_FIELD_PATTERN.test(to)) {
          errors.push(`${label}[${index}].fields must map field names to top-level field names.`);
          return undefined;
        }
        fields[from] = to;
      }
    }
    result.push({ contract, ...(fields && Object.keys(fields).length ? { fields } : {}) });
  }
  return result.length ? result : undefined;
}

function readComponentReferences(
  value: unknown,
  label: string,
  rootMatch: Record<string, MindooDBAppComponentFieldValue>,
  errors: string[],
): MindooDBAppComponentReference[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.length > COMPONENT_REFERENCES_MAX) {
    errors.push(`${label} must be an array of at most ${COMPONENT_REFERENCES_MAX} references.`);
    return undefined;
  }
  const result: MindooDBAppComponentReference[] = [];
  const fieldsSeen = new Set<string>();
  for (const [index, entry] of value.entries()) {
    const at = `${label}[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${at} must be an object.`);
      return undefined;
    }
    const field = typeof entry.field === "string" ? entry.field.trim() : "";
    if (!COMPONENT_FIELD_PATTERN.test(field) || field in rootMatch || fieldsSeen.has(field)) {
      errors.push(`${at}.field must be a top-level field name, not a match field and not used twice.`);
      return undefined;
    }
    fieldsSeen.add(field);
    const to = typeof entry.to === "string" ? entry.to.trim() : undefined;
    if (entry.to !== undefined && !MINDOODB_APP_COMPONENT_CONTRACT_PATTERN.test(to ?? "")) {
      errors.push(`${at}.to must look like "mindoo.contacts.company@1".`);
      return undefined;
    }
    const match = readComponentFieldMatch(entry.match, `${at}.match`, errors);
    if (!match) {
      return undefined;
    }
    if (!Object.keys(match).length) {
      errors.push(`${at}.match must name at least one field, or every document could be referenced.`);
      return undefined;
    }
    const show = Array.isArray(entry.show)
      ? entry.show.filter((name): name is string => typeof name === "string" && COMPONENT_FIELD_PATTERN.test(name))
      : [];
    if (!show.length || show.length !== (entry.show as unknown[]).length || show.length > COMPONENT_REFERENCE_SHOW_MAX) {
      errors.push(`${at}.show must list 1-${COMPONENT_REFERENCE_SHOW_MAX} top-level field names.`);
      return undefined;
    }
    result.push({ field, ...(to ? { to } : {}), match, show: [...new Set(show)] });
  }
  return result.length ? result : undefined;
}

function readComponents(value: unknown, errors: string[]): MindooDBAppComponentSpec[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push("App definition components must be an array.");
    return undefined;
  }
  if (value.length > MINDOODB_APP_COMPONENTS_MAX) {
    errors.push(`App definition components must not have more than ${MINDOODB_APP_COMPONENTS_MAX} entries.`);
    return undefined;
  }
  const result: MindooDBAppComponentSpec[] = [];
  const ids = new Set<string>();
  value.forEach((entry, index) => {
    const label = `App definition components[${index}]`;
    const errorCount = errors.length;
    if (!isPlainObject(entry)) {
      errors.push(`${label} must be an object.`);
      return;
    }
    const id = typeof entry.id === "string" ? entry.id.trim() : "";
    if (!COMPONENT_ID_PATTERN.test(id)) {
      errors.push(`${label}.id must be 1-48 lowercase letters, digits, "-" or "_", received ${JSON.stringify(entry.id)}.`);
      return;
    }
    if (ids.has(id)) {
      errors.push(`${label}.id "${id}" is used twice.`);
      return;
    }
    ids.add(id);
    const text = readLocalizedText(entry.label, `${label}.label`, 80, errors);
    if (!text) {
      if (errors.length === errorCount) {
        errors.push(`${label}.label is required.`);
      }
      return;
    }
    const description = readLocalizedText(entry.description, `${label}.description`, 300, errors);
    const icon = readListingAssetPath(entry.icon, `${label}.icon`, errors);
    if (!Array.isArray(entry.intents) || !entry.intents.length) {
      errors.push(`${label}.intents must be a non-empty array of "create", "edit" or "view".`);
      return;
    }
    const intents: MindooDBAppComponentIntent[] = [];
    for (const intent of entry.intents) {
      if (!COMPONENT_INTENTS.includes(intent as MindooDBAppComponentIntent)) {
        errors.push(`${label}.intents contains an unknown intent ${JSON.stringify(intent)}.`);
        return;
      }
      if (!intents.includes(intent as MindooDBAppComponentIntent)) {
        intents.push(intent as MindooDBAppComponentIntent);
      }
    }
    let scope: MindooDBAppComponentScope = "document";
    if (entry.scope !== undefined) {
      if (entry.scope !== "document" && entry.scope !== "app") {
        errors.push(`${label}.scope must be "document" or "app".`);
        return;
      }
      scope = entry.scope;
    }
    if (scope === "app") {
      // An empty `match` is what this parser itself stores for such a component.
      const emptyMatch = isPlainObject(entry.match) && Object.keys(entry.match).length === 0;
      const forbidden = ["match", "create", "children", "references"].filter(
        (key) => entry[key] !== undefined && !(key === "match" && emptyMatch),
      );
      if (forbidden.length) {
        errors.push(`${label} has scope "app" and must not declare ${forbidden.join(", ")}: it works on its own app's data.`);
        return;
      }
      if (intents.some((intent) => intent !== "view")) {
        errors.push(`${label} has scope "app"; its only intent is "view".`);
        return;
      }
      const category = entry.category === undefined ? undefined : typeof entry.category === "string" ? entry.category.trim() : "";
      if (category !== undefined && !COMPONENT_CATEGORY_PATTERN.test(category)) {
        errors.push(`${label}.category must be 1-32 lowercase letters, digits or "-", e.g. "editor" or "form".`);
        return;
      }
      const supports = readComponentSupports(entry.supports, `${label}.supports`, errors);
      if (errors.length !== errorCount) {
        return;
      }
      result.push({
        id,
        scope,
        label: text,
        ...(description ? { description } : {}),
        ...(icon ? { icon } : {}),
        intents,
        match: {},
        ...(category ? { category } : {}),
        ...(supports ? { supports } : {}),
      });
      return;
    }
    const match = readComponentFieldMatch(entry.match, `${label}.match`, errors);
    if (!match) {
      return;
    }
    if (!Object.keys(match).length) {
      errors.push(`${label}.match must name at least one field, or the component would claim every document.`);
      return;
    }
    let create: Record<string, unknown> | undefined;
    if (entry.create !== undefined) {
      if (!isPlainObject(entry.create)) {
        errors.push(`${label}.create must be an object of initial field values.`);
        return;
      }
      for (const field of Object.keys(entry.create)) {
        if (!COMPONENT_FIELD_PATTERN.test(field)) {
          errors.push(`${label}.create has an invalid field name ${JSON.stringify(field)}.`);
          return;
        }
        if (field in match) {
          errors.push(`${label}.create must not repeat the match field "${field}".`);
          return;
        }
      }
      let serialized: string;
      try {
        serialized = JSON.stringify(entry.create);
      } catch {
        errors.push(`${label}.create must be plain JSON.`);
        return;
      }
      if (serialized.length > COMPONENT_CREATE_MAX_BYTES) {
        errors.push(`${label}.create must not be larger than ${COMPONENT_CREATE_MAX_BYTES} bytes.`);
        return;
      }
      create = JSON.parse(serialized) as Record<string, unknown>;
    }
    let children: MindooDBAppComponentChildren | undefined;
    if (entry.children !== undefined) {
      if (!isPlainObject(entry.children)) {
        errors.push(`${label}.children must be an object.`);
        return;
      }
      const linkField = typeof entry.children.linkField === "string" ? entry.children.linkField.trim() : "";
      if (!COMPONENT_FIELD_PATTERN.test(linkField)) {
        errors.push(`${label}.children.linkField must be a top-level field name.`);
        return;
      }
      const childMatch =
        entry.children.match === undefined
          ? undefined
          : readComponentFieldMatch(entry.children.match, `${label}.children.match`, errors);
      if (entry.children.match !== undefined && !childMatch) {
        return;
      }
      if (childMatch && linkField in childMatch) {
        errors.push(`${label}.children.match must not name the link field "${linkField}".`);
        return;
      }
      children = { linkField, ...(childMatch && Object.keys(childMatch).length ? { match: childMatch } : {}) };
    }
    let category: string | undefined;
    if (entry.category !== undefined) {
      category = typeof entry.category === "string" ? entry.category.trim() : "";
      if (!COMPONENT_CATEGORY_PATTERN.test(category)) {
        errors.push(`${label}.category must be 1-32 lowercase letters, digits or "-", e.g. "editor" or "form".`);
        return;
      }
    }
    const provides = readComponentContracts(entry.provides, `${label}.provides`, errors);
    const references = readComponentReferences(entry.references, `${label}.references`, match, errors);
    const supports = readComponentSupports(entry.supports, `${label}.supports`, errors);
    if (errors.length !== errorCount) {
      return;
    }
    result.push({
      id,
      label: text,
      ...(description ? { description } : {}),
      ...(icon ? { icon } : {}),
      intents,
      match,
      ...(create ? { create } : {}),
      ...(children ? { children } : {}),
      ...(category ? { category } : {}),
      ...(provides ? { provides } : {}),
      ...(references ? { references } : {}),
      ...(supports ? { supports } : {}),
    });
  });
  return result.length ? result : undefined;
}

/**
 * Validates a `components` list on its own, for hosts that read it from another
 * manifest format (Haven's app store catalog).
 */
/** At most this many entries in `uses`. */
export const MINDOODB_APP_USES_MAX = 16;

/** Another app whose components this app shows (`uses` in haven-app.json). */
export interface MindooDBAppUsedApp {
  /** The other app's `appId`, e.g. `mindoodb-app-teamgrid`. */
  appId: string;
  /** Where Haven installs it from: the app's origin (`https:`, or `http:` on loopback). */
  url: string;
  /** Its components this app shows, by `id`; all of them when omitted. */
  components?: string[];
  /** Installed together with this app; else offered for the user to pick. Default false. */
  required?: boolean;
  /** What this app does with it, shown in the install step. Up to 200 characters. */
  reason?: MindooDBAppLocalizedText;
}

function readUses(value: unknown, errors: string[]): MindooDBAppUsedApp[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    errors.push("App definition uses must be an array.");
    return undefined;
  }
  if (value.length > MINDOODB_APP_USES_MAX) {
    errors.push(`App definition uses must not have more than ${MINDOODB_APP_USES_MAX} entries.`);
    return undefined;
  }
  const seen = new Set<string>();
  const result: MindooDBAppUsedApp[] = [];
  value.forEach((entry, index) => {
    const label = `App definition uses[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${label} must be an object.`);
      return;
    }
    const appId = typeof entry.appId === "string" ? entry.appId.trim() : "";
    if (!appId) {
      errors.push(`${label}.appId must be a non-empty string.`);
      return;
    }
    if (seen.has(appId)) {
      errors.push(`${label}.appId "${appId}" is listed twice.`);
      return;
    }
    seen.add(appId);
    const url = typeof entry.url === "string" ? entry.url.trim() : "";
    let parsed: URL | null = null;
    try {
      parsed = new URL(url);
    } catch {
      parsed = null;
    }
    const loopback = parsed && ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (!parsed || !(parsed.protocol === "https:" || (parsed.protocol === "http:" && loopback))) {
      errors.push(`${label}.url must be an https: URL (http: only on localhost).`);
      return;
    }
    let components: string[] | undefined;
    if (entry.components !== undefined) {
      if (
        !Array.isArray(entry.components)
        || entry.components.some((id) => typeof id !== "string" || !id.trim())
      ) {
        errors.push(`${label}.components must be an array of component ids.`);
        return;
      }
      components = [...new Set((entry.components as string[]).map((id) => id.trim()))];
    }
    if (entry.required !== undefined && typeof entry.required !== "boolean") {
      errors.push(`${label}.required must be a boolean.`);
      return;
    }
    const reason = readLocalizedText(entry.reason, `${label}.reason`, 200, errors);
    result.push({
      appId,
      url,
      ...(components ? { components } : {}),
      ...(entry.required === true ? { required: true } : {}),
      ...(reason ? { reason } : {}),
    });
  });
  return result.length ? result : undefined;
}

/** Checks a `uses` list on its own, e.g. in an app-store catalog. */
export function validateMindooDBAppUses(value: unknown): { uses: MindooDBAppUsedApp[] | undefined; errors: string[] } {
  const errors: string[] = [];
  const uses = readUses(value, errors);
  return { uses: errors.length ? undefined : uses, errors };
}

export function validateMindooDBAppComponents(value: unknown): {
  components: MindooDBAppComponentSpec[] | undefined;
  errors: string[];
} {
  const errors: string[] = [];
  const components = readComponents(value, errors);
  return { components: errors.length ? undefined : components, errors };
}

/** Whether every field in `match` has exactly that value in `data`. */
export function mindooDBAppComponentFieldsMatch(
  match: Readonly<Record<string, MindooDBAppComponentFieldValue>>,
  data: Readonly<Record<string, unknown>> | null | undefined,
): boolean {
  // An empty match (components with `scope: "app"`) claims no document at all.
  if (!data || !Object.keys(match).length) {
    return false;
  }
  return Object.entries(match).every(([field, value]) => data[field] === value);
}

/** Relative paths stay on the app origin; absolute URLs must be `https:`. */
function readListingAssetPath(value: unknown, label: string, errors: string[]): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "string" || !value.trim()) {
    errors.push(`${label} must be a non-empty string.`);
    return undefined;
  }
  const trimmed = value.trim();
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed)?.[1]?.toLowerCase();
  if (scheme && scheme !== "https") {
    errors.push(`${label} must be a path on the app origin or an https: URL.`);
    return undefined;
  }
  if (trimmed.startsWith("//")) {
    errors.push(`${label} must be a path on the app origin or an https: URL.`);
    return undefined;
  }
  return trimmed;
}

function readListing(value: unknown, errors: string[]): MindooDBAppDefinitionListing | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!isPlainObject(value)) {
    errors.push("App definition listing must be an object.");
    return undefined;
  }
  const listing: MindooDBAppDefinitionListing = {};
  const summary = readLocalizedText(
    value.summary,
    "App definition listing.summary",
    MINDOODB_APP_LISTING_SUMMARY_MAX,
    errors,
  );
  if (summary) listing.summary = summary;
  const description = readLocalizedText(
    value.description,
    "App definition listing.description",
    MINDOODB_APP_LISTING_DESCRIPTION_MAX,
    errors,
  );
  if (description) listing.description = description;
  const descriptionMarkdown = readLocalizedText(
    value.descriptionMarkdown,
    "App definition listing.descriptionMarkdown",
    MINDOODB_APP_LISTING_DESCRIPTION_MAX,
    errors,
  );
  if (descriptionMarkdown) listing.descriptionMarkdown = descriptionMarkdown;
  const icon = readListingAssetPath(value.icon, "App definition listing.icon", errors);
  if (icon) listing.icon = icon;
  const shareImage = readListingAssetPath(value.shareImage, "App definition listing.shareImage", errors);
  if (shareImage) listing.shareImage = shareImage;

  if (value.screenshots !== undefined && value.screenshots !== null) {
    if (!Array.isArray(value.screenshots)) {
      errors.push("App definition listing.screenshots must be an array.");
    } else if (value.screenshots.length > MINDOODB_APP_LISTING_MAX_SCREENSHOTS) {
      errors.push(
        `App definition listing.screenshots must not list more than ${MINDOODB_APP_LISTING_MAX_SCREENSHOTS} images.`,
      );
    } else {
      const screenshots: MindooDBAppDefinitionScreenshot[] = [];
      value.screenshots.forEach((entry, index) => {
        const label = `App definition listing.screenshots[${index}]`;
        const raw = typeof entry === "string" ? { file: entry } : entry;
        if (!isPlainObject(raw)) {
          errors.push(`${label} must be a path or an object with a file.`);
          return;
        }
        const file = readListingAssetPath(raw.file, `${label}.file`, errors);
        if (!file) {
          return;
        }
        const caption = readLocalizedText(raw.caption, `${label}.caption`, MINDOODB_APP_LISTING_SUMMARY_MAX, errors);
        screenshots.push(caption ? { file, caption } : { file });
      });
      if (screenshots.length) listing.screenshots = screenshots;
    }
  }

  if (value.publisher !== undefined && value.publisher !== null) {
    const publisher = isPlainObject(value.publisher) ? value.publisher : {};
    const name = typeof publisher.name === "string" ? publisher.name.trim() : "";
    if (!name) {
      errors.push("App definition listing.publisher must be an object with a non-empty name.");
    } else {
      const url = readListingAssetPath(publisher.url, "App definition listing.publisher.url", errors);
      if (url && !/^https:\/\//i.test(url)) {
        errors.push("App definition listing.publisher.url must be an absolute https: URL.");
      } else {
        listing.publisher = url ? { name, url } : { name };
      }
    }
  }

  return Object.keys(listing).length ? listing : undefined;
}

const AGENT_CAPABILITY_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const AGENT_LOCALE_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;
const AGENT_GUIDE_PATH_PATTERN = /^[A-Za-z0-9_][A-Za-z0-9_.\/-]{0,199}\.md$/;

/** A `{ en, de, … }` map of non-empty strings; `en` required. */
function readAgentLocaleText(
  value: unknown,
  label: string,
  maxLength: number,
  errors: string[],
): MindooDBAppLocaleMap<string> | undefined {
  if (!isPlainObject(value)) {
    errors.push(`${label} must be an object of per-locale strings with an "en" entry.`);
    return undefined;
  }
  const result: Record<string, string> = {};
  for (const [locale, text] of Object.entries(value)) {
    if (!AGENT_LOCALE_PATTERN.test(locale)) {
      errors.push(`${label} has an invalid locale ${JSON.stringify(locale)}.`);
      return undefined;
    }
    const trimmed = typeof text === "string" ? text.trim() : "";
    if (!trimmed) {
      errors.push(`${label}.${locale} must be a non-empty string.`);
      return undefined;
    }
    if (trimmed.length > maxLength) {
      errors.push(`${label}.${locale} must not be longer than ${maxLength} characters.`);
      return undefined;
    }
    result[locale] = trimmed;
  }
  if (!result.en) {
    errors.push(`${label} must include an "en" entry as the fallback for other locales.`);
    return undefined;
  }
  return result as MindooDBAppLocaleMap<string>;
}

/** A `{ en: [...], de: [...] }` map of string lists; `en` required. */
function readAgentLocaleList(
  value: unknown,
  label: string,
  maxLength: number,
  errors: string[],
): MindooDBAppLocaleMap<string[]> | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!isPlainObject(value)) {
    errors.push(`${label} must be an object of per-locale string arrays with an "en" entry.`);
    return undefined;
  }
  const result: Record<string, string[]> = {};
  for (const [locale, entries] of Object.entries(value)) {
    if (!AGENT_LOCALE_PATTERN.test(locale)) {
      errors.push(`${label} has an invalid locale ${JSON.stringify(locale)}.`);
      return undefined;
    }
    if (!Array.isArray(entries) || !entries.length || entries.length > MINDOODB_APP_AGENT_LIST_MAX) {
      errors.push(`${label}.${locale} must be an array of 1-${MINDOODB_APP_AGENT_LIST_MAX} strings.`);
      return undefined;
    }
    const list: string[] = [];
    for (const entry of entries) {
      const trimmed = typeof entry === "string" ? entry.trim() : "";
      if (!trimmed || trimmed.length > maxLength) {
        errors.push(`${label}.${locale} must only hold non-empty strings of at most ${maxLength} characters.`);
        return undefined;
      }
      list.push(trimmed);
    }
    result[locale] = list;
  }
  if (!result.en) {
    errors.push(`${label} must include an "en" entry as the fallback for other locales.`);
    return undefined;
  }
  return result as MindooDBAppLocaleMap<string[]>;
}

function readAgentCapabilities(value: unknown, errors: string[]): MindooDBAppAgentCapability[] | undefined {
  const label = "App definition agent.capabilities";
  if (!Array.isArray(value) || !value.length || value.length > MINDOODB_APP_AGENT_CAPABILITIES_MAX) {
    errors.push(`${label} must be an array of 1-${MINDOODB_APP_AGENT_CAPABILITIES_MAX} capabilities.`);
    return undefined;
  }
  const result: MindooDBAppAgentCapability[] = [];
  const ids = new Set<string>();
  for (const [index, entry] of value.entries()) {
    const at = `${label}[${index}]`;
    if (!isPlainObject(entry)) {
      errors.push(`${at} must be an object.`);
      return undefined;
    }
    const id = typeof entry.id === "string" ? entry.id.trim() : "";
    if (!AGENT_CAPABILITY_ID_PATTERN.test(id)) {
      errors.push(`${at}.id must be 1-48 lowercase letters, digits, "-" or "_", received ${JSON.stringify(entry.id)}.`);
      return undefined;
    }
    if (ids.has(id)) {
      errors.push(`${at}.id "${id}" is used twice.`);
      return undefined;
    }
    ids.add(id);
    const title = readAgentLocaleText(entry.title, `${at}.title`, MINDOODB_APP_AGENT_CAPABILITY_TITLE_MAX, errors);
    if (!title) {
      return undefined;
    }
    if (
      !Array.isArray(entry.tools)
      || !entry.tools.length
      || entry.tools.length > MINDOODB_APP_AGENT_CAPABILITY_TOOLS_MAX
    ) {
      errors.push(`${at}.tools must be an array of 1-${MINDOODB_APP_AGENT_CAPABILITY_TOOLS_MAX} tool names.`);
      return undefined;
    }
    const tools: string[] = [];
    for (const tool of entry.tools) {
      const name = typeof tool === "string" ? tool.trim() : "";
      if (!MINDOODB_APP_AGENT_TOOL_NAME_PATTERN.test(name) || /^haven(?:_|$)/.test(name)) {
        errors.push(
          `${at}.tools contains ${JSON.stringify(tool)}; name the app's own tools as registered, without prefix and never "haven_*".`,
        );
        return undefined;
      }
      if (!tools.includes(name)) {
        tools.push(name);
      }
    }
    result.push({ id, title, tools });
  }
  return result;
}

function readAgentProfile(value: unknown, errors: string[]): MindooDBAppAgentProfile | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!isPlainObject(value)) {
    errors.push("App definition agent must be an object.");
    return undefined;
  }
  const errorCount = errors.length;
  const summary = readAgentLocaleText(value.summary, "App definition agent.summary", MINDOODB_APP_AGENT_SUMMARY_MAX, errors);
  const capabilities = readAgentCapabilities(value.capabilities, errors);
  const examples = readAgentLocaleList(value.examples, "App definition agent.examples", MINDOODB_APP_AGENT_EXAMPLE_MAX, errors);
  const limits = readAgentLocaleList(value.limits, "App definition agent.limits", MINDOODB_APP_AGENT_LIMIT_MAX, errors);
  let guide: MindooDBAppLocaleMap<string> | undefined;
  if (value.guide !== undefined) {
    guide = readAgentLocaleText(value.guide, "App definition agent.guide", 200, errors);
    for (const [locale, path] of Object.entries(guide ?? {})) {
      if (!AGENT_GUIDE_PATH_PATTERN.test(path) || path.split("/").some((part) => part === "." || part === "..")) {
        errors.push(
          `App definition agent.guide.${locale} must be a relative path to a .md file next to the manifest, e.g. "agent/agent.${locale}.md".`,
        );
        guide = undefined;
        break;
      }
    }
  }
  if (errors.length !== errorCount || !summary || !capabilities) {
    return undefined;
  }
  return {
    summary,
    capabilities,
    ...(examples ? { examples } : {}),
    ...(limits ? { limits } : {}),
    ...(guide ? { guide } : {}),
  };
}

/**
 * Validates an `agent` block on its own, for hosts that read it from another manifest
 * format (Haven's app store catalog).
 */
export function validateMindooDBAppAgentProfile(value: unknown): {
  agent: MindooDBAppAgentProfile | undefined;
  errors: string[];
} {
  const errors: string[] = [];
  const agent = readAgentProfile(value, errors);
  return { agent: errors.length ? undefined : agent, errors };
}

/**
 * Picks the text for `locale` out of a localized value: the exact locale, then its
 * language (`de` for `de-CH`), then `nb` for `no`/`nn`, then `en`.
 */
export function resolveMindooDBAppLocalizedText(
  text: MindooDBAppLocalizedText | undefined,
  locale: string,
): string {
  if (text === undefined) {
    return "";
  }
  if (typeof text === "string") {
    return text;
  }
  const normalized = locale.trim();
  const language = normalized.split(/[-_]/)[0]?.toLowerCase() ?? "";
  // Haven treats generic Norwegian and Nynorsk as Bokmål, so `no`/`nn` read an `nb` text.
  const norwegian = language === "no" || language === "nn" ? text.nb : undefined;
  return (
    text[normalized] ??
    text[normalized.toLowerCase()] ??
    (language ? text[language] : undefined) ??
    norwegian ??
    text.en
  );
}

/**
 * Resolves a listing asset (icon, screenshot) against the app origin. Returns `null`
 * for anything that would leave `https:` or the origin's own scheme.
 */
export function resolveMindooDBAppListingAssetUrl(path: string, originUrl: string): string | null {
  try {
    const base = new URL(originUrl.endsWith("/") ? originUrl : `${originUrl}/`);
    const resolved = new URL(path, base);
    if (resolved.protocol !== "https:" && resolved.protocol !== base.protocol) {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

/**
 * Structural validation of a `haven-app.json` payload. Returns the normalized
 * definition, or `null` plus every problem found so a publisher can fix them in one
 * pass instead of one per reload.
 */
export function validateMindooDBAppDefinition(raw: unknown): MindooDBAppDefinitionValidation {
  const errors: string[] = [];

  if (!isPlainObject(raw)) {
    return { definition: null, errors: ["App definition must be a JSON object."] };
  }

  if (raw.format !== MINDOODB_APP_DEFINITION_FORMAT) {
    errors.push(
      `App definition format must be "${MINDOODB_APP_DEFINITION_FORMAT}", received ${JSON.stringify(raw.format)}.`,
    );
  }

  if (raw.formatVersion !== MINDOODB_APP_DEFINITION_VERSION) {
    errors.push(
      `Unsupported app definition version ${JSON.stringify(raw.formatVersion)}, expected ${MINDOODB_APP_DEFINITION_VERSION}.`,
    );
  }

  const appId = typeof raw.appId === "string" ? raw.appId.trim() : "";
  if (!appId) {
    errors.push("App definition is missing a non-empty appId.");
  }

  const label = typeof raw.label === "string" ? raw.label.trim() : "";
  if (!label) {
    errors.push("App definition is missing a non-empty label.");
  }

  const runtime = raw.runtime;
  if (runtime !== undefined && runtime !== "iframe" && runtime !== "window") {
    errors.push(`App definition runtime must be "iframe" or "window", received ${JSON.stringify(runtime)}.`);
  }

  const hosting = raw.hosting;
  if (hosting !== undefined && hosting !== "external" && hosting !== "hosted") {
    errors.push(
      `App definition hosting must be "external" or "hosted", received ${JSON.stringify(hosting)}.`,
    );
  }

  const description = readOptionalString(raw, "description", errors);
  const version = readOptionalString(raw, "version", errors);
  const defaultLaunchDatabaseId = readOptionalString(raw, "defaultLaunchDatabaseId", errors);
  const networkAllowlist = readNetworkAllowlist(raw.networkAllowlist, errors);
  const launchParameters = readStringRecord(raw, "launchParameters", errors);
  const databases = readDatabases(raw.databases, errors);
  const permissions = readPermissions(
    raw.permissions,
    "App definition permissions",
    MINDOODB_APP_DEFINITION_REGISTRATION_PERMISSIONS,
    errors,
  ) as MindooDBAppDefinitionRegistrationPermission[] | undefined;

  const allowPopups = readOptionalBoolean(raw, "allowPopups", errors);
  const allowCamera = readOptionalBoolean(raw, "allowCamera", errors);
  const allowMicrophone = readOptionalBoolean(raw, "allowMicrophone", errors);
  const allowGeolocation = readOptionalBoolean(raw, "allowGeolocation", errors);
  const allowClipboardWrite = readOptionalBoolean(raw, "allowClipboardWrite", errors);
  const allowMotion = readOptionalBoolean(raw, "allowMotion", errors);
  const allowLocalFonts = readOptionalBoolean(raw, "allowLocalFonts", errors);
  const allowScreenCapture = readOptionalBoolean(raw, "allowScreenCapture", errors);
  const allowWebRtc = readOptionalBoolean(raw, "allowWebRtc", errors);
  const allowWorkers = readOptionalBoolean(raw, "allowWorkers", errors);
  const allowFiles = readFilesPermission(raw.allowFiles, errors);
  const listing = readListing(raw.listing, errors);
  const accepts = readAccepts(raw.accepts, errors);
  const actions = readActions(raw.actions, errors);
  const backgroundTasks = readBackgroundTasks(raw.backgroundTasks, errors);
  const components = readComponents(raw.components, errors);
  const uses = readUses(raw.uses, errors);
  const agent = readAgentProfile(raw.agent, errors);
  const activity = readMindooDBAppActivitySpec(raw.activity, errors);
  const guest = readGuest(raw.guest, databases, errors);
  const agentToolPrefix = readOptionalString(raw, "agentToolPrefix", errors);
  let keys: MindooDBAppDefinitionKey[] | undefined;
  if (raw.keys !== undefined) {
    if (!Array.isArray(raw.keys)) {
      errors.push("App definition keys must be an array.");
    } else {
      keys = [];
      for (const [index, entry] of raw.keys.entries()) {
        const keyId = entry && typeof entry === "object" ? (entry as { keyId?: unknown }).keyId : undefined;
        if (typeof keyId !== "string" || !/^(?:bkgw|evgw)_[a-z0-9_]{1,48}$/.test(keyId)) {
          errors.push(`App definition keys #${index} must have a keyId "bkgw_" or "evgw_" followed by 1-48 lowercase letters, digits or "_", received ${JSON.stringify(keyId)}.`);
        } else if (keys.some((key) => key.keyId === keyId)) {
          errors.push(`App definition keys lists "${keyId}" more than once.`);
        } else {
          keys.push({ keyId });
        }
      }
      if (keys.length > 4) errors.push("App definition keys must not have more than 4 entries.");
    }
  }
  if (
    agentToolPrefix !== undefined
    && (!/^[a-z][a-z0-9_]{0,15}$/.test(agentToolPrefix) || agentToolPrefix.endsWith("_") || /^haven(?:_|$)/.test(agentToolPrefix))
  ) {
    errors.push(
      `App definition agentToolPrefix must be 1-16 lowercase letters, digits or "_", start with a letter and not be "haven", received ${JSON.stringify(agentToolPrefix)}.`,
    );
  }

  if (
    defaultLaunchDatabaseId
    && databases
    && !databases.some((database) => database.logicalDatabaseId === defaultLaunchDatabaseId)
  ) {
    errors.push(
      `App definition defaultLaunchDatabaseId "${defaultLaunchDatabaseId}" is not one of the declared databases.`,
    );
  }

  if (errors.length) {
    return { definition: null, errors };
  }

  return {
    definition: {
      format: MINDOODB_APP_DEFINITION_FORMAT,
      formatVersion: MINDOODB_APP_DEFINITION_VERSION,
      appId,
      label,
      description,
      version,
      runtime: runtime as MindooDBAppDefinition["runtime"],
      hosting: hosting as MindooDBAppDefinition["hosting"],
      networkAllowlist,
      allowPopups,
      allowCamera,
      allowMicrophone,
      allowGeolocation,
      allowClipboardWrite,
      allowMotion,
      allowLocalFonts,
      allowScreenCapture,
      allowWebRtc,
      allowWorkers,
      allowFiles,
      agentToolPrefix,
      ...(keys?.length ? { keys } : {}),
      permissions,
      launchParameters,
      defaultLaunchDatabaseId,
      databases,
      accepts,
      ...(actions ? { actions } : {}),
      ...(backgroundTasks ? { backgroundTasks } : {}),
      components,
      ...(uses ? { uses } : {}),
      listing,
      agent,
      ...(activity ? { activity } : {}),
      ...(guest ? { guest } : {}),
    },
    errors: [],
  };
}

/**
 * Turns an app origin into the fixed `haven-app.json` path next to `index.html`.
 * A URL that already points at the file is returned unchanged, so a pasted definition
 * URL works as well as a pasted app URL.
 */
export function resolveMindooDBAppDefinitionUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim();
  if (!trimmed) {
    return "";
  }

  const suffix = `/${MINDOODB_APP_DEFINITION_FILE_NAME}`;
  try {
    const url = new URL(trimmed);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    url.search = "";
    url.hash = "";
    url.pathname = path.endsWith(suffix) || path === suffix ? path : `${path === "/" ? "" : path}${suffix}`;
    return url.toString();
  } catch {
    const withoutSlash = trimmed.replace(/\/+$/, "");
    return withoutSlash.toLowerCase().endsWith(suffix) ? withoutSlash : `${withoutSlash}${suffix}`;
  }
}
