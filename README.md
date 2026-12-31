# mindoodb-app-sdk

Build apps that run inside **MindooDB Haven** -- the browser-based workspace for end-to-end encrypted, local-first data.

`mindoodb-app-sdk` is the TypeScript SDK that connects your web application to Haven through a secure message bridge. Your app runs in a sandboxed iframe (or a separate browser window) and gains access to databases, documents, attachments, virtual views, and live host events -- all without ever touching encryption keys or raw sync state.

## What is a MindooDB App?

[MindooDB](https://mindoodb.com) is an **end-to-end encrypted, local-first sync database**. Data is encrypted on the client before it ever leaves the device. Under the hood it uses [Automerge](https://automerge.org/) CRDTs so multiple users can edit concurrently and conflicts resolve automatically.

**Haven** is the browser-based workspace that sits on top of MindooDB. Users organize databases, applications, notes, and media on a visual grid -- think of it as a customizable home screen for encrypted data that works offline and syncs in the background.

A **MindooDB App** is any web application that uses this SDK to communicate with Haven. When Haven launches your app, it opens it inside a sandboxed iframe (or a new browser tab) and establishes a `postMessage` + `MessagePort` bridge. Through this bridge your app can:

- read launch metadata (user, theme, viewport, mapped databases, configured views)
- perform CRUD operations on JSON documents with full change history
- upload, download, and preview file attachments
- query virtual views with categorization, sorting, and aggregation
- react to live theme and viewport events from Haven

**Security model:** Every app runs on a **separate origin** inside a sandboxed iframe. It cannot access Haven's storage, cookies, or other apps. Haven decides exactly which databases and permissions each app receives -- your app only sees data that was explicitly shared with it.

## Architecture

```mermaid
flowchart TB
  subgraph haven["Haven (browser tab)"]
    direction TB
    ui["Haven UI<br/>(theme, viewport)"] --> bridge["Bridge Host<br/>(RPC + streams)"]
    bridge --> db["MindooDB<br/>(encrypted databases)"]
    subgraph app["Your App (sandboxed iframe / window)"]
      sdk["mindoodb-app-sdk"]
    end
    bridge -- "postMessage + MessagePort" --> sdk
  end
```

The bridge carries RPC calls (documents, views, database info), binary attachment streams, and push events (theme changes, viewport resizes) over a single `MessagePort`.

## Install

```bash
pnpm add mindoodb-app-sdk
```

## Get started in 5 minutes

The fastest way to start building is to clone the **example app**, run it locally, and connect it to Haven:

```bash
git clone https://github.com/klehmann/mindoodb-app-example.git
cd mindoodb-app-example
pnpm install
pnpm dev:local
```

This spins up a local Vite dev server on `http://localhost:4200` with hot module reload.

Then, in Haven:

1. Go to **Application settings** and register a new app pointing to `http://localhost:4200`.
2. Map one or more databases (and optionally views) to the app.
3. Launch the app -- it connects via the SDK bridge and displays live data.

From here, **fork or duplicate** the example project to start building your own app while exploring the platform in a running Haven client.

The example app is also deployed at **https://app-example.mindoodb.com** so you can register it in Haven without running anything locally.

> See the [mindoodb-app-example README](https://github.com/klehmann/mindoodb-app-example) for the full project walkthrough.

## Quick start (from scratch)

If you prefer starting from an empty project:

```ts
import { createMindooDBAppBridge } from "mindoodb-app-sdk";

// 1. Create the bridge and connect to Haven
const bridge = createMindooDBAppBridge();
const session = await bridge.connect();

// 2. Read the launch context
const ctx = await session.getLaunchContext();
console.log("Runtime:", ctx.runtime); // "iframe" | "window"
console.log("Theme:", ctx.theme.mode); // "light" | "dark"
console.log(
  "Databases:",
  ctx.databases.map((db) => db.title),
);

// 3. Subscribe to live host events
session.onThemeChange((theme) => {
  document.documentElement.dataset.theme = theme.mode;
});

session.onViewportChange((viewport) => {
  console.log("Iframe resized:", viewport.width, viewport.height);
});

// 4. Open a database and list documents
const db = await session.openDatabase(ctx.databases[0]!.id);
const result = await db.documents.list({ limit: 25 });
console.log("Documents:", result.items);

// 5. Open a Haven-configured view
//
// A "view" is a pre-built, categorized query that a Haven administrator
// attaches to your app (think: a pivot table over one or more databases).
// `ctx.views` is the list of views that were made available at launch time.
// `openViewNavigator()` returns a stateful "cursor" over the view's rows
// that you can page through and navigate entry by entry.
if (ctx.views[0]) {
  const viewNav = await session.openViewNavigator(ctx.views[0].id);

  // Move the cursor to the first row and read a batch of visible entries.
  await viewNav.gotoFirst();
  const page = await viewNav.entriesForward({ limit: 50 });
  console.log("View rows:", page.entries);

  // Always dispose when you are done -- this frees the host-side navigator.
  await viewNav.dispose();
}
```

When Haven launches your app it injects a `mindoodbAppLaunchId` query parameter into the URL. `connect()` reads it automatically -- no manual wiring needed.

> New to views? They are optional. If your app only needs raw document access you can stop at step 4. The full navigator API (paging, category expand/collapse, selection, child lookups, dynamic app-defined views via `session.createViewNavigator()`) is documented in the [Virtual Views](#virtual-views) section below, and the [`mindoodb-app-example`](https://github.com/klehmann/mindoodb-app-example) repo shows an end-to-end UI built on top of it.

## Core concepts

### Launch context

After connecting, call `session.getLaunchContext()` to receive the initial host snapshot:

```ts
interface MindooDBAppLaunchContext {
  appId: string;
  appInstanceId: string;
  appVersion?: string;
  launchId: string;
  runtime: "iframe" | "window";
  theme: { mode: "light" | "dark"; preset: string };
  viewport: { width: number; height: number } | null;
  locale: string; // Haven's UI language as a BCP-47 tag, e.g. "de"
  tenantId?: string;
  preferredDatabaseId?: string;
  user: { id: string; username: string };
  browserFeatures?: MindooDBAppBrowserFeatures;
  launchParameters: Record<string, string>;
  databases: MindooDBAppDatabaseInfo[];
  views: MindooDBAppResolvedViewDefinition[];
}
```

`viewport` is the iframe size at launch time. It is `null` when the app runs in `window` mode (separate browser tab). Later changes arrive through `onViewportChange()`.

You can use `runtime` to decide when a host-rendered overlay is necessary:

```ts
const ctx = await session.getLaunchContext();

if (ctx.runtime === "iframe") {
  // Prefer host-rendered menus when clipping outside the iframe matters.
} else {
  // A regular in-app menu is often fine in a separate window.
}
```

`browserFeatures` says which browser features Haven leaves available to the app: `popups`, `camera`, `microphone`, `geolocation`, `clipboardWrite`, `motion`, `localFonts`, `screenCapture`, `webRtc` and `workers`. `false` means Haven blocks the feature for this app, through the iframe sandbox, its `allow` attribute or the hosted app CSP, and the user has to enable it in the app's settings. The browser cannot report these restrictions to the app itself, so check them in an initial setup instead of letting a call fail silently:

```ts
const ctx = await session.getLaunchContext();

if (ctx.browserFeatures && !ctx.browserFeatures.microphone) {
  showSetupHint("Voice notes need microphone access. Enable it for this app in Haven's app settings.");
}
```

Each flag matches the app definition field of the same name (`allowCamera`, `allowPopups`, …), so an app that always needs a feature can request it there. The field is absent on older hosts; treat that as unknown.

### Host-rendered menus

When your app runs inside an iframe, Haven can render a structured menu above the iframe chrome. This is useful for context menus, toolbar drop-downs, and simple pickers such as font-family or font-size lists.

```ts
const result = await session.menus.show({
  anchor: {
    type: "point",
    x: event.clientX,
    y: event.clientY,
  },
  kind: "context",
  items: [
    { id: "rename", label: "Rename" },
    { separator: true },
    { id: "delete", label: "Delete", destructive: true },
  ],
});

if (result.action === "selected") {
  console.log("Chosen action:", result.itemId);
}
```

Rect anchors work well for button-triggered menus:

```ts
const bounds = button.getBoundingClientRect();
const frameBounds = document.documentElement.getBoundingClientRect();

await session.menus.show({
  anchor: {
    type: "rect",
    rect: {
      left: bounds.left - frameBounds.left,
      top: bounds.top - frameBounds.top,
      width: bounds.width,
      height: bounds.height,
    },
  },
  kind: "dropdown",
  placement: "bottom-start",
  items: [
    { id: "sans", label: "Sans Serif", checked: true },
    { id: "serif", label: "Serif" },
  ],
});
```

Important constraints:

- Menus are host-rendered and data-only. Apps cannot pass HTML, CSS, or script.
- `show()` resolves to either `{ action: "selected", itemId }` or `{ action: "dismissed", reason }`.
- Call `session.menus.hide()` if your app needs to explicitly dismiss a pending host menu.
- Host-rendered menus are intended for `runtime === "iframe"`. Window-mode apps can usually show local menus instead.

### Host focus and notifications

A click inside the iframe already asks Haven to focus this launch. Call `requestHostFocus()` when the app should take focus without a click.

`hasHostFocus()` is true only when this launch is the surface the user is looking at: the focused tile on the active workspace page, or this launch open as a standalone runner. A background tile, another page, or another app is false. `onHostFocusChange()` fires when that answer changes, so a long task can decide whether to notify without polling.

```ts
const stop = session.onHostFocusChange((focused) => {
  if (!focused) {
    void session.notify({
      id: "sync",
      severity: "info",
      text: "Sync finished",
    });
  }
});

await session.notify({
  id: "progress",
  severity: "info",
  text: "10%",
  durationMs: 1500,
});
```

Show a notice when the app does not have host focus, or when a long task finishes and the user may have looked away. Do not notify while `hasHostFocus()` is true and the user is already looking at the app.

Haven uses the app's registration label as the headline and ignores any title from the app. Pass the same `id` to update that notice in place. Omit `id` to add another notice. An id only matches notices from this launch. Omit `durationMs` and the notice stays until the user dismisses it or clicks it. A duration is clamped to about 1–8 seconds, which fits a short progress step such as "10%". Clicking the notice brings that launch back. The close button only dismisses it.

### Agent tools (WebMCP)

An app can offer its own operations to AI agents. Haven registers them with the browser's agent interface ([WebMCP](https://webmachinelearning.github.io/webmcp/)) next to Haven's own tools, so an agent in the browser — or a local agent connected through a WebMCP bridge — can call "create a mind map", "list open tasks" or "attach this file" instead of clicking through the UI.

The app declares tools; `execute` runs inside the app. Haven validates the declarations, prefixes the names with the app's tool prefix (`todo_list` for `"agentToolPrefix": "todo"` in `haven-app.json`; without it Haven derives one from the app id or label), checks permission, asks the user before consequential calls, and forwards each call over the bridge. The tools disappear when the app closes.

Agents only see an app's tools while the user has **Agent tools** switched on in Haven (Settings → General) **and** has allowed this app (**Offer tools to AI agents** in the app's settings). Neither can be set by `haven-app.json`. `registerTools()` works either way; `enabled` in its answer says whether agents can call the tools right now.

```ts
import { createViewLanguage, MindooDBAppAgentToolError } from "mindoodb-app-sdk";

const v = createViewLanguage<{ title: string; status: string; due: string }>();

if (session.agent) {
  await session.agent.registerTools([
    {
      name: "tasks_search",
      description:
        "Finds tasks by part of the title. Returns taskId, title, status and due date. " +
        "Use the taskId with todo_tasks_complete.",
      inputSchema: {
        type: "object",
        required: ["query"],
        properties: { query: { type: "string", description: "Part of the title." } },
      },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      async execute(input) {
        const result = await database.documents.query({
          filter: v.contains(v.lower(v.field("title")), v.string(String(input.query).toLowerCase())),
          fields: ["title", "status", "due"],
          limit: 20,
        });
        return { tasks: result.rows.map((row) => ({ taskId: row.docId, ...row.fields })) };
      },
    },
    {
      name: "tasks_complete",
      description: "Marks a task as done. taskId comes from todo_tasks_search; never pass a title.",
      inputSchema: {
        type: "object",
        required: ["taskId"],
        properties: { taskId: { type: "string" } },
      },
      async execute(input) {
        const taskId = String(input.taskId ?? "");
        const task = await database.documents.get(taskId).catch(() => null);
        if (!task) {
          throw new MindooDBAppAgentToolError("NOT_FOUND", `No task "${taskId}".`, "call todo_tasks_search");
        }
        await database.documents.update(taskId, { set: { status: "done" } });
        return { taskId, status: "done" };
      },
    },
  ]);

  // What the user has open, for "this task" / "the selected one". Small and semantic.
  await session.agent.setContext({ view: "list", selectedTaskId: null });
}
```

- **`registerTools(tools)`** replaces the app's whole tool set; call it again when the set changes (e.g. after a document opens). At most 64 tools; names are lower case, digits and `_`, starting with a letter. Fewer is better: every tool costs the model context on each request and makes choosing harder, so large apps register the tools of the area the user has open and add the rest on demand.
- **`description`** is written for a model: what the tool does, when to use it, where ids come from, what it returns. **`inputSchema`** is a JSON Schema object; use `enum` for fixed choices.
- **`annotations`**: `readOnlyHint` for reads; `consequentialHint` for anything the user should confirm (sending, sharing, deleting) — Haven shows its own confirmation dialog and a refusal reaches the agent as `NOT_ALLOWED`; `untrustedContentHint` when the result contains text other people wrote.
- **Errors**: throw `MindooDBAppAgentToolError(code, message, requiredAction?)` with `NOT_FOUND`, `INVALID_INPUT`, `INVALID_STATE`, `STATE_CHANGED`, `NOT_ALLOWED` or `FAILED`; `requiredAction` tells the agent what to do next ("call todo_tasks_search"). Any other exception becomes `FAILED`. Haven passes the agent one JSON error.
- **Results** must be JSON. Return what changed (ids, new values), not just `ok`.
- **`scope`**: `"app"` (default) for the app's own operations ("list documents", "create a map"), `"document"` for operations on the document it shows ("write this paragraph", "set these cells"). See *Agent tools of embedded components* below.
- **`setContext(context)`** shows the app's state to agents in `haven_get_context` under the focused app.
- **Files** never travel through the agent. `agent.provideFile(blob, { name, mimeType })` hands Haven a file the app produced and returns a `fileRef` (valid ten minutes) for the agent to pass to `haven_files_export`, which saves it into the user's exchange folder. `agent.takeFile(fileRef)` returns a `File` the agent imported for this app with `haven_files_import`.
- **Images** for the agent to look at (a rendered slide, page or chart) go through `agent.provideImage(png, { name, alt, width, height })`. It returns a small marker (`{ type: "image", fileRef, … }`) to put anywhere in the tool's result. Haven replaces it with what the agent can use: an image for a model that sees images (Haven's assistant), a file in the exchange folder with its absolute path for agents on the same computer, otherwise a placeholder with `alt`. Do not return data URLs: agents get results as text, cut to a few thousand characters.
- A call that runs longer than two minutes fails with `FAILED`; files are limited to 50 MB.
- **History marks agent writes.** Bridge requests the app sends while `execute` runs carry the call's id, and Haven records the resulting document changes as made by an AI agent (shown as "Name (AI agent)" in the document history, stored encrypted inside the change). Nothing to do for tools that write before they return. An app that saves a tool's edit *later* (debounced autosave) passes the call on: `execute(input, { callId })` receives it, and `agent.withCall(callId, () => save())` attributes the writes inside. Haven accepts a call for two minutes after it finished. Limits: user edits saved while a tool runs are marked too, and with several tools running at once writes carry the most recently started call. Apps that write raw Automerge changes (`documents.automerge.applyChanges`) mark them themselves: `execute` gets `context.changeMessage` from Haven; make the agent's edit in changes of its own with `Automerge.change(doc, { message: context.changeMessage }, …)` and send them while the call runs. Haven refuses changes with a mark it did not hand out for the running call, and cannot add one itself (the message is part of the change hash).

#### An op guide for edit tools

Apps with an edit language (`apply_ops` batches, formatting changes) do better with short tool descriptions plus a reference the agent loads when it needs it. `createAgentGuideTool` builds that reference as a read-only tool (`ops_guide` by default): without arguments it returns the group list and one signature line per op; with `groups` it returns field tables, units, JSON examples and common mistakes of those groups.

```ts
import { agentGuideExamples, createAgentGuideTool, type MindooDBAppAgentGuideGroup } from "mindoodb-app-sdk";

const GUIDE: MindooDBAppAgentGuideGroup[] = [
  {
    name: "blocks",
    summary: "insert, replace, move and delete blocks",
    intro: "Block indexes come from todo_document_read and refer to the document before the call.",
    ops: [
      {
        name: "insertContent",
        signature: "{after, markdown}",
        fields: [
          { name: "after", type: "integer | {heading}", required: true, description: "-1 = document start" },
          { name: "markdown", type: "string", required: true, description: "One or more blocks." },
        ],
        examples: [{ op: "insertContent", after: -1, markdown: "# Agenda" }],
      },
    ],
    mistakes: ["Sending indexes from an old read: pass the revision, read again when refused."],
  },
];

const tools = [
  createAgentGuideTool({ documents: "todo_apply_ops", groups: GUIDE }),
  // apply_ops' description: "... Signatures and examples: todo_ops_guide."
];
```

A group can also bring its reference as ready Markdown in `content` (TeamSlides passes GenOffice's op docs). Test the examples: `agentGuideExamples(GUIDE)` lists them, so a unit test can dry-run each one through the edit tool.

#### Agent tools of embedded components

Agents work on three levels: Haven's own tools (`haven_*`), the tools of the app the
user has open, and the tools of the components that app embeds. A host such as Mindoo
CRM offers the *workbench*: finding, creating, filing, opening and closing documents.
The embedded editors offer the *content* of the one document each shows.

- **Embedded, an app offers only its `scope: "document"` tools.** It sees just its
  sandbox, so "list documents" or "create a document" would mislead; the host has its
  own tools for those. Register the same tool list either way; Haven drops the rest.
- **One component per app is active.** When a host shows two documents of the same
  app (two text documents side by side), the app's tool names belong to the active one:
  the newest, until the host calls `embed.setActive()`, e.g. when a tab comes to the
  front. Components of different apps (a spreadsheet next to a text) all keep theirs.
  Haven prefers the launch in the focused app, so a component in the CRM wins over the
  same app running in a background tab.
- **The host learns about its components' tools**: `embed.agentTools` is
  `{ prefix, names, active, enabled }` or `null`, `embed.onAgentToolsChange` follows it,
  and `embed.waitForAgentTools(timeoutMs)` resolves once the component offers tools.
  A host's "open document" tool can wait for it and tell the agent which tools to use
  next:

```ts
const embed = await session.embeds.open({ componentKey, databaseId, docId, container });
await embed.setActive();
const tools = await embed.waitForAgentTools(5000);
return { docKey, editorTools: tools ? { prefix: tools.prefix, names: tools.names } : null };
```

In tests, `host.setEmbedAgentTools(embedId, ["text_insert"])` acts as if the component
registered tools, and an app under test launched with `launchContext.embed` offers only
its document tools, as in Haven.

#### Agent profile: what agents learn before opening the app

Agents only see an app's tools while it runs. To pick the right app first, they call Haven's `haven_apps_describe`, which answers from the `agent` block of `haven-app.json`:

```json
"agent": {
  "summary": { "en": "Mind maps whose nodes are also tasks; the same nodes as Kanban, Gantt and spreadsheet.", "de": "…" },
  "capabilities": [
    { "id": "maps", "title": { "en": "Find, open and create maps", "de": "…" }, "tools": ["maps_list", "map_get", "map_create", "map_open"] },
    { "id": "nodes", "title": { "en": "Edit nodes and task fields", "de": "…" }, "tools": ["nodes_add", "nodes_update", "ops_guide"] }
  ],
  "examples": { "en": ["Turn these meeting notes into a mind map"], "de": ["…"] },
  "limits": { "en": ["Maps are trees: a node has one parent"], "de": ["…"] },
  "guide": { "en": "agent/agent.en.md" }
}
```

- **`summary`**: neutral, 1-3 sentences, at most 400 characters per locale; `en` is required.
- **`capabilities`**: 1-8 entries; `tools` names the tools as in `registerTools` (no prefix, no `haven_*`). Together they should cover every tool.
- **`examples`**, **`limits`**: up to 8 strings per locale.
- **`guide`**: Markdown how-to per locale, a path relative to `haven-app.json` (at most 8 KB): typical steps, where ids come from, pitfalls. Parameter tables belong in the tools (or `ops_guide`), not here. Haven fetches it cross-origin, so serve it with `Access-Control-Allow-Origin: *` like `haven-app.json` (Cloudflare: an `/agent/*` rule in `public/_headers`).

Keep the profile honest with a unit test: `checkAgentManifest` from `mindoodb-app-sdk/testing` compares it with the registered tools and fails when a capability or the guide names a tool that does not exist (`assertAgentManifest` throws instead):

```ts
import { assertAgentManifest } from "mindoodb-app-sdk/testing";

const tools = createMyAgentTools(deps);
const warnings = assertAgentManifest({
  definition: JSON.parse(readFileSync("public/haven-app.json", "utf8")),
  tools,
  guideTexts: { "agent.en.md": readFileSync("public/agent/agent.en.md", "utf8") },
});
expect(warnings).toEqual([]); // every tool belongs to a capability
```

`session.agent` is absent on hosts without agent tools, so check for it. `registerTools()` answers `{ enabled, exposedNames }`: show from `enabled` whether agents can call the tools right now (and that **Offer tools to AI agents** switches them on), and use `exposedNames` when you display the names agents see. There is no event when the user changes the setting later; register again (e.g. when the app regains focus) to refresh it.

#### A recommended tool set for a data app

What the open-source SDK example app and TodoManager offer, from small to large:

- `get_context`: the open database, read-only or not, the signed-in user, today's date, what is selected. Agents call it first.
- `list` / `search`: exact criteria through `documents.query` filters on the summary buffer, topics through a full-text `text` clause, bounded output with `truncated`. Check `db.getFulltextSetup()` first: Haven rejects `text` with `fulltext-not-enabled` when the database has no index, while the mock answers anyway.
- `get`, `create`, `update`, `delete` over a small public model, never storage field names; `delete` with `consequentialHint`. Batch with lists so one call is one step.
- `undo` (and `history`/`redo` in larger apps): every write call is one undo step marked as made by an agent; undo refuses with `STATE_CHANGED` when the document changed since, so agents never overwrite user work.
- `users_search` when the app stores people: look names up in the tenant directory (`directory` permission) and store the directory id.

Small reference: `src/features/agent/` and `src/app/useAgentSection.ts` in [mindoodb-app-example](https://github.com/klehmann/mindoodb-app-example) (eight tools, undo, profile test). Full-size: `src/features/agent/` in [mindoodb-app-todomanager](https://github.com/klehmann/mindoodb-app-todomanager) (search, undo/redo/history, directory lookup, agent profile). Both are open source; copy from them.

#### Testing agent tools

- **Unit**: call `execute` directly with a database from `createMockMindooDBAppSession`.
- **End to end**: `createFakeBridgeHost({ agentToolPrefix, agentToolsEnabled, agentConsent })` connects the real bridge; `host.agent.tools()`, `host.agent.context()` and `host.agent.call(name, input)` act as the agent, and `call` answers `{ ok, result }` or `{ ok: false, error }`; `agentConsent: "deny"` plays a user who declines a `consequentialHint` call (`NOT_ALLOWED`).
- **In the browser**: the `/__haven-test/` page (`mountHavenTestHost`) lists the tools with a call button. Pass `agentToolPrefix: definition.agentToolPrefix`; without it the page derives the prefix from the app id, so the names differ from Haven's.

How to design tools that agents use well is in the [best practices guide](https://github.com/klehmann/MindooDB/blob/main/docs/best-practices.md) (section "Offer operations to AI agents").

### Host-owned drag

When two apps run as visible workspace chicklets, native HTML5 drag dies at the iframe boundary. The SDK therefore hands the gesture to Haven: the source starts it, Haven draws a PNG ghost above every frame, and the target hit-tests the drop.

```ts
await session.drag.setProfile({
  accepts: ["text/plain", "text/markdown", "application/json", "application/x-mindoo-document"],
  onOver: (event) => {
    const zone = document.elementFromPoint(event.x, event.y)?.closest("[data-drop-zone]");
    return { accept: Boolean(zone), effect: zone ? "copy" : "forbidden" };
  },
  onDrop: (event) => {
    console.log(event.items["text/markdown"]);
  },
});

const unbind = session.drag.bindSource(cardEl, {
  offers: () => [
    { type: "text/plain", data: "Hello" },
    { type: "text/markdown", data: "**Hello**" },
  ],
});
```

`bindSource` starts after an 8px mouse/pen move, or a 400ms long-press on touch (so lists can still scroll). After start, the source frame keeps the pressed pointer (browsers do not retarget mouse-capture into Haven) and forwards `pointermove` / `pointerup` to the host. You can also call `session.drag.start` yourself with a PNG `ArrayBuffer` preview, then `reportPointer` / `release`. v1 is **copy-only** and **iframe-only**. Well-known types: `text/plain`, `text/markdown`, `application/json`, `application/x-mindoo-document`.

**Files.** A drag can also offer files (an invoice PDF, an XRechnung). Nothing is produced when the drag starts: `read()` runs only when a target asks for the file after the drop, so a drag that ends on a text field never builds the PDF. Targets name the file types they take with `acceptsFiles` (MIME types or patterns such as `image/*`) and read the files they want from the drop event:

```ts
// Source
session.drag.bindSource(rowEl, {
  offers: () => [{ type: "text/markdown", data: "**Invoice RE-2026-0012** · 1,234.50 €" }],
  files: () => [{ type: "application/pdf", name: "RE-2026-0012.pdf", read: () => renderPdf(docId) }],
});

// Target
await session.drag.setProfile({
  accepts: ["text/plain"],
  acceptsFiles: ["application/pdf", "image/*"],
  onOver: (event) => ({ accept: event.files.length > 0 || event.types.length > 0 }),
  onDrop: async (event) => {
    for (const file of event.files) await attach(file.name, await file.read());
  },
});
```

A drag offers at most 8 files of up to 50 MB each; `read()` works for two minutes after the drop. Havens without file drags leave `files` empty.

**Own drags.** Haven offers a drag only to other apps. An app whose drags should also land in itself (an attachment dragged from a mail into a mail being written, both in one frame) sets `acceptsOwnDrags: true`: its `onOver` / `onDrop` then also run for its own drags, without `from`. Any other app's frame under the pointer (a floating window, an overlay, a component inside the app) still gets the drop there, and a release where the app's `onOver` said no ends as a `gap`, as before. Havens without it ignore the flag.

**Testing.** The fake host and the browser test host (`/__haven-test/`) play Haven's side: `host.drag.drop({ x, y, items, files })` drops on the app as another app would, `host.drag.over(...)` returns its hover answer, `host.drag.started()` lists the drags the app started and `host.drag.readFile(id)` asks it for an offered file. The test host panel has a "Drag & drop" section for the same by hand: point at the app to see whether it accepts, click to drop, and save the files the app's own drags offer.

#### Tables between apps: `mindoo.table@1`

Apps that show rows (time entries, invoice lines, spreadsheet cells) exchange them in one
small contract, so a source and a target need not know each other. A source offers a
table three ways at once; a target reads the best one it understands:

| Type | Content | For |
| --- | --- | --- |
| `application/json` | `{ "$type": "mindoo.table@1", "columns": [{ "key", "label", "type" }], "rows": [[…]], "currency"?, "title"? }` | apps that understand the contract |
| `text/plain` | tab-separated with a header row, as copied from a spreadsheet | spreadsheets, text fields |
| `text/markdown` | a Markdown table | text apps, mail |

Column `type` is `date` (`"2026-11-02"`), `duration` (minutes as a number), `money` (a
decimal string such as `"640.00"`, currency in `currency`), `number` or `text`; empty
cells are `null`.

```ts
import { createMindooTable, mindooTableOffers, readMindooTable } from "mindoodb-app-sdk";

// Source: a row (or a selection) dragged to another app.
session.drag.bindSource(handleEl, {
  offers: () =>
    mindooTableOffers(
      createMindooTable(
        [
          { key: "date", label: "Date", type: "date" },
          { key: "title", label: "Title", type: "text" },
          { key: "hours", label: "Hours", type: "duration" },
        ],
        rows.map((row) => [row.date, row.title, row.minutes]),
      ),
    ),
});

// Target: JSON first, then a Markdown table, then tab/semicolon/comma separated text.
await session.drag.setProfile({
  accepts: ["application/json", "text/plain", "text/markdown"],
  onDrop: (event) => {
    const table = readMindooTable(event.items); // { headers, rows, typed } or null
    if (table?.typed) insertTyped(table.typed); // normalized values
    else if (table) insertText(table.headers, table.rows); // cells as text
  },
});
```

`mindooTableOffers(table, format)` takes an optional `format(value, column)` for the text
and Markdown versions (e.g. dates and money in the user's locale); keep the default for
`text/plain` when spreadsheets should read the values. `parseDelimitedText` and
`parseMarkdownTable` are the readers on their own, for pasted text and CSV files.

### Links to documents

`session.links` makes links to the app's documents that colleagues in the same tenant can open, in a mail, a chat or another app:

```ts
const { url, markdown } = await session.links.create({
  databaseId: "invoices",          // logical id from haven-app.json
  docId,
  target: `line=${lineId}`,        // optional place in the document, after "#"
  title: "Invoice RE-2026-0012",   // only for the Markdown form
});
// https://haven.mindoodb.com/open/<tenantId>/<appId>/invoices/<docId>#line=l_4

session.links.onOpened(({ databaseId, docId, target }) => openDocument(docId, target));
```

Haven opens such a link through the recipient's own installation of the app (same `appId`, a mapping of that database in that tenant): it starts or focuses the app and hands the document to `onOpened`. A link that started the app is held until the handler is registered. Links carry ids only, never titles or contents, and `target` (max. 500 characters) sits after `#`, so servers never log it. The mocks answer with `https://haven.mindoodb.com/open/…` links and let tests open one (`mock.links.open(...)`, `host.links.open(...)`); the browser test host lists the links the app created with an "Open" button.

**"Copy link".** Every app that opens documents should offer a "Copy link" command for the open document (in its document or file menu and in the context menu of document lists; `Ctrl/⌘+Shift+L` where the app has shortcuts). `session.links.copy` takes the same input as `create`; Haven puts the URL on the clipboard as plain text and, with a `title`, as an HTML link that mail and rich-text editors paste as the title, then confirms it to the user in its own words. The app needs no clipboard permission and no texts of its own:

```ts
const { status, url } = await session.links.copy({ databaseId: "invoices", docId, title: "Invoice RE-2026-0012" });
// "copied": on the clipboard, Haven said so · "shown": Haven shows the link with a Copy button
// "copiedByApp": older Haven, the SDK copied it from the app's frame: confirm it yourself
// "failed": nothing could copy it: show `url`
```

Call it from a click or a key press, and give the app an `onOpened` handler, or the link opens the app without the document. In the mocks, `mock.links.copied()` lists the copied links and `mock.links.answerCopy("shown")` plays a refused clipboard.

**Links inside an app.** A chat, a note or a mail can contain links to other apps' documents. A plain click on one would leave Haven for a new browser tab. Recognise such links with `session.links.parse(url)` (the parts `{ tenantId, appId, databaseId, docId, target }`, or `null` for any other URL) and open them in the running Haven on click:

```ts
anchor.addEventListener("click", async (event) => {
  if (!session.links.parse(anchor.href)) return;      // an ordinary web link
  event.preventDefault();
  const { status } = await session.links.open(anchor.href);
  // "opened": Haven started or focused the app in the link's tenant and handed it the document
  // "noTenant" | "noApp" | "noDatabase": Haven tells the user why it cannot open the link
  // "external": an older Haven; the link was opened in a new browser tab
});
```

`open` works for links to other apps and to the app itself (it then arrives at its own `onOpened`). `parseMindooDBAppLink(url)` is the same parser without a session. In the mocks, `mock.links.openRequests()` lists what the app asked to open and `mock.links.answerOpen("noApp")` sets the answer for links to other apps.

**Any other link the user clicks.** Apps run in a sandboxed frame that may not open new tabs by itself, so `window.open(url)` and `<a target="_blank">` fail or are blocked as pop-ups. Hand every link the user clicks in the app's content (a web page, `mailto:`, `tel:`, an app document link or a link to a page of Haven) to `session.links.openUrl`, from the click:

```ts
anchor.addEventListener("click", async (event) => {
  event.preventDefault();
  const { status } = await session.links.openUrl(anchor.href);
  // "external": a new browser tab, or the system's browser/mail/phone app in Haven's desktop and mobile apps
  // "navigated": a page of this Haven (e.g. its database browser); Haven went there itself
  // "opened" | "noTenant" | "noApp" | "noDatabase": an app document link, as with `open`
  // "shown": the browser blocked the new tab; Haven shows the link with an Open button
  // "failed": an older Haven and a blocked tab: show the URL · "invalid": not http(s), mailto or tel
});
```

In the mocks, `mock.links.openedUrls()` lists the URLs the app asked to open and `mock.links.answerOpenUrl("navigated")` sets the answer for those that are not app document links (default `external`).

### Live channel: typing notices, presence, positions

Some things are worthless after seconds and must not become documents: "Anna is typing", who has the room open, a position on a map. MindooDB stores are append-only, so writing them as documents would keep every keystroke forever. `session.live` is an ephemeral channel per database for exactly this:

```ts
const channel = await session.live.open({ databaseId: "rooms:" + roomId });   // needs the "live" permission
// in a private group: session.live.open({ databaseId, groupKeyDocId: "group" })

channel.onMessage(({ from, type, data, sentAt }) => {
  if (type === "typing") showTyping(from);
});
channel.onState((state) => setLiveAvailable(state === "connected"));

await channel.send("typing");                 // at most every few seconds while the user types
await channel.close();                        // when the room closes
```

- A message reaches the people who have the same database's channel open **right now**, through the sync server. It is not stored, not replayed and not retried.
- Haven encrypts it with a key of the database's readers (with `groupKeyDocId`: the group's key, so only current members read it) and signs it. The server relays ciphertext. `from` is the sender's username as Haven checked it against the tenant directory, never a field the sender filled in.
- The app never gets its own messages back.
- `state` is `connected`, `connecting` (Haven reconnects by itself) or `unavailable` (no server for this database, or an older server or Haven). `send` does nothing while unavailable. **The app must work without the channel**: the database and its sync stay the source of truth, so never send anything that has to survive.
- Keep messages small (about 8 KB of JSON at most) and rare. Haven and the server throttle floods; for a typing notice, send at most every three seconds and let it expire on the receiving side after about five.
- The server sees who sends when on which database's channel. Presence is therefore something users should be able to switch off.

Declare the permission in `haven-app.json`: `"permissions": ["write", "live"]`. In tests, two mock sessions of the same tenant and database reach each other (the test host's "Two users" mode included); `mock.live.receive(databaseId, { from, type, data })` plays another person, `mock.live.sent()` lists what the app sent, and `mock.live.setState("unavailable")` plays a host without the channel.

### Direct transfer: large files straight to another person's device

`session.transfer` hands a file from this device to one other person's device without storing it anywhere: not on the server, not in a database, not in the conversation's history. Both devices must be online at the same time, and the offer lasts as long as the sending app is open. Use it for big or throwaway files; use attachments for everything that has to stay.

```ts
// Sender: Haven keeps the file on this device and serves it block by block.
const outgoing = await session.transfer.offer({ file, to: otherUsername });
outgoing.onProgress(({ state, bytes, total }) => showProgress(state, bytes / total));
await channel.send("xfer.offer", outgoing.descriptor); // the app does the signalling
// later: await outgoing.cancel();

// Receiver: `from` is the live message's checked sender.
channel.onMessage(async ({ from, type, data }) => {
  if (type !== "xfer.offer" || !isMindooDBAppTransferDescriptor(data)) return;
  // ... after the user accepted:
  const incoming = await session.transfer.receive(data, { from });
  incoming.onProgress(({ state, bytes, total }) => showProgress(state, bytes / total));
  const received = await incoming.file;  // a File, checked block by block
  saveToDisk(received);
  await incoming.discard();              // drop the bytes Haven kept for it
});
```

- The bytes travel over Iroh (QUIC, end-to-end between the two devices, through a relay where no direct path exists) or the local network in Haven's mobile app. Each 1 MB block is encrypted with AES-256-GCM under a key that only the descriptor carries, so the descriptor must travel encrypted: send it on a live channel of the conversation (with `groupKeyDocId` in a private chat).
- Haven serves the file only to devices of `to`, and fetches only from a device of `from`.
- A dropped connection pauses (`paused`) and continues where it stopped.
- `available()` is `false` on hosts without Iroh or on an older Haven; hide the action then.
- In tests, offers of all mock sessions of one page reach each other (the test host's "Two users" mode included); `mock.transfer.setPace(steps, ms)` controls how fast mock progress moves and `mock.transfer.setAvailable(false)` plays a host without transfers.

### Receiving files and content

Users can hand content to your app: files from the iOS/Android share sheet, "Open with Haven", the Files import folder, or files dropped/picked in Haven. Haven asks the user which app should receive it and only offers apps whose `haven-app.json` declares that they take it:

```json
"accepts": [
  {
    "id": "attach",
    "label": { "en": "Attach to the open document", "de": "An das offene Dokument anhängen" },
    "types": ["image/*", "application/pdf", "*/*"]
  },
  { "id": "import-assets", "label": "Import as asset set", "types": ["*/*"], "folders": true, "maxBytes": 524288000 }
]
```

Each entry is one choice in Haven's picker. `types` are MIME patterns (`text/plain` for shared text, `text/uri-list` for links), `folders: true` allows whole folders with relative paths, `multiple: false` limits it to one item, `maxBytes` caps the total size. Open apps are listed first.

```ts
session.onIncomingContent(async (content) => {
  if (content.acceptId !== "attach") {
    return { status: "rejected", message: "Unknown action" };
  }
  for (const item of content.items) {
    const blob = await item.read(); // streamed from Haven in 1 MiB chunks
    await attachments.add(item.path, blob);
  }
  return { status: "accepted", message: `${content.items.length} attachment(s) added` };
});
```

Register the handler once, early. Haven waits for it before delivering, so a launch started for a delivery receives it as soon as the handler exists. `item.path` is relative (`assets/logo.png` inside a shared folder) and never absolute. What the app does with the content is up to the app. The returned `status` and `message` are shown to the user; a throwing handler counts as `rejected`. In tests, `createMockMindooDBAppSession().emitIncomingContent({ acceptId, items })` plays Haven's part.

### Sending content to other apps

"Send to Chat", "Attach to a contact": an app hands content to another app with `session.apps`. What it sends has the shape of a drag: text **offers** (alternatives of the same thing, e.g. `text/markdown`, `text/plain`, `text/uri-list`, `application/x-mindoo-document`) and **files**. The target receives it like any other incoming content, through `session.onIncomingContent` and the `accepts` entries of its `haven-app.json`, so an app that takes dropped or shared files takes sent ones too.

```ts
// Which apps take a Word document and a link? (from their manifests, running or not)
const targets = await session.apps.targets({
  types: ["text/uri-list", "application/x-mindoo-document"],
  files: [{ type: DOCX_MIME }],
});
// → [{ targetId, appId: "mindoodb-app-chat", label: "Mindoo Chat", action: "Put in a chat message (draft)", running, sameTenant, … }]

const { url } = await session.links.create({ databaseId: "docs", docId, title });
const result = await session.apps.send({
  targetId: targets[0]?.targetId, // without it Haven shows its "send to app" picker
  offers: [
    { type: "text/uri-list", data: url },
    { type: "application/x-mindoo-document", data: JSON.stringify({ url, appId, databaseId: "docs", docId, title }) },
  ],
  files: [{ name: `${title}.docx`, type: DOCX_MIME, read: () => exportDocx(docId) }],
  source: { databaseId: "docs", docId },
});
// result.status: "accepted" | "partial" | "rejected" | "cancelled" (picker closed) | "unavailable"
// result.reply: what the target answered, e.g. a link to the chat draft
```

- **Discovery**: `targets()` lists one entry per app and `accepts` entry that takes the content: an app qualifies when one of its entry's patterns matches one of the offers, and every file. Running apps and the sender's own tenant come first; `blocker` marks apps that take the types but not this content (`multiple`, `size`, `folders`). Show them in a "Send to…" menu, or send without `targetId` and let the user pick in Haven's picker.
- **Readiness**: Haven starts the target if it is not running and delivers only once the target registered its `onIncomingContent` handler. A target that never does is `unavailable`.
- **Files** are read when `send()` is called: Haven keeps the bytes until the target took them, so the sender may close meanwhile. Limits: 16 offers of 1 MB, 20 files, 200 MB together.
- **On the target side**, `content.source` is `"app"`, `content.offers` holds all offers by type (as a drop's `items`), and `content.items` the files plus the first offer the `accepts` entry takes as a text or url item, so handlers written for shared content work unchanged. `content.from` names the sender (`appId`, `label`, `tenantId`, and the `databaseId`/`docId` it passed), filled in by Haven.
- **Replies**: the handler may return `reply: [{ type, data }]` (up to 8 offers of 64 KB), e.g. a link to the draft it made. The sender gets it in `result.reply`.
- `application/x-mindoo-document` is a JSON `MindooDBAppDocumentReference` (`url`, `appId`, `databaseId`, `docId`, `title?`, `type?`); `parseMindooDBAppDocumentReference(data)` reads it safely. Offer it in drags too.
- In tests, `mock.apps.setTargets()`, `mock.apps.sent()` and `mock.apps.answerSend()` play Haven's side of sending; over the bridge (`createFakeBridgeHost`, the browser test host) `host.incoming.emit({ acceptId, items, offers, from })` delivers content once the app subscribed and resolves with its answer, `reply` included.

### Opening another app (`session.apps.open`)

An app can open another app of its tenant, e.g. Mindoo Booking's "Edit web design" opens Mindoo CMS on the booking website:

```ts
const result = await session.apps.open({
  appId: "mindoodb-app-cms",
  databaseId: "mindoocms_booking", // the other app's logical database id; it gets it in links.onOpened
  installUrl: "https://app-cms.mindoodb.com/", // where to install it from when it is missing
});
// result.status: "opened" | "installed" | "declined" | "notInstalled" | "noDatabase" | "unavailable"
```

- Installed for the tenant: Haven starts the app or brings it to the front and hands it `{ databaseId, docId }` through `links.onOpened`, as for a link.
- Not installed: Haven asks the user whether to install it, from the App Store when it lists an app at that address, else from `installUrl` (Haven reads the definition there itself and shows what the app would get). It installs only an app with that `appId`, never without asking, and opens it afterwards (`installed`). The user's no is `declined`.
- In tests, `mock.apps.opened()` lists the calls and `mock.apps.answerOpen()` sets the answer (default `opened`).

#### Hints for the target

`send({ hints })` (and `attachments.sendToApp(docId, name, { hints })`) tells the target what the sender knows about the content: `people` (email, name, role `from`/`to`/`cc`/`author`), `subject`, `date`. The target gets them as `content.hints`, e.g. the CRM suggests the contact a mail attachment came from. They come from the sending app, so targets suggest from them and let the user decide.

#### Attachments: "Send to …"

Haven's attachment preview (`attachments.openPreview`) has a **Send to …** button: the file goes to another app or to Haven's shelf, from this app, without any code in the app. For an app's own attachment list (a context menu, a row button) there is `attachments.sendToApp`: Haven reads the file itself, so the bytes never pass through the app.

```ts
// Offer the apps that take this type, plus Haven's shelf (targetId MINDOODB_APP_SHELF_TARGET_ID)
const targets = await session.apps.targets({ files: [{ type: attachment.mimeType }] });
const result = await db.attachments.sendToApp(docId, attachment.fileName, { targetId: targets[0]?.targetId });
// without targetId Haven shows its picker
```

#### Haven's shelf ("Ablage")

The shelf holds files, texts and links the user puts aside, to take them into another app later: attachments gathered from several apps for one mail, a document for a chat, a text snippet for a reply. Haven keeps it per identity in a personal database, encrypted and synced to the user's devices; they stay until the user removes them. A removed item goes to the shelf's trash, where the user can restore it for 30 days; then, or when the trash is emptied, it is purged, not just deleted. Anything can go on it: Haven's send-to-app picker always offers it, and `session.apps.targets()` lists it as the target `MINDOODB_APP_SHELF_TARGET_ID` (`"haven:shelf"`). The user opens it from Haven's top bar.

An app cannot list the shelf. It asks the user to pick from it:

```ts
const items = await session.shelf.pick({ types: ["*/*"] }); // [] when cancelled or on older Havens
for (const item of items) await attachFile(item.file, { from: item.from?.label });
```

`types` are MIME patterns the app takes (other items are shown but cannot be chosen), `multiple` defaults to `true`. Each item has `name`, `type`, `kind` (`file`, `text`, `url`), the bytes as `file` and the app it came from in `from`. By default the picked items leave the shelf; the user can keep them. In tests: `mock.shelf.put([...])`, `mock.shelf.picks()`, `mock.shelf.answerPick(fn | null)`, `mock.shelf.removeAfterPick(false)`, and `attachments.sendToApp` sends show up in `mock.apps.sent()` (mock databases need `methods: { attachments: createMemoryAttachments() }` for real bytes).

##### Text snippets: "Put on shelf" and "Paste from shelf…"

Editors can offer two context-menu items for text: the selection goes on the shelf, and a snippet comes back from Haven's picker. The labels come from the SDK, so they read the same in every app:

```ts
import { mindooDBAppShelfMenuLabels } from "mindoodb-app-sdk";

const labels = mindooDBAppShelfMenuLabels(launchContext.locale); // { put: "Put on shelf", paste: "Paste from shelf…" }

// "Put on shelf": the selection in every format the app has
await session.shelf.put({ text: selection.text, html: selection.html, markdown: selection.markdown });
// { status: "accepted" } (Haven confirms it), "rejected" (with message), or "unavailable" on older Havens

// "Paste from shelf…": Haven shows the text snippets; they stay on the shelf
const [snippet] = await session.shelf.pickText(); // [] when cancelled
if (snippet) insert(snippet.html ?? snippet.markdown ?? snippet.text);
```

A snippet is at most `MINDOODB_APP_SHELF_SNIPPET_MAX_BYTES` (1 MB, all formats together); `title` is optional (Haven uses the first line). Picked snippets carry `title`, `text`, `html?`, `markdown?`, `pinned` and `from`. Pinned snippets are text modules the user keeps. In tests: `mock.shelf.putSnippet({...})`, `mock.shelf.snippets()`, `mock.shelf.textPicks()`, `mock.shelf.answerPickText(fn | null)`.

##### Haven's shelf app: `session.shelf.manage`

Haven's own shelf app (the one Haven installs itself) shows and manages the shelf; `session.shelf.manage` is for it alone. Any other app gets the error `not-allowed` and keeps the user's gestures above. A Haven without it answers `method-not-found`.

```ts
const { entries, tenants, targetTenantId, limits } = await session.shelf.manage.state();
const content = await session.shelf.manage.read(entries[0].id); // { entry, file, snippet? } or null
await session.shelf.manage.add([{ kind: "file", file }, { kind: "text", text, markdown }], { tenantId });
await session.shelf.manage.setPinned(id, true); // keep a file on this device (on-demand shelves)
await session.shelf.manage.updateText(id, { title, text, markdown });
await session.shelf.manage.rename(id, "Offer 2027.pdf"); // a file's name or a text's title; keep the extension yourself
await session.shelf.manage.remove([id]); // deleted and purged, like everywhere
await session.shelf.manage.setTargetTenant(tenantId); // where new items go
const stop = session.shelf.manage.onChange(() => reload());
session.shelf.manage.onAvailabilityChange((id, { state, bytesLocal, pinned }) => updateRow(id));
```

Every tenant has a shelf of its own; `state()` lists the items of all of them, each with `tenantId` and `tenantLabel`. Only the trash empties itself (see below); everything else stays until the user takes it off, and `add` fails with `shelf-full` beyond `limits`.

**Folders, trash and search.** An item can be in several folders, given as paths with a backslash between the levels. Removed items go to the trash and are purged after `limits.trashDays` days, or when the user says so:

```ts
const { folders, trash } = await session.shelf.manage.state(); // undefined on a Haven without them
await session.shelf.manage.assignFolders(ids, { add: ["Work\\Offers"], remove: ["Inbox"] }); // other folders stay; missing ones are created
await session.shelf.manage.createFolder("Work\\2027");
await session.shelf.manage.renameFolder("Work\\2027", "2028"); // the last level; items and subfolders come along
await session.shelf.manage.removeFolder("Work\\2028"); // the items stay on the shelf
await session.shelf.manage.trash(ids); // out of `entries`, into `trash`
await session.shelf.manage.restore(ids); // back, in the same folders
await session.shelf.manage.emptyTrash(); // purged: ask the user first, as for `remove`
const { ids: found, complete } = await session.shelf.manage.search("trade fair"); // names, texts and text in files
const byId = await session.shelf.manage.availability(visibleIds); // a large shelf leaves it out of `state()`
```

Entries carry `folders`, those in the trash also `trashedAt` and `expiresAt`. A Haven without all this leaves `folders` and `trash` out of `state()` and answers the calls with `method-not-found`: keep to `remove` there. `complete: false` means Haven is still reading files for the search.

Files carry `storage` and `availability`. `storage` is the tenant shelf's attachment setting on Haven's Sync page. Only with `"onDemand"` do files stay on the server until opened, so offer pinning only then. `setPinned` keeps a file on the device, like `session.attachments.pin`. `pinned` and `availability` (`local`, `remote`, `queued`, `downloading`, `error`) follow it. Texts and links are always on the device, and `setPinned` refuses them with `unsupported`.

In tests:
- `mock.shelf.entries()`, `mock.shelf.setTenants([...])`, `mock.shelf.allowManage(false)`;
- `mock.shelf.setAttachmentStorage(tenantId, "onDemand")`, `mock.shelf.setFileState(id, "remote")`;
- `mock.shelf.put` and `putSnippet` show up in `state()` too; `put` takes `folders`, `addedAt` and `tenantId`;
- `mock.shelf.addFolders(paths)`, `mock.shelf.setFileText(id, text)` for the search, `mock.shelf.omitAvailability(true)` for a large shelf, `mock.shelf.withoutFolders(true)` for an older Haven.

##### Right-click: clipboard and shelf

A browser does not let a page add items to its own context menu; an app can only replace it. And a click in Haven's menu is not a user action in the app's frame, so the app could not copy or paste after it (Safari, iOS and Haven Desktop refuse). Haven therefore does the clipboard part itself. For a text field or editor one call does it all:

```ts
import { bindShelfContextMenu } from "mindoodb-app-sdk";

const menu = await bindShelfContextMenu(session, editorElement, {
  getSelection: () => (editor.hasSelection() ? { text: editor.selectedText(), html: editor.selectedHtml() } : null),
  insert: (content) => editor.insertContent(content.html ?? content.text), // replaces the selection
  deleteSelection: () => editor.deleteSelection(), // enables Cut
  editable: () => !readOnly,
  locale: () => currentLocale, // Haven's locale; labels follow it
});
if (!menu.active) showShelfButtonsInToolbar(); // Haven cannot write the clipboard here: the browser menu stays
// later: menu.dispose()
```

Right-click then opens Haven's menu with **Cut, Copy, Paste, Put on shelf, Paste from shelf…** (and `extraItems`, whose ids go to `onItem`). Shift + right-click keeps the browser's menu with its spelling suggestions. The helper only takes over the right-click where `session.clipboard.status()` says Haven can write the clipboard; Paste is left out where reading is `denied` or `unsupported`.

Apps with their own context menu (Vega's node menu has many more items) use the parts:

- `session.clipboard.status()` → `{ write, read: "granted" | "prompt" | "denied" | "unsupported" }`.
- `session.clipboard.write({ text, html?, offers? })` in the click of the app's own menu: the SDK writes from the app's frame when it may (`allowClipboardWrite`), else Haven does. `offers` carry the app's own formats (`application/x-mindoo-vega-nodes`): the system clipboard only takes text and HTML, so Haven keeps the offers and returns them with the same text.
- `session.clipboard.read()` → `{ text, html?, offers? }` or `null`; always through Haven (an app frame may not read).
- In Haven's menu (`session.menus.show`): give items `clipboard: "copy" | "cut" | "paste"` and the menu `clipboard: { text, html?, offers? }`; Haven acts in the click and returns `result.clipboard` (`written`, `read` with `content`, or `failed`).
- `shelf.put` takes `offers` too, and `shelf.pickText` returns them.
- `mindooDBAppEditMenuLabels(locale)` and `mindooDBAppShelfMenuLabels(locale)` name the items in Haven's words.

In tests: `mock.clipboard.setStatus(...)`, `contents()`, `setContents(...)`, `writes()`, and `mock.menus.current()`, `select(itemId)`, `dismiss()` (items with `clipboard` act like Haven).

### Quick actions (iOS Shortcuts, Action Button, Siri)

An app can offer a few actions that run from outside Haven. In Haven's iOS app they appear in Shortcuts as "Run Haven action", so the user can put "Start timer" or "New task" on the iPhone's Action Button, ask Siri, or build their own shortcut around it. Declare them in `haven-app.json`:

```json
"actions": [
  { "id": "timer-toggle", "title": { "en": "Start or stop timer", "de": "Timer starten oder stoppen" } },
  {
    "id": "new-task",
    "title": { "en": "New task", "de": "Neue Aufgabe" },
    "text": { "label": { "en": "Title", "de": "Titel" } }
  }
]
```

Haven lists each action per installed app ("TimeRecords: Start or stop timer", with the tenant's name when the app is installed more than once), opens the app when the user runs it, and delivers the run:

```ts
session.actions.onInvoked(async (run) => {
  if (run.id === "new-task") {
    await tasks.create({ title: run.text ?? "" });
  } else if (run.id === "timer-toggle") {
    await timer.toggle();
  }
});
```

Register the handler once, early; a run that started the app waits until then. `text` is set only for actions that declare `text` and got one (`required: true` makes Shortcuts ask for it). Only the user runs actions: links and other apps cannot. A locked Haven asks to unlock first.

One exception, for mail apps: an action with `"links": ["mailto"]` also opens mailto links while Haven is the device's mail app (Android: "Send e-mail" from other apps; iOS: the default mail app). Haven runs it in the mail app opened last, with `source: "link"` and the whole link as `text` (`mailto:ada@example.com?subject=…&body=…`, RFC 6068). Any app or web page can send such a link, so the action should only prepare something, such as a new message the user still sends. In tests, `createMockMindooDBAppSession().emitActionInvoked("new-task", "Milk")` plays Haven's part.

### Changes the user takes back

When an AI agent changes documents through your app's tools, Haven collects the changes in a draft, and the open window of the app switches to that draft: queries, views and live queries show the agent's work, and what the user edits in the window goes into the draft too. The user looks through the draft and keeps or discards the changes, one document at a time or all at once. Your app keeps running through all of this, and its open views and live queries follow by themselves.

An editor that holds a document in memory has one thing to do. When the user discards changes, `onDocumentsReverted` names the documents:

```ts
session.onDocumentsReverted(({ databaseId, documents }) => {
  if (databaseId !== "main") return;
  for (const { docId, outcome } of documents) {
    const editor = openEditors.get(docId);
    if (!editor) continue;
    if (outcome === "removed") {
      editor.close({ save: false }); // the document was new and is gone
    } else {
      void editor.loadAnew(); // replace the content, do not merge
    }
  }
});
```

- **Register the listener right after connecting.** Haven reloads the frame of an app without a listener after a discard, which costs the user their place in the app. Before the discard such an app gets `onBeforeClose`.
- **Do not write anything from before the event**: pending saves, heads and Automerge replicas belong to the old state and would bring back what the user discarded. If the user has unsaved input, offer to keep it as a new document or a copy.
- **`restored` also covers a document that had been deleted**: it exists again.
- Keeping the changes needs nothing from your app and fires no event.
- Older hosts never fire it. In tests, `emitDocumentsReverted(event)` of the mock and test hosts does.

### Background tasks (work while the app is closed)

An app can ask Haven to start it now and then without a window, to do one kind of work nobody watches. The first kind is `"calendar"`: Mindoo Mail fetches the appointments of its external accounts, so the free/busy times and shared calendars Haven publishes stay current while the app is closed. Declare it in `haven-app.json`:

```json
"backgroundTasks": ["calendar"]
```

and register a handler once the app can do the work:

```ts
session.backgroundTasks.onRun("calendar", async (run) => {
  await syncCalendars({ until: run.deadline });
});
```

Haven runs the task in its background refresh (the native app's system wake-up). If the app is open, that launch gets the run; otherwise Haven starts it off-screen with `launchContext.backgroundTask` set to the kind, so the app can skip its usual start (first full sync, timers, prompts), and closes it once the handler settles or `run.deadline` passes. A rejected handler reports a failed run. In tests, `createMockMindooDBAppSession().runBackgroundTask("calendar")` plays Haven's part.

### Components: embedding another app's editor

An app can offer an editor to other apps, and an app can show such an editor inside
its own page — like an embedded control. TeamGrid offers its spreadsheet this way; a
CRM shows it next to its own folder tree without knowing about TeamGrid beforehand.

**Offering a component** (in `haven-app.json`):

```json
"components": [
  {
    "id": "sheet",
    "label": { "en": "Spreadsheet", "de": "Tabelle" },
    "icon": "icons/sheet.svg",
    "intents": ["create", "edit", "view"],
    "match": { "form": "teamgrid" },
    "create": { "title": "" },
    "children": { "linkField": "parentId", "match": { "type": "sheetChunk" } }
  }
]
```

`match` names the fields a root document carries; `children` (optional) says which
documents belong to a root. When a host opens the component, Haven copies the root and
its children into an in-memory sandbox and launches the app with that sandbox as its
only database. The launch context then carries `embed` (`docId`, `databaseId`,
`intent`, `hostAppLabel`): open that document, hide "New"/"Open", and finish with

```ts
await session.embedding.complete({ subject, summary, stats: { words } }); // or session.embedding.cancel()
```

`complete` takes plain JSON; `MindooDBAppEmbeddingResult` (`subject`, optional
`summary`, `thumbnail` as a small data URL, `stats`) is the shape hosts expect.

Haven writes every change back to the host's database as it happens and only lets the
component create documents that are children of the root.

**Kinds, contracts and references.** Three optional fields let hosts pick components by
what they do instead of by app:

```json
{
  "id": "person",
  "label": { "en": "Person", "de": "Person" },
  "intents": ["create", "edit", "view"],
  "match": { "form": "contactperson" },
  "category": "form",
  "provides": [{ "contract": "mindoo.contacts.person@1", "fields": { "parents": "companyIds" } }],
  "references": [
    { "field": "companyIds", "to": "mindoo.contacts.company@1", "match": { "form": "contactcompany" }, "show": ["subject"] }
  ]
}
```

- `category`: `editor` (content: a document, a spreadsheet, a map) or `form` (a record: a
  company, a person); hosts may treat a component without one as an `editor`. A CRM
  offers its editors under "New" and uses its forms elsewhere.
- `provides`: contracts the root documents fulfil (`<name>@<major version>`), so a host
  can rely on their shape; `fields` maps contract fields to this app's field names.
  Another app offering the same contract can take this one's place.
- `references`: fields that point at other root documents (not parts, unlike
  `children`), e.g. a person's company. Embedded, the component cannot see the host's
  database, so it asks Haven:

```ts
const companies = await session.embedding.lookup("companyIds", { query: "Mül" });
// [{ docId, fields: { subject } }]: only documents matching the reference's `match`,
// only its `show` fields. `docIds: [...]` fetches given ones (to show the current value).
```

**Embedding a component** (host app):

```ts
const [sheet] = await session.components.list({ intent: "create" });
const doc = await db.documents.create({ set: { ...sheet.createFields, crm: { folders: ["Offers"] } } });
const embed = await session.embeds.open({
  componentKey: sheet.key,
  databaseId: "crm",
  docId: doc.id,
  container: panel, // a positioned element; the component fills it
});
const closed = await embed.closed; // { reason: "completed" | "cancelled" | "closed" | "error", result? }
```

The SDK puts a frame into `container`, so the component is part of the host's page: it
scrolls, clips and resizes with it, and the host's menus and dialogs cover it like any
other element. The frame holds a page from Haven's origin that loads the component and
hands its connection to Haven, so the host cannot reach into the component or its data
channel. Haven tells the SDK where the container is (for the component's own menus);
the SDK follows the container's size and position by itself.

**Asking once.** The first time a host shows a component in one of its databases,
Haven asks the user whether that app may see the document. A host that shows several
components asks for all of them at once instead, e.g. right after `components.list`:

```ts
const { granted, pending } = await session.embeds.requestAccess({
  components: [
    { componentKey: sheet.key, databaseIds: ["crm"] },
    { componentKey: person.key, databaseIds: ["contacts"] }, // default: all its databases
  ],
});
```

Haven lists what is not allowed yet in one dialog; the user may untick entries. What the
user allowed or put off before is not asked again, so call it on every start. `open`
still asks for a pending pair when it is used, and asks again when a newer version of
the component wants more access (e.g. new `references`). In tests, `embedAccess` on the
mock plays the user (default: allow all).

**Unsaved changes.** A component reports whether it has changes it has not saved yet,
and saves when its host asks:

```ts
// component
watch(isDirty, (dirty) => void session.embedding.setDirty(dirty));
session.embedding.onSaveRequest(() => saveFile()); // throw to report a failure

// host, e.g. when the user closes the tab
if (embed.dirty) {
  const choice = await askSaveDiscardCancel();
  if (choice === "cancel") return;
  if (choice === "save") await embed.save(); // rejects with the component's error
  await embed.close({ discard: choice === "discard" });
} else {
  await embed.close(); // the component may still flush (onBeforeClose)
}
```

`embed.dirty` is `undefined` until the component reports anything, so a component that
never does is closed without asking; `embed.onDirtyChange` lets the host mark it (e.g. a
dot in its tab). `embed.save()` rejects with `unsupported` when the component has no save
handler.

**Checking before saving.** A component can tell hosts more about itself in
`supports`, and hosts filter on it:

```json
"supports": ["inspect:mindoo.inspect.document@1", "validate", "issues", "reveal"]
```

```ts
const [letterEditor] = await session.components.list({ requires: ["inspect:mindoo.inspect.document@1", "validate"] });
```

- `inspect:<contract>`: the component describes its document in a shared shape:
  `mindoo.inspect.document@1` (Word/Markdown: subject, outline with anchors, open
  placeholders and MERGEFIELDs, open comments and tracked changes, word count, text on
  request), `mindoo.inspect.spreadsheet@1` (sheets, named ranges, requested cells,
  formula errors with address), `mindoo.inspect.slides@1` (slide count, titles, empty
  placeholders). Anchors: `{ kind: "heading", id }`, `{ kind: "cell", ref: "Sheet1!B3" }`,
  `{ kind: "slide", index }`.
- `validate`: it asks before it saves, so the host can stop a save.
- `issues` / `reveal`: it shows a host's findings and scrolls to an anchor.

Changing `supports` does not ask users again; it grants no access.

```ts
// host
const letter = await embed.inspect<MindooDBAppDocumentInspection>(); // { outline, placeholders, … }
const rules = defineDocumentRules<MindooDBAppDocumentInspection>({
  contract: MINDOODB_INSPECT_DOCUMENT,
  rules: [mindooDBAppInspectRules.noOpenPlaceholders(), mindooDBAppInspectRules.noOpenTrackedChanges("warning")],
});
rules.attach(embed); // = embed.onBeforeSave(rules.beforeSave, { inspect: rules.request })
embed.onAfterSave(() => refreshTree());
await embed.showIssues(rules.checkRoot(doc.data)); // the root summary, see below
await embed.reveal({ kind: "heading", id: "h-3" });
await embed.callTool("text_insert", { text: "…" }); // any of its document agent tools

// component
session.embedding.provideInspection((request) => describeDocument(request));
session.embedding.onShowIssues((issues) => showIssuesPanel(issues));
session.embedding.onReveal((anchor) => scrollTo(anchor));
await session.embedding.save(async ({ inspection }) => {
  await db.documents.update({ docId, set: { ...changes, ...(inspection ? { inspection } : {}) } });
}); // throws MindooDBAppEmbedValidationError (with .issues) when the host's check stopped it
```

Haven never holds writes back: the component asks first (`embedding.validate`, which
`embedding.save` calls), Haven fetches the inspection the host asked for, passes it with
the root document to the host's `onBeforeSave` and answers the component: an `error`
stops the save, a `warning` asks the user whether to save anyway, and when the host does
not answer within about 5 s the component saves (`timedOut`). This covers saves the
user, the host (`embed.save()`) and agents start; an agent tool saves with
`save(flush, { interactive: false })`, where warnings do not stop it, and reports the
error's issues as its tool error. Standalone, `validate` answers `ok` at once.

`save` also hands `flush` a small summary of the inspection (at most 8 KiB, lists and
text shortened, counts exact) as an atomic value for the root's `inspection` field, so
hosts can check documents they do not have open: `rules.checkRoot(root)`, or
`readMindooDBAppInspectionSummary(root)`. Write it in standalone saves too.

In tests, the mock plays the components with `embedInspection`, `embedTools` and
`confirmSaveWarnings`, and records `getEmbedRequests(embedId)`; `validateEmbed(embedId)`
runs the host's check as if the component was about to save. For an app under test that
is a component, `embeddingValidation` plays the host, and `requestEmbeddingInspection`,
`requestEmbeddingShowIssues`, `requestEmbeddingReveal`, `getEmbeddingValidations` and
`getEmbeddingSaveCount` drive and observe it.

**Fields, templates and export.** Three more `supports` entries:

```json
"supports": ["variables", "template", "export:pdf", "export:png"]
```

```ts
// host
const embed = await session.embeds.open({
  componentKey, databaseId: "crmdata", docId: newDoc.id, container,
  template: { docId: templateId },            // the new document starts as a copy
  variables: [{ key: "company.name", label: "Firma", value: "Müller GmbH", group: "Firma" }],
});
await embed.setVariables(nextVariables);       // e.g. after the contact changed
const pdf = await embed.export({ format: "pdf" });        // a File
const preview = await embed.export({ format: "png", maxWidth: 480 });

// component
const variables = await session.embedding.getVariables(); // offer them under "Insert field ▸"
session.embedding.onVariablesChange((next) => refreshFields(next));
session.embedding.provideExport(async ({ format }) => (format === "pdf" ? await renderPdf() : await renderPng()));
// launchContext.embed.template: { docId } of the template in the sandbox (read only); copy it while the root is empty
```

`resolveMindooDBAppVariables(text, variables)` fills `{{key}}` placeholders for editors
without real fields. In tests, `embedExport` plays the components, `getEmbedRequests`
records exports, and for an app that is a component `embeddingVariables`,
`requestEmbeddingVariables` and `requestEmbeddingExport` drive it.

**Components of a whole app (`scope: "app"`).** Some components do not edit a host
document but show a part of their own app with its own data, e.g. a mail app's mailbox
inside a CRM:

```json
{ "id": "mailbox", "scope": "app", "label": { "en": "Mailbox", "de": "Postfach" }, "intents": ["view"] }
```

Such a component has no `match`, `create`, `children` or `references`. The host opens it
without a document, `session.embeds.open({ componentKey, container })`. Haven asks the user
once ("CRM may show the MindooMail mailbox") and launches the app with its own database
mappings and network access; `launchContext.embed.scope` is `"app"`, `databaseId` and
`docId` are empty. The host cannot read that data: it only gets what the component hands
over.

**Messages between host and component.** Either side sends the other a message and gets
an answer (plain JSON):

```ts
// component: the user files a mail
const answer = await session.embedding.request({
  type: "mindoo.file.document@1",          // what it is; shared meanings are contracts
  data: { fields, emails },                // plain JSON, up to 1 MiB
  files: attachments,                      // File[], up to 32 MiB together
});
session.embedding.onRequest(async (message) => {
  if (message.type === "mindoo.mail.compose@1") return { draftId: await createDraft(message) };
  throw new Error(`Unknown message ${message.type}`);
});

// host
embed.onRequest(async (message) => ({ docId: await fileDocument(message) }));
const { draftId } = (await embed.request({ type: "mindoo.mail.compose@1", data: draft, files })) as { draftId: string };
```

Without a handler on the other side a request fails with `unsupported`; a handler that
throws rejects it with its message. A request waits up to 10 minutes by default (the other
side may show a dialog first), `timeoutMs` changes that. Haven passes messages on unchanged
after checking sizes and types; it only lets a component talk to its own host. In tests,
`embedMessages` and `embeddingMessages` play the other side, `sendFromEmbed(embedId,
message)` and `requestEmbeddingMessage(message)` send one, and `getEmbedRequests` /
`getEmbeddingMessages` record them.

Havens that predate this lay the component over the container instead, above the host's
frame (`embed.placement === "overlay"`). The host then cannot draw on top of it: hide it
with `embed.setVisible(false)` while a menu or dialog of the host should be visible.
Without a `container`, pass `rect` (in this app's viewport) and keep it current with
`embed.setRect` to get that overlay explicitly.

The first time a host embeds a component, Haven asks the user.
In tests, `createMockMindooDBAppSession({ components })` records embeds
(`listEmbeds`, `closeEmbed`), and the `/__haven-test/` page draws a stand-in with
Done/Cancel buttons over the container. `createFakeBridgeHost({ embedFrameUrl })`
answers like a current Haven, so the SDK frames that URL in the container. Both
controllers simulate unsaved changes: `setEmbedDirty`, `failNextEmbedSave`, and for an
app under test that is a component, `getEmbeddingDirty` and `requestEmbeddingSave`.

**Host checklist.** What a host needs beyond the calls above (the "Embedded editors" tab of
[mindoodb-app-example](https://github.com/klehmann/mindoodb-app-example) is a small
complete host, `src/app/useEmbedsSection.ts`):

- `embeds.open` rejects with an `Error` whose `name` says why: `declined` (the user said
  no), `component-not-found` (the app is not installed or no longer offers it),
  `forbidden`, `database-not-found`, `document-not-found`, `invalid-request`,
  `unsupported` (a Haven without components). Explain these to the user.
- `requestAccess` never asks again for what the user put off; Haven asks for it when the
  document is opened. So say "Haven asks when you open one" instead of offering "ask again".
- `createFields` may contain nested values; copy it with a JSON round trip, not
  `structuredClone`, when the component sits in Vue reactive state.
- Keep fields of your own on the root top-level and prefixed (`exampleEditor`), so
  queries find them without `setSummarySetup`; nested fields (`crm.folders`) need a summary
  setup first.
- Copy the component's `children` link onto the root (or remember it) so you can still
  delete a document with all its children after the providing app was uninstalled.
- Keep the container mounted while the editor should live: removing the element (a tab
  rendered with `v-if`) closes the editor. Hide it with `v-show` and
  `embed.setVisible(false)` instead.
- With `placement === "overlay"` the SDK follows the container on resize and scroll, not
  when content above it changes height; keep banners and confirm bars out of the space
  above an open editor.

A host with agent tools marks the component in the front tab with `embed.setActive()`
and reads `embed.agentTools`; see *Agent tools of embedded components*.

#### Apps a host uses (`uses`)

A host that shows other apps' components lists those apps in its `haven-app.json`, so
the user gets them in the same step as the host instead of finding out later that an
editor is missing:

```json
"uses": [
  {
    "appId": "mindoodb-app-teamgrid",
    "url": "https://app-teamgrid.mindoodb.com/",
    "components": ["spreadsheet"],
    "required": true,
    "reason": { "en": "Spreadsheets in Vega are TeamGrid workbooks.", "de": "Tabellen in Vega sind TeamGrid-Arbeitsmappen." }
  }
]
```

When the host is installed, Haven shows these apps in one step: `required` ones are
installed with the host, the others as the user ticks them (apps already installed are
listed too). For all of them the host may show the listed components (all of the app's
when `components` is left out) in its databases without the prompt `embeds.open` would
otherwise show. `url` is the app's origin, `https:` (`http:` only on loopback); Haven
installs from its App Store entry when it has one for that origin. Without `uses`, or
when the user skips an app, a host still finds out with `components.list` and asks with
`embeds.requestAccess`, as before.

### Databases and capabilities

Each database mapped to your app carries a set of **capabilities** that Haven controls. Your app should check capabilities before attempting operations and adapt its UI accordingly.

| Capability    | Allows                                                       |
| ------------- | ------------------------------------------------------------ |
| `read`        | List and read documents                                      |
| `create`      | Create new documents                                         |
| `update`      | Update existing documents                                    |
| `delete`      | Delete documents                                             |
| `history`     | Access document revision history and historical snapshots    |
| `attachments` | List, upload, download, remove, and preview file attachments |
| `views`       | Create app-defined virtual views for this database           |
| `directory`   | List the tenant's users (`directory.listUsers()`), their names (`directory.lookupUsers()`), search them by name (`directory.searchUsers()`), MindooMail gateways and members' addresses there (`directory.mailGateways()`, `directory.mailAddressesFor()`), resolve signing keys |
| `freebusy`    | See when colleagues are busy (`calendar.freeBusy()`): times only, no details |
| `calendarshare` | See colleagues' calendars as each shares them (`calendar.colleagueEvents()`): titles and places of shared appointments |
| `sealedchannel` | Open an encrypted channel to a tenant-joined service       |
| `live`          | Ephemeral messages on the database's live channel          |

```ts
const db = ctx.databases[0]!;

if (db.capabilities.includes("history")) {
  // show history UI
}
if (!db.capabilities.includes("delete")) {
  // hide delete button
}
```

When the database is readable, `documents.list()` can also expose deleted document IDs by setting `status: "all"` or `status: "deleted"`. This is useful for app-side indexes and sync checkpoints.

### Database families

Some apps need not one database but one **per room, project or class**, created at
runtime. Declare a family in `haven-app.json`: `family: true` and a `databaseId` with
`${id}` exactly once.

```json
{ "logicalDatabaseId": "rooms", "label": "Chat rooms", "databaseId": "mchat_${id}", "family": true, "permissions": ["write", "delete"] }
```

The user grants the family once at install; the permissions apply to every member.
Haven creates nothing up front. The app opens members by id at runtime:

```ts
const room = await session.families.open("rooms", roomId);   // creates locally if needed, subscribes
await room.documents.create({ set: { text: "Hello" } });

await session.families.list("rooms");      // [{ family, memberId, databaseId: "rooms:<id>", subscribed }]
await session.families.subscribe("rooms", invitedRoomId);    // sync it without opening
await session.families.unsubscribe("rooms", roomId, { removeLocalCopy: true });
const stop = session.families.onChange(({ family, databases }) => refreshRoomList(databases));
```

- A member's binding id is `<family>:<memberId>` (`mindoodbAppFamilyBindingId`). It works
  with `openDatabase()` and every other database call, and subscribed members are in
  `launchContext.databases` with `family` and `familyMemberId` set. The family entry
  itself (no `familyMemberId`) is a template and cannot be opened.
- Member ids match `MINDOODB_APP_FAMILY_MEMBER_ID_PATTERN` (`[a-z0-9][a-z0-9_]{0,63}`).
  They become part of a database id the sync server sees, so use random ids, never names.
- **Which members live on a device** is the person's subscription list. Haven keeps it
  sealed in the tenant's `userdirectory` and syncs exactly the subscribed members, so a
  room joined on the phone arrives on the desktop too. `unsubscribe` stops syncing on all
  of the person's devices; with `removeLocalCopy` this device also deletes its copy.
- Whether the person may read or write a member at all is still the tenant's decision
  (keys, server rules). Subscribing to a database you are not allowed to sync fails at
  the server, not in the app.
- In tests, seed members as `"<family>:<memberId>"` keys of `mockDatabasesFromDefinition`;
  they start subscribed. `families.open` in the mock registers new members on the fly.

### Group keys: one member list for many documents

A chat has one member list and any number of messages. Make the member list a **group
document** (a document created with `recipients`) and create the messages with
`groupKeyDocId`: they use the group document's key series.

```ts
const group = await db.documents.create({ recipients: ["CN=Bob/O=Acme"], set: { name: "Project X" } });
await db.documents.create({ id: messageId, assumeUniqueId: true, groupKeyDocId: group.id, set: { text: "Hi" } });

await db.documents.addRecipients(group.id, ["CN=Carol/O=Acme"]);    // Carol reads all messages so far
await db.documents.removeRecipients(group.id, ["CN=Bob/O=Acme"]);   // key rotates: Bob reads nothing new
```

- Everyone the group document is sealed to can read the documents; adding a member
  reveals the whole history, removing one rotates the key (they keep what they already
  had, nothing written afterwards). Honest clients of a removed member hide the group
  and its documents on the next sync.
- The group document must be in the same database; the launching user must be a
  member to create with it. Snapshots report `groupKeyDocId` instead of a
  `decryptionKeyId`.
- With a caller-chosen `id`, pass `assumeUniqueId` (random ids only).
- Members are listed in the group document's `_encryptFor`; change them only with
  `addRecipients` / `removeRecipients` / `setRecipients` on the group document.
- The mock checks that the group document exists and is sealed; it does not model
  membership.

**Joining without the history.** By default `addRecipients` hands new members the
whole history (so a shared document keeps its existing attachments readable). For a
chat, pass `{ history: "none" }`: the key rotates first and the new member gets only
the new generation, so older messages are unreadable for them and do not show up on
their replica. Their entry in `_encryptFor` carries `historyFrom`.
`revealHistory(group.id, [name])` hands them the older generations later (it cannot
be taken back).

Every member can change the member list, also one who joined without the history.
What they hand to others reaches back only as far as they can read themselves:
`history: "all"` and `revealHistory` by such a member start at their own
`historyFrom`. Who is *allowed* to add or remove is up to your app and the tenant's
access rules.

#### Deposit keys

Someone who may only deposit into a database (a gateway with `doc_deposit`, a guest)
cannot read the group document, so it cannot encrypt with the group. A member creates a
deposit key for the group instead and hands its public half to the depositor:

```ts
const key = await db.documents.createDepositKey?.(group.id);
// key.publicKeyPem → the depositor seals with recipients: [{ devicePem: key.publicKeyPem }]
const keys = await db.documents.listDepositKeys?.(group.id); // newest first
```

The group's members open every delivery, members added later included. Both methods are
optional (Haven with SDK 0.4.4 or later) and need the `create` (create) or `read` (list)
capability.

### Directory users

With the `directory` capability, `db.directory.listUsers()` returns the tenant's active usernames, e.g. for a recipient picker. For large directories ask for pages instead, with an optional case-insensitive search:

```ts
let cursor: string | null = null;
do {
  const page = await db.directory.listUsers({ query: "ann", cursor, limit: 50 });
  addOptions(page.users);
  cursor = page.nextCursor;
} while (cursor);
```

Hosts that do not page yet answer with the full list; the SDK then filters and pages it on the client, so the paged form works with every Haven version.

First and last names, for a greeting or a people list, come from `db.directory.lookupUsers(usernames)` — what a tenant admin entered under "Manage user" in Haven. Only the name fields are shared (never address or phone), and fields nobody entered are left out, so keep the common name of the username as the fallback:

```ts
const me = ctx.user.username; // "CN=Karsten Lehmann/O=Mindoo"
const [person] = await db.directory.lookupUsers([me]);
const firstName = person?.firstName ?? abbreviateCanonicalName(me).split("/")[0]!.split(" ")[0];
```

Older Haven versions do not know the call; the SDK then returns the usernames alone, so the fallback covers them too. At most 200 usernames per call.

For a recipient typeahead, `db.directory.searchUsers({ query, limit })` finds people by username **and** by first, last or display name in one call, names included. Every word typed must occur (case-insensitive); word starts rank first, so "kar leh" finds `CN=kl/O=Mindoo` when the admin entered Karsten Lehmann. At most `limit` results (default 20, at most 100), active users only; an empty query finds nobody:

```ts
const people = await db.directory.searchUsers({ query: "kar leh", limit: 8 });
// [{ username: "CN=kl/O=Mindoo", firstName: "Karsten", lastName: "Lehmann" }]
```

Older Haven versions search usernames only: the SDK then combines `listUsers({ query })` and `lookupUsers` and ranks the result the same way.

`db.directory.mailGateways()` lists the tenant's MindooMail gateways, from the configuration documents a tenant admin keeps in the directory (`mmailgw_<gatewayGrantDocId>`, see mindoomail-gateway `docs/config-and-outbox.md`):

```ts
const gateways = await db.directory.mailGateways();
// [{
//   gatewayUsername: "cn=mail-gateway/o=acme",   // seal outgoing internet mail to it
//   domains: ["mail.acme.example"],
//   ownAddresses: ["alice@mail.acme.example"],   // the current user's, first = primary
//   ownListAddresses: ["team@mail.acme.example"], // distribution lists the user may send as
//   isDefault: true,                             // sends the user's internet mail
// }]
```

Addresses and domains come back lower-cased; addresses outside the gateway's domains and addresses listed for two people are left out, as the gateway does. Exactly one gateway is `isDefault`: the first that gives the user an address, else the first. Empty without a gateway and on hosts that do not know the call.

`ownListAddresses` names the distribution lists at that gateway the user is a member of: directory groups with a mail address, which the gateway delivers to every member. The gateway also lets members send with a list address as From ("send as list"), so a compose window can offer them next to `ownAddresses`. Hosts that do not know lists leave the field out.

Other members' addresses are not listed in bulk. Ask for the people the app already knows (picked recipients, typeahead hits), like `lookupUsers`: one entry per username, in that order, at most 200 per call:

```ts
const [entry] = await db.directory.mailAddressesFor(["CN=Karsten Lehmann/O=Mindoo"]);
// { username: "CN=Karsten Lehmann/O=Mindoo", addresses: ["karsten@mail.mindoo.example"] }
```

`addresses` is empty for someone no gateway lists, and for everyone on hosts that do not know the call. All three calls need the `directory` capability. In tests, `createMockMindooDBAppSession({ directoryPeople, mailGateways })` (and `setDirectoryPeople` / `setMailGateways`) play the directory; `mailGateways` takes the configuration documents (`{ gatewayUsername, domains, users, lists? }`).

### Free/busy

For a scheduling assistant, `db.calendar.freeBusy({ usernames, from, to })` tells when members are busy, **times only**: no subject, place, attendees or event ids. Each member's Haven publishes them from their own calendar into a small personal database (`mbusy_<grantDocId>`) that the other members may read; the tenant policy decides who may read it, and every member can switch publishing off.

```ts
const result = await db.calendar.freeBusy({
  usernames: ["CN=Ben/O=Acme", "CN=Carla/O=Acme"],
  from: "2026-11-09T00:00:00Z",
  to: "2026-11-16T00:00:00Z",
});
// [
//   { username: "CN=Ben/O=Acme", state: "ok", computedAt: "2026-11-08T21:14:00Z",
//     busy: [{ start: "2026-11-09T09:00:00Z", end: "2026-11-09T10:00:00Z", status: "busy" },
//            { start: "2026-11-09T13:00:00Z", end: "2026-11-09T14:00:00Z", status: "tentative" }] },
//   { username: "CN=Carla/O=Acme", state: "unpublished", busy: [] },
// ]
```

- One entry per username, in request order; `busy` is sorted, merged and clipped to `[from, to]`. `status` is `"busy"`, `"tentative"` or `"oof"` (out of office).
- `state: "ok"` means free wherever `busy` has nothing. `"unpublished"`: the person switched publishing off. `"unknown"`: never published, not a member, or the policy does not let you read it. Show the last two differently from "free" (e.g. hatched).
- `computedAt` is when the person's device last computed the times. A device that has been off for days leaves old times behind, so show the age when it is more than a day.
- Haven publishes one week back and the tenant's weeks ahead (default 12). When the request reaches past them, the entry carries `publishedUntil` (ISO): from there on the times are not known, so draw them like `"unknown"`, not as free. A request entirely outside the published weeks answers `"unknown"`. Older hosts leave the field out.
- Working hours: an `"ok"` entry may carry `workingHours` (`mode`, `timeZone`, `days.mon…sun` as `HH:MM` windows, optional `holidayRegion` like `DE-NW`). `workingTimeIntervals(workingHours, from, to, { isHoliday? })` turns them into UTC instants in the person's zone (daylight saving included), to shade the rest of the day; it returns `null` for `mode: "none"` (no fixed hours, shade nothing). Holidays only count as outside working hours, never as busy; the app computes them for `holidayRegion`. Older hosts leave the field out.
- At most 50 people and 14 weeks per call; the SDK throws a `RangeError` before asking. Hosts that do not know the call (older Haven) answer `"unknown"` for everyone.
- Needs the `freebusy` permission on the database (`"permissions": ["freebusy"]` in `haven-app.json`). It is separate from `directory`: an app can pick recipients without seeing anyone's calendar.

`mergeFreeBusyIntervals(intervals, from?, to?)` merges and clips busy times the same way, for example to put the user's own events next to the others'. In tests, `createMockMindooDBAppSession({ freeBusy })` (and `setFreeBusy`) play the published times: `[{ username, busy, computedAt?, publishedUntil?, workingHours?, state?: "unpublished" }]`; people not listed answer `"unknown"`.

### Colleagues' calendars

Each member chooses in Haven what colleagues see of their calendar: nothing, free/busy only, business appointments, or all appointments including private ones, as a level for everyone and exceptions per colleague (the tenant policy can cap it). `db.calendar.colleagueEvents({ usernames, from, to })` returns what each person shares with the user:

```ts
const [ben] = await db.calendar.colleagueEvents({
  usernames: ["CN=Ben/O=Acme"],
  from: "2026-11-09T00:00:00Z",
  to: "2026-11-16T00:00:00Z",
});
// { username: "CN=Ben/O=Acme", level: "business", state: "ok",
//   events: [{ key: "3f…", start: "2026-11-09T09:00:00.000Z", end: "2026-11-09T10:00:00.000Z",
//              allDay: false, title: "Sprint review", location: "Room 1", status: "busy" }],
//   busy: [{ start: "2026-11-09T13:00:00.000Z", end: "2026-11-09T14:00:00.000Z", status: "busy" }] }
```

- `level` is what the person shares with the user: `"none"`, `"busy"`, `"business"` (appointments not marked private) or `"all"`. Whatever is not shared in detail is in `busy` (busy times not covered by `events`): draw it as "busy", like free/busy.
- `events` carry title, times, place and status (`"busy"`, `"tentative"`, `"oof"`, or `"free"` for an all-day entry that blocks nothing), never descriptions, attendees or the iCalendar UID; `key` is stable per appointment and occurrence.
- `db.calendar.sharedCalendars()` lists the members who share more than free/busy with the user (`[{ username, level, displayName? }]`), to offer their calendars without a search.
- At most 20 people and 14 weeks per call. Older hosts answer `level: "none"` and `[]`.
- Needs the `calendarshare` permission on the database. Haven keeps each level in a group key of the person's `mbusy_` database: removing a colleague rotates the key and publishes the weeks again, so the app sees what is shared now.
- In tests the `freeBusy` option of `createMockMindooDBAppSession` takes `level` and `events` (with `private: true` for private ones) per person.

### Mailbox delegation

A mail app keeps a person's mailbox, calendar and contacts in three personal databases (`mmail_`, `mcal_`, `mcon_` with the person's grant id, mindoomail-format layout 2). Each account has a group document per database whose key series encrypts that account's documents; Haven manages the groups, the deposit keys the mail gateway delivers to, and the record that tells the server who may sync what (mindoodb docs/accesscontrol.md §6.11, "Delegation").

```ts
const groups = await db.mail.groups(["mindoomail", "gmx:jane@example.com"]);
if (groups.supported) {
  // Encrypt an account's documents with its group: delegates read them, nobody else.
  await calendarDb.documents.create({ id, set: event, groupKeyDocId: groups.accounts!.mindoomail.calendar });
}
await db.mail.setDelegation({ username: "CN=Bob/O=Acme", accountId: "mindoomail", rights: { mail: "edit", calendar: "read" }, send: true });
await db.mail.delegations();   // [{ grant, username, rights: { mmail_: "edit", mcal_: "read", mmailout_: "send" }, accounts }]
await db.mail.sharedWithMe();  // [{ ownerGrant, owner, rights }]: open as family members mmail_${id}, mcal_${id}, mcon_${id}
await db.mail.teams();         // [{ mailboxId, groupName, address, groups: { mail, calendar } }]: open as tmail_${id}, tcal_${id}
```

- Rights per kind: `"read"` (sync and read) or `"edit"` (also write); `null` takes a kind away. `send` lets the delegate send on the user's behalf through their outbox (`From:` the user, `Sender:` the delegate).
- `history: "none"` gives newly added kinds without what is already there; the default is the whole history.
- Taking a kind away rotates the group key; the delegate keeps what they already synced, as with every key rotation.
- Needs the `maildelegation` permission on the database. Older hosts answer `groups()` with `supported: false` (keep sealing per document) and `[]` for the lists.
- **Team mailboxes** belong to a directory group: one mailbox and calendar for all its members, who all read and write them. Haven keeps the team's key documents in step with the group when `teams()` is called; encrypt the team's documents with `groupKeyDocId: team.groups.mail` (or `.calendar`). Members may send with the team address as `From` through their own outbox. Older hosts answer `[]`.
- The mock session answers `groups()` with `supported: false`, `teams()` with `[]`, and keeps delegations in memory.

### Secured links (guests outside the tenant)

Send a message to someone who has no account behind a link and a secret, or ask them for files. Haven issues the guest tickets on the tenant's sync server, keeps their keys and builds the link (the haven-ext pages); the app only gets the link and the secret to pass on.

```ts
const policy = await db.mail.secureLinkPolicy(); // { enabled, reason?, maxLifetimeDays, maxBytes }
const { url, secret, link } = await db.mail.createSecureMessage({
  accountId,                      // answers arrive in this account's inbox
  inboxMailboxId,                 // its inbox folder id
  draft: { subject, textBody, htmlBody, to },
  attachments: [{ name: "befund.pdf", type: "application/pdf", data }],
  expiresAt: new Date(Date.now() + 14 * 86400000).toISOString(),
  uses: "once",                   // or "multi"
  secret: { kind: "generated" },  // or { kind: "shared", value: "1980-02-01", hint: "Your date of birth" }, { kind: "password", value }
});
// Send `url` in a normal mail; pass `secret` on by phone or SMS (shown once).
const request = await db.mail.requestFiles({ accountId, inboxMailboxId, subject: "Documents 2026", expiresAt, uses: "multi", secret: { kind: "generated" } });
await db.mail.secureLinks();                 // the user's links with sign-ins, deliveries, lock
await db.mail.setSecureLinkSecret(id, { kind: "generated" }); // after a lock
await db.mail.revokeSecureLink(id);
```

- Needs the `securelinks` permission on the database. The tenant must allow guest links (`guestTickets`, mindoodb docs/accesscontrol.md §6.14); otherwise `secureLinkPolicy()` says why not.
- What guests send arrives as a delivery in the account's inbox: `delivery: { by: "guest-ticket", ticketId }`, `localOnly: true`, signed by the ticket key. Treat it as a message only, never as an event or a setting.

### Guest folders (a team's folder for one outside person, with hand-ins)

For a database whose id starts with a shared ticket prefix (`gfolders_<name>`, mindoodb docs/accesscontrol.md §6.14), a team keeps a folder for someone outside the tenant (a speaker: dates, contract, feedback reports) and lets them hand in files. One link (`/folder#…` on haven-ext) opens both after the secret.

```ts
await db.guestFolders.setTeam(["CN=Anna Berger/O=acme", "CN=Ben Okafor/O=acme"]); // who opens hand-ins
const { url, secret, folder } = await db.guestFolders.create({
  folderId: speakerId,                              // lower-case letters and digits
  displayName: "Mindoo Events: Dr. Lena Hoffmann",  // shown before the secret
  fields: { kind: "mindoo-events/speaker", sessions, deadlines, reports },
  attachments: [{ name: "contract.pdf", type: "application/pdf", data }],
  upload: { maxDocs: 30 },                          // or false: only to read
  expiresAt, secret: { kind: "generated" },
});
await db.guestFolders.update(speakerId, { fields, attachments }); // what the folder shows now
await db.guestFolders.list();       // every folder of the database, with sign-ins, deliveries, lock
await db.documents.query({ idPrefix: folder.uploadPrefix });     // the hand-ins (subject, textBody, attachments)
await db.guestFolders.setSecret(speakerId, { kind: "generated" });
await db.guestFolders.revoke(speakerId);
```

- Needs the `guestfolders` permission on a shared ticket database; the tenant must allow guest links (`guestTickets`).
- Every member of the team sees and manages every folder; the folder's key travels in the link and in a record only the team reads.
- Hand-ins are sealed to the team's deposit key: the guest cannot read them back, the gateway or server never sees them in clear.
- The mock session keeps folders in memory.

### Guest pages (your own page for outside people)

A guest folder link opens a generic folder page by default. An app can show its own page instead (a speaker's sessions with slide slots, a client's list of receipts): declare it in haven-app.json and name it when issuing the link.

```json
"guest": {
  "entries": [{
    "id": "speaker",
    "path": "guest/speaker.html",
    "title": { "en": "Speaker folder", "de": "Dozentenmappe" },
    "uses": ["read", "deposit"],
    "databases": ["speakers"]
  }]
}
```

```ts
await db.guestFolders.create({ ...folder, guestEntry: "speaker", rememberDays: 30 }); // rememberDays: the guest may tick "remember this device"
```

The guest host (haven-ext) asks for the secret, signs in with the link's tickets and shows `path` from the app's public origin in a frame under its own header (who invites, which server). The page talks to the host through `mindoodb-app-sdk/guest`:

```ts
import { connectGuest } from "mindoodb-app-sdk/guest";

const guest = await connectGuest();          // rejects with code "no-host" outside a guest host
guest.initialContext;                          // { appId, entry, displayName, server, uses, locale, theme, expiresAt }
const folder = await guest.read.document();    // { data, attachments: [{ name, type, size }] }
const pdf = await guest.read.attachment("contract.pdf");
await guest.deposit.send({ type: "speaker.slides", fields: { session: "s1" }, attachments: [file] });
await guest.deposit.quota();                   // { docs, bytes } handed in from this browser (+ limits when known)
guest.onThemeChange(applyTheme); guest.onLocaleChange(setLocale); guest.onEnded(showEnded);

// Call and chat links (guest entry with `uses: ["live"]`, Mindoo Chat):
const admission = await guest.live.knock({ name: "Lena Hoffmann" }); // waits for a member
if (admission.chat) await guest.live.chat.open();                   // then guest.live.chat.onMessages(…)
if (admission.call) {
  const media = await guest.live.call.join();                        // url, token, mediaKey: join the media yourself
  await guest.live.call.here(myMediaIdentity);                       // the host says on the call channel who you are
  guest.live.call.onRekey((key) => room.setMediaKey(key));
}
```

- The page never sees keys, the secret or tokens; it reads the one document the link opens and hands in new documents (sealed for the team, `type` and fields of your choice). Members read hand-ins with the normal document API under `folder.uploadPrefix`; `delivery.by` is `"guest-ticket"`.
- `uses` caps what the page gets, whatever the link carries. `databases` lists the logical databases whose links may open the page.
- The page trusts haven-ext.mindoodb.com (and loopback hosts while it runs on loopback). Pass `connectGuest({ hostOrigins })` for a self-hosted guest host.
- The frame grows with the page: `connectGuest` reports the document height to the host (`autoResize: false` for a page that fills the frame with its own scrolling panes).
- Treat hand-ins as input from outside: check fields before showing or using them.

### Sealed channels

Some services join the user's tenant as a member of their own and then talk to your app over HTTP — the MindooMail bridge is the first. A sealed channel is how you reach one without your app ever touching key material.

Haven does the key exchange with the user's identity key, keeps the resulting AES key host-side, and seals and opens every payload. Your app holds an opaque `channelId` and exchanges plain JSON.

```ts
const opened = await session.openSealedChannel({
  databaseId: db.id,
  baseUrl: "https://bridge.example.com",
});
if (!opened.ok) {
  // The user declined. Not an error — leave your UI intact.
  return;
}

const reply = await session.sealedChannelRequest<JmapResponse>({
  channelId: opened.channelId,
  path: "/jmap/api",
  payload: { using: [], methodCalls: [] },
});

await session.closeSealedChannel(opened.channelId);
```

Requirements and limits worth knowing before you design around this:

- The binding named by `databaseId` needs the `sealedchannel` capability.
- The user is asked to approve the origin the first time this app connects there. Haven stores that grant per identity, app, and origin, and does not ask again on later launches.
- `baseUrl` must be a bare `https:` origin (or `http:` on loopback for local development) with no path, query, or credentials, and `path` may not leave that origin.
- The service must allow Haven's origin in its CORS configuration — the request comes from the host, not from your app's iframe.

There is deliberately no API for decrypting arbitrary data with the user's key. That would be a decryption oracle: doc keys wrapped to the same key are publicly readable in the tenant directory, so an app able to unwrap chosen ciphertext could obtain keys for databases it was never granted.

### Media gateway for calls

A tenant's admin can name a media gateway for calls in the tenant directory: a service that has joined the tenant and hands out access tokens for a media server (LiveKit) to members who may read the chat a call belongs to. An app asks the host for it instead of asking the user for an address:

```ts
const gateway = await session.getMediaGateway();
if (gateway) {
  const channel = await session.openSealedChannel({ databaseId: "index", baseUrl: gateway.gatewayUrl });
  // then: sealedChannelRequest({ channelId, path: "/call/token", payload }) and connect to the media server
}
```

- `null` means the tenant has no gateway, or the host predates the method. Offer no calls then.
- `source` is `"tenant"` when the admin named it and `"host"` when the host fell back to a gateway of its own.
- The host lets the app reach the origins in `mediaUrls`, so they do not belong in the app's `networkAllowlist`. The app still needs `allowWebRtc`, and `allowMicrophone` / `allowCamera` for what it captures.
- The sealed channel needs the `sealedchannel` capability as usual.

### Event and booking gateway

A tenant's admin can name an event and booking gateway in Haven (Settings → Event and booking gateway): the service that serves the tenant's Mindoo Events and Mindoo Booking websites, takes registrations and bookings, and sends their mail. Apps ask the host for the addresses to show instead of keeping their own "website address" setting:

```ts
const gateway = await session.getEventGateway();
if (gateway?.eventsUrl) {
  // "Open", "Copy link", QR code; per event: new URL(`/events/${slug}`, gateway.eventsUrl)
}
```

- `null` means the tenant names no gateway, or the host predates the method.
- `eventsUrl` / `bookingUrl` are what the admin set in the tenant policy (an own domain behind a reverse proxy, or the fixed name), else the fixed name the host computed. A shared gateway gives every tenant `e-<tenantId>.<siteBaseHost>` (Events) and `b-<tenantId>.<siteBaseHost>` (Booking). Either is `null` when no address is known.
- The fixed names are computed with pure helpers, shared with the gateway: `eventSiteHostLabel(app, tenantId)` gives the DNS label (`e-acme`; a tenant id with `_`, more than 61 characters or a trailing `-` becomes `e-t<12 hex digits of sha256(tenantId)>`), `eventSiteOrigin(app, tenantId, siteBaseHost)` the origin (`https`, `http` on loopback names such as `localhost:4780`), and `parseEventSiteUrl(value)` checks an own address (an `https` origin without path).
- `gatewayUsername` (optional) is the gateway's user in the tenant directory as a canonical name, e.g. `CN=events-gateway/O=acme`: the member Haven approved when the gateway joined. Pass it to `documents.addRecipients` to let the gateway read a sealed group, such as the website's key group it needs to publish the site. It is absent when the host does not know it (the gateway has not joined yet, or an older host).
- In tests, `createFakeBridgeHost({ eventGateway })` and the mock session answer with the configured value.

### Mail accounts

Users connect their mail, calendar and contacts accounts once, in Haven's settings: Microsoft 365 / Outlook.com, any JMAP server (Fastmail, Stalwart, a MindooMail bridge), a CalDAV/CardDAV server (Nextcloud, GMX, iCloud), or HCL Domino through the Domino REST API. Haven keeps the credentials and signs in itself. Your app never sees a password or token; it asks for access, gets account ids, and speaks [JMAP](https://jmap.io) to Haven. Haven translates to Microsoft Graph or the Domino REST API where needed.

```ts
const result = await session.accounts.request({
  scopes: ["mail.read", "mail.send", "calendar.read"],
  reason: "To show your inbox and send replies",
});
if (!result.ok) {
  return; // declined, or a Haven without accounts ("unsupported")
}
const [account] = result.accounts;

const jmapSession = await session.accounts.jmapSession(account.id);
const mailAccountId = jmapSession.primaryAccounts["urn:ietf:params:jmap:mail"];
const reply = await session.accounts.jmap(account.id, {
  using: ["urn:ietf:params:jmap:core", "urn:ietf:params:jmap:mail"],
  methodCalls: [["Mailbox/get", { accountId: mailAccountId, ids: null }, "m"]],
});
```

- The user grants scopes per app and account: `mail.read`, `mail.write` (move, flag, delete), `mail.send` (create the message to send and submit it), `calendar.read`, `calendar.write`, `contacts.read`, `contacts.write`. An app that may read but not send gets `["error", { type: "forbidden" }, id]` for `EmailSubmission/set`, like any other JMAP method error.
- `accounts.request()` always shows the dialog, so a user can add a second account. `accounts.list()` returns the accounts this app already holds, so a later launch needs no dialog. `accounts.release(id)` gives one up.
- Lost access to an account you still know (its id from an earlier grant)? Ask for that one again with `accounts.request({ scopes, accountId })`: the dialog then offers only this account instead of the whole list. Older Haven versions ignore the hint and show the list.
- Attachments: `accounts.uploadBlob(id, { name, type, data })` returns a `blobId` to reference in `Email/set`; `accounts.downloadBlob(id, { blobId })` returns the bytes. 25 MB per file.
- Outside Haven, or in a Haven without accounts, `request` resolves to `{ ok: false, reason: "unsupported" }`. In tests, pass `accounts` (and optionally `accountRequest`) to `createMockMindooDBAppSession`.

### Signing PDFs with a certificate

`session.pdf.sign` signs finished PDF bytes with an X.509 certificate the user picks in Haven, as a PAdES signature that Adobe Acrobat and other readers list as a digital signature. Haven asks for a PKCS#12 file (`.p12`/`.pfx`) and its password, shows holder, issuer and validity, signs, and hands back the signed bytes. The certificate file, the password and the private key never reach your app, and Haven keeps none of them after the dialog: the user chooses the certificate again for every signature.

```ts
const bytes = await pdfDocument.save();
const result = await session.pdf.sign({
  pdf: bytes,
  fileName: "Site survey.pdf",
  reason: "Approved",
  visibleSignature: { pageIndex: 0, position: "bottom-right" }, // a proposal; the user can turn it off
  timestamp: true, // RFC 3161 timestamp (PAdES-B-T), also a proposal
});
if (!result.ok) {
  // "declined": the user cancelled. "unsupported": older Haven. Not errors.
  return;
}
download(result.pdf, "Site survey (signed).pdf");
```

- Signing is an incremental update: the original bytes stay unchanged and earlier signatures stay valid. Edit the PDF before signing, never after, or the signature breaks.
- Acrobat shows a green check only for certificates that chain to the Adobe Approved Trust List or that the reader trusts; a self-signed or company certificate shows "validity unknown", which is expected.
- No capability is needed: nothing is signed without the user choosing a certificate and entering its password in Haven's own dialog.

### Sharing files

`session.files.share` hands one or more files to the system share sheet together, so the user can mail them, send them in a chat, AirDrop them or save them to Files. Browsers and iOS only open a share sheet on a tap, so Haven first shows its own small sheet ("3 files ready · Share") and the user's tap there opens the system one. Where there is no share sheet (most desktop browsers), Haven downloads the files instead.

```ts
const pdfs = await Promise.all(selected.map((doc) => embedOf(doc).export({ format: "pdf" })));
const result = await session.files.share(pdfs, { title: "3 offers" });
if (!result.ok) {
  // "cancelled": the user closed a sheet. "unsupported": older Haven. Not errors.
  return;
}
// result.method: "share" (system share sheet) or "download"
```

- Each file is a `File`, or `{ name, type?, data }` with `Uint8Array` or `Blob` data. At most 50 files and 200 MB together, else `{ ok: false, reason: "invalid", message }`.
- No capability is needed: nothing leaves the device unless the user picks a target in the system sheet.
- In tests, `getShareRequests()` lists what the app shared and `setShareOutcome("cancelled")` changes the answer.

**Downloads in Haven's apps.** A plain download link (`<a download href="blob:…">` or a `data:` URL, clicked by the user or with `a.click()`) works in a browser, but not in Haven's iOS, Android and desktop apps: the app runs in a frame there, which cannot download a blob, and Haven blocks the navigation it turns into. So the SDK takes such clicks over when `session.getDevice().platform` is not `"browser"` and hands the file to `session.files.share` instead (Haven's sheet, then the system share sheet). In a browser nothing changes, and an existing download button needs no change of its own. Turn it off with `bridge.connect({ downloadsToShare: false })`.

### Printing PDFs

`session.files.print` prints a PDF with the device's own print dialog: macOS in Haven Desktop, AirPrint on iOS, the Android print service. The web views of Haven's native apps cannot run `window.print()`, so this is how an app prints there — and the vector PDF reaches the printer. In a browser Haven answers `unsupported`; print the page yourself then.

```ts
const result = await session.files.print({ name: "Offer.pdf", data: pdfBytes });
if (!result.ok && result.reason === "unsupported") {
  window.print(); // the browser's dialog, with the page prepared for printing
}
```

- Only PDFs (checked by their header), at most 200 MB, else `{ ok: false, reason: "invalid", message }`. `cancelled` where the platform reports a closed dialog.
- No capability is needed: the system dialog asks the user before anything is printed.
- In tests, the mock answers `unsupported` like a browser; `setPrintOutcome("printed")` changes that and `getPrintRequests()` lists the PDFs.

### Large files on the device

`session.localFiles` asks Haven to keep large local files for the app: offline map areas, media caches, models — data that does not belong in documents and would not fit in the app frame's own storage (on iOS a frame gets about 1 GB, Haven's own storage about 10 GB; Haven Desktop stores real files in its app data folder).

- **Encrypted.** Haven seals the files block by block with a key derived from the user's identity, so they are readable only while Haven is unlocked (state `locked` otherwise). File names are encrypted too.
- **Separate** per user, tenant and app. Another app never sees them.
- **No quota per app.** The limit is the device's free space; `create` checks the size you pass against it.
- **Kept on uninstall.** Removing the app leaves its files, so a reinstall finds them. The user sees and deletes them under Preferences → Stats → App files.

Request it in `haven-app.json`; the user can switch it off per app in "Configure application":

```json
"allowFiles": {
  "purpose": { "en": "Offline map areas" },
  "backup": false
}
```

`purpose` is shown when the user allows files; add further locales next to `en` as needed. `allowFiles: true` also works. `backup` decides what goes into Haven's backup: `false` (default — data the app can download again), `true` (every file) or `"perFile"` (the app passes `{ backup: true }` to `create`; without `"perFile"` that option is ignored).

```ts
const files = session.localFiles;
if ((await files.state()) === "available") {
  const { used, available } = await files.estimate();          // bytes; available may be null
  const writer = await files.create("areas/karlsruhe.pmtiles", { size: totalBytes });
  try {
    for (const { bytes, offset } of pieces) {
      await writer.write(bytes, offset);   // any order, any offset inside size; await = back pressure
    }
    await writer.close();                  // only now the file appears under its name
  } catch (error) {
    await writer.abort();                  // drops the unfinished file; an older one of that name stays
    throw error;
  }

  const reader = await files.open("areas/karlsruhe.pmtiles");
  const header = await reader.read(0, 16384);                       // fewer bytes at the end of the file
  const [tileA, tileB] = await reader.readMany([[12_000, 48_000], [990_000, 51_000]]);   // one round trip
  await reader.close();

  await files.list("areas/");    // [{ name, size, modifiedAt, backup }], sorted by name
  await files.stat("areas/karlsruhe.pmtiles");   // or null
  await files.remove("areas/old.pmtiles");       // unknown names are ignored
} else {
  // "not-allowed", "locked", "unsupported" (older Haven, private browsing): use the frame's own storage
}
```

- **States**: `available`, `not-allowed` (no `allowFiles`, or the user switched it off), `locked`, `unsupported`.
- **Errors** carry a `code`: the three states above, `not-found`, `no-space` (the size given to `create` does not fit), `invalid` (bad name, size or range), `closed` (writer or reader already closed).
- **Names** are paths of `[A-Za-z0-9._-]` segments separated by `/`, at most 200 characters (`localFileNameProblem(name)` tells why one is not valid).
- **Cost**: Haven seals 64 KiB blocks with AES-GCM and opens only the blocks a read touches. A tile-sized read takes about 0.5–2 ms including the bridge round trip; writes run at hundreds of MB/s, far above download speed. Keep a reader open for repeated reads and use `readMany` for several ranges.
- **Tests**: the mock session keeps files in memory; `setLocalFilesState("not-allowed")`, `setLocalFilesAvailable(bytes)` and `listLocalFiles()` on the controller, `?files=not-allowed|locked|unsupported` and `?filesFree=50MB` in the browser test host.

### Handwriting (ink)

Apps that let people write with a pen (Apple Pencil, S Pen) draw the strokes themselves, on their own canvas, and ask Haven to turn them into text. In Haven's native app for iOS and Android the recognition runs on the device with Google ML Kit Digital Ink; nothing leaves the device except a one-time model download per language (about 20 MB). In the browser and on Haven Desktop there is no recognition: keep the ink, the text can be recognized later on a tablet.

**The text is what the system works with, the ink is the original.** Put the recognized text in the normal field (`title`) and the ink in a companion field (`titleInk`), written with `MindooDBAppValue.atomic()` so it is replaced as a whole. Apps that know nothing about ink see an ordinary document.

```ts
import { createMindooInk, computeInkHash, inkStrokePoints, inkToSvg, MindooDBAppValue } from "mindoodb-app-sdk";

const caps = await session.ink.capabilities({ languages: ["de-DE"] });
// { recognize: "native" | "none", engines: ["mlkit-digitalink"], languages: { "de-DE": "installed" | "downloadable" | … } }

if (caps.recognize === "native" && caps.languages["de-DE"] !== "installed") {
  await session.ink.prepare({
    languages: ["de-DE"],
    onProgress: ({ phase, fraction }) => showProgress(phase, fraction), // fraction is absent when the engine reports none
  });
}

// strokes from pointer events: one {x, y, t, pressure} list per stroke, in CSS pixels of the writing area
const ink = createMindooInk({ area: { w: 180, h: 64 }, strokes: penStrokes });
const result = await session.ink.recognize({
  strokes: inkStrokePoints(ink),
  area: ink.area,          // helps to tell upper from lower case and punctuation
  language: "de-DE",       // default: Haven's language
  preContext: "",          // text right before the ink, if any
  maxCandidates: 5,
});
if (result.status === "ok" && result.candidates[0]) {
  ink.recognition = {
    status: "recognized",
    text: result.candidates[0].text,
    alternatives: result.candidates.slice(1).map((candidate) => candidate.text),
    lang: result.language,
    engine: result.engine,
    at: new Date().toISOString(),
    inkHash: await computeInkHash(ink),
  };
}
// result.status: "unsupported" (browser, desktop, older Haven), "model-downloading" (try again after prepare),
// "denied", "failed"
await db.documents.update(docId, {
  title: result.status === "ok" ? result.candidates[0]?.text ?? "" : "Handwritten entry",
  titleInk: MindooDBAppValue.atomic(JSON.stringify(ink)),
});

element.innerHTML = inkToSvg(ink, { width: "100%", height: 32, title: ink.recognition?.text }); // fitted, never cut off
```

- **Format** (`MindooInk`, version 1): `area` (writing area in CSS pixels), `strokes` (`id`, `color`, `width`, `tool`, `pts`), optional `recognition` (`text`, `alternatives`, `lang`, `engine`, `at`, `inkHash`) and `textConfirmed`. `pts` is `encodeInkPoints(points)`: 0.1 px, whole ms and 1/255 pressure as varint deltas in base64url, roughly 4–6 KB for three words; `decodeInkPoints` reverses it.
- **Rules**: a later recognition replaces the field text only while `textConfirmed` is not set (the person corrected or confirmed it). `computeInkHash` covers the stroke geometry only; when the strokes change, the old recognition is stale (`isInkRecognitionCurrent`). Ink above `MINDOO_INK_INLINE_MAX_BYTES` (32 KB) belongs in an attachment `ink-<field>.json`.
- **Scores**: candidates come best first. `score` is the engine's raw value when it reports one (ML Kit: lower is more likely); most apps ignore it.
- **Progress**: ML Kit on Android reports only start and end of a download (no `fraction`), on iOS it reports a fraction. Haven shows its own progress note as well; `session.ink.onProgress` sees every report for the app.
- **iPad Scribble**: near text fields, iPadOS turns Pencil strokes into typed text before the page sees them. Give the writing surface `touch-action: none` and call `preventDefault()` in its `pointerdown` handler, otherwise strokes end up in the wrong field. Let `pointerType === "touch"` scroll if only the pen should write.
- **Tests**: the mock session recognizes with `mock.ink.answer("Elternabend 7b")` (text, candidates, a result or a function), `mock.ink.setRecognize("none")`, `mock.ink.setLanguageState("fr-FR", "downloadable")` and `mock.ink.requests()`; in the browser test host `?ink=none` or `?ink=download` (every language downloads first, with progress).

### Theme and viewport events

Haven pushes two types of live events to your app:

**Theme changes** occur when the user switches between light/dark mode or changes the UI theme preset:

```ts
// Initial snapshot from launch context
const { mode, preset } = ctx.theme; // e.g. { mode: "dark", preset: "aura" }

// Live updates
const stopTheme = session.onThemeChange((theme) => {
  document.documentElement.dataset.theme = theme.mode;
  document.documentElement.dataset.themePreset = theme.preset;
});
```

**Viewport changes** fire when the iframe is resized inside Haven (e.g. the user resizes a chicklet on the workspace grid):

```ts
// Initial snapshot (null in window mode)
const viewport = ctx.viewport; // { width: 800, height: 600 }

// Live updates
const stopViewport = session.onViewportChange((viewport) => {
  console.log(viewport.width, viewport.height);
});
```

Both subscription functions return an unsubscribe callback. Call it during teardown.

### Customer builds of Haven (host profile)

Haven can be built per customer ("build profile"): its own name, colours, fixed apps, sometimes one app as the whole UI. `ctx.hostProfile` tells the app which build it runs in, so one app deployment can adapt its logic or styling instead of being deployed once per customer:

```ts
import { applyHostProfileColors, hostProfileId } from "mindoodb-app-sdk";

if (hostProfileId(ctx) === "acme") {
  // customer-specific logic, e.g. Acme's quote templates
}
// --haven-profile-primary / --haven-profile-primary-contrast on <html>, if the build has brand colours
applyHostProfileColors(ctx.hostProfile);
```

| Field | Meaning |
| --- | --- |
| `id` | `""` for the standard Haven, else the profile id (e.g. `"acme"`). Stable, safe to compare. |
| `name` | Product name the user sees (e.g. `"Acme Haven"`); absent for the standard Haven. |
| `colors` | `{ primary, primaryContrast }` CSS colours of the customer build; absent when it keeps Haven's look. |
| `logo` | The customer's logo as a `data:` URL (e.g. for a desktop background); absent when the build has none. |

An app that is the whole UI of a customer build (Haven's "kiosk" start app) can open Haven's own screens over itself, e.g. from its own menu:

```ts
try {
  await session.openHavenView("sync"); // or "preferences"
} catch {
  // older host, or the build hides that screen: leave the menu entry out
}
```

The profile is fixed for a Haven build and never changes while the app runs. `theme.preset` keeps naming a built-in preset (`"aura"` for a customer theme based on Aura), so apps that only know the built-in presets keep working. Hosts that predate the field send no `hostProfile`; `hostProfileId()` then returns `""`. The mock session reports the standard Haven (`hostProfile: { id: "" }`); pass your own `launchContext.hostProfile` to test a customer build.

### Full screen on phones (safe areas)

Haven keeps an app's frame clear of the iPhone's Dynamic Island and home indicator. An app with its own top and bottom bars can use the whole screen instead:

```ts
await session.setEdgeToEdge(true); // false on hosts that predate it
```

Haven then lets the frame run under those areas where it shows the app full screen, and reports how far it reaches there in `viewport.safeAreaInsets` (`{ top, right, bottom, left }` in CSS pixels). The SDK keeps the same values as CSS variables on `<html>`, so most apps only need CSS:

```css
.app-header { padding-top: var(--mindoodb-safe-area-top, env(safe-area-inset-top)); }
.tab-bar { padding-bottom: var(--mindoodb-safe-area-bottom, env(safe-area-inset-bottom)); }
```

Inside Haven the variables are `0px` until the frame really reaches under an unsafe area. Prefer them to a bare `env(safe-area-inset-*)`: in an iframe that reports the whole device's insets even where Haven already keeps clear, which pads the app twice. The `env()` fallback covers the app running on its own.

### Language

`ctx.locale` is Haven's UI language as a BCP-47 tag; `session.onLocaleChange` reports when the user switches it. Map the tag to the app's languages (`de-AT` → `de`, `nb-NO` and the legacy `no` → `nb`, anything unknown → `en`), set `document.documentElement.lang`, and format dates and numbers with `Intl` in that locale:

```ts
applyLocale(ctx.locale);
const stopLocale = session.onLocaleChange(applyLocale);
```

Haven's UI comes in en, de, es, fr, it, nb, nl and pl. **Ship every user-facing string in all of them** — labels, buttons, placeholders, empty states, errors, `aria-label`s, `notify` and `menus` texts, and the `listing` texts in `haven-app.json` — never only English, or English and German. An app built on a library with more languages ships all of those. Make a gap impossible to merge: type the string tables (`satisfies Record<Locale, Messages>` with `Messages` derived from the English table) or test that every locale file has the English keys and placeholders. An English fallback is for locales Haven does not offer, not for strings nobody translated. Use the terms Haven's own UI uses in each language and its form of address: German *du*, Spanish *tú*, French *vous*, Italian *tu*, Norwegian *du*, Dutch *je*, Polish informal.

### Documents

Open a database, then use the `documents` API for CRUD, history, and changefeed-backed document listing:

```ts
const db = await session.openDatabase(databaseId);

// List the first page of existing documents
const result = await db.documents.list({ limit: 50, fields: ["title"] });
console.log(result.items);
console.log(result.nextCursor); // opaque changefeed checkpoint or null

// Continue from the last checkpoint
const nextPage = result.nextCursor
  ? await db.documents.list({
      cursor: result.nextCursor,
      limit: 50,
      fields: ["title"],
    })
  : null;

// Fast metadata-only listing (IDs + deletion state only)
const ids = await db.documents.list({
  limit: 200,
  status: "all",
  metadataOnly: true,
});

// Skip N matching entries before returning results
const window = await db.documents.list({
  cursor: result.nextCursor,
  skip: 100,
  limit: 25,
  status: "existing",
});

// Page through a summary query: pass nextCursor back as `after` (keyset
// paging, same cost for every page; `offset` re-selects all skipped rows).
let page = await db.documents.query({ sortBy: [{ field: "title" }], limit: 500 });
while (page.nextCursor) {
  page = await db.documents.query({ sortBy: [{ field: "title" }], limit: 500, after: page.nextCursor });
}

// Read
const doc = await db.documents.get(docId);

// Create (MindooDB generates an ObjectId; optionally use a named document key)
const created = await db.documents.create({
  set: { title: "Meeting notes", content: "..." },
  decryptionKeyId: "team-key", // omit to use "default"
});

// Create with a caller-provided id (e.g. a known well-known document the app
// always loads on launch, or migrating an id from another system).
const settings = await db.documents.create({
  id: "appsettings",
  set: { theme: "dark" },
});
// Subsequent calls with the same id return the existing document and DO NOT
// overwrite `set`, so `documents.create({ id })` is safe to call on every app
// launch as a "create-if-missing" primitive. Custom ids must match
// /^[a-z][a-z0-9_]*$/ (lowercase only — ids become on-disk filenames, which are
// case-insensitive: first char must be a lowercase letter, subsequent chars may
// be lowercase letters, digits, or `_`). Documents created with the same custom
// id on different replicas merge correctly when synced.

// Update top-level fields
const updated = await db.documents.update(docId, {
  set: { title: "Updated title" },
  unset: ["legacyField"],
});

// Update with a granular text patch (see "Collaborative text editing" below).
// `baseHeads` is the document version this edit was authored against; Haven
// merges these splices with any concurrent changes since `baseHeads`.
const merged = await db.documents.update(docId, {
  text: [
    {
      path: ["body"],
      baseHeads: doc!.heads,
      edits: [
        { index: 0, deleteCount: 0, insert: "Hello, " },
        { index: 12, deleteCount: 5, insert: "team" },
      ],
    },
  ],
});

// Delete
await db.documents.delete(docId);

// Undelete (resurrect a deleted document)
await db.documents.undelete(docId);
await db.documents.undeleteMany([docId, otherId]); // many at once, e.g. to undo a deleteMany

// Purge (erase deleted documents for good; personal databases only)
await db.documents.requestPurge([docId]);
```

`requestPurge(docIds)` erases documents for good, with their whole history and attachments, on every device and on the server. It needs no admin rights, but works only for documents that are already deleted and only in a personal database of the user: an id with a prefix the tenant treats as personal (the built-in `mmail_`, `mmailout_`, `mcal_`, `mcon_`, `mbusy_`, `mshare_`, `mshelf_`, or one the tenant's MindooDB policy adds with `personalDatabasePrefixes`), typically mapped in `haven-app.json` as `"<prefix>${user.persondocid}"`. Anywhere else it fails with error `not-personal-database`; a document that is not deleted fails with `not-deleted`. It needs the `delete` capability. Haven writes a purge request that the server checks; replicas drop the documents once the server has accepted it, so they stay deleted (not erased) while offline. Use it for data that is rewritten often and has no value in its history, such as busy times published every week. Hosts before SDK 0.4.8 answer `method-not-found`. In the test host, mark a database `personal: true` to allow it.

Every `MindooDBAppDocument` snapshot also exposes a `heads?: string[]` field. Those heads identify the document's current Automerge version and are the value you pass to `baseHeads` when issuing the next text patch. After Haven applies and merges your patch, the returned document carries the new `heads` you should use for the following edit cycle.

A snapshot also carries `decryptionKeyId?: string` — the named shared key its payload is encrypted with (`"default"` unless the document was created with another key). That is the key someone else needs access to before they can open the document, so show it wherever an app offers sharing. It is absent for person-encrypted documents (created with `recipients`), which have no shareable named key: those are shared by editing the recipient list. It is also absent on Haven versions older than this field.

`documents.list()` is backed by Haven's internal changefeed, not by a positional offset. The query object supports:

| Field                                       | Meaning                                                                        |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| `cursor?: string \| null`                   | Opaque changefeed checkpoint previously returned by `nextCursor`               |
| `limit?: number`                            | Maximum number of matching entries to return (default `50`)                    |
| `skip?: number`                             | Skip matching entries after the cursor without loading full document bodies    |
| `status?: "all" \| "existing" \| "deleted"` | Filter by deletion state (default `"existing"`)                                |
| `metadataOnly?: boolean`                    | Return only `{ id, isDeleted }` for speed                                      |
| `fields?: string[]`                         | Project specific JSON fields when `metadataOnly` is `false`                    |
| `filter?: Record<string, unknown>`          | Simple equality filter applied to document data when `metadataOnly` is `false` |

`nextCursor` is the latest checkpoint reached by the page. Persist it after each successful call when you are building your own index or sync loop. If there were no changes after the supplied cursor, `nextCursor` is `null`.

`documents.update()` accepts five independent kinds of operations on the same call, applied atomically to one new document revision:

- `set` -- assign top-level fields (shallow JSON merge).
- `unset` -- remove top-level fields entirely.
- `json` -- a **granular JSON patch** of `set` / `unset` / `listInsert` / `listDelete` operations (plus text splices/marks and `counterIncrement`) applied at specific paths inside `document.data`, against a `baseHeads` version. See [Granular JSON edits](#granular-json-edits) and [Typed values](#typed-values-atomic-strings-counters-timestamps) below.
- `text` -- one or more **granular text patches** applied to specific string paths. Each patch carries the `baseHeads` version it was authored against and is merged on the Haven side with any concurrent changes that arrived since. This is the recommended way to edit collaborative text fields like a markdown body. See [Collaborative text editing](#collaborative-text-editing) below.
- `richText` -- one or more **rich-text span snapshots** for formatted-document fields (Word/.docx style). See [Collaborative rich-text editing](#collaborative-rich-text-editing) below.

Prefer sending small, intentional field-level changes instead of rewriting whole documents when only a few fields changed. This keeps MindooDB change tracking more meaningful and helps Automerge produce cleaner merge results.

When Haven can resolve the signing identity from the tenant directory, list items may also include `identityLabel` and `publicKeyFingerprint` for the latest visible change. Apps can use this to show who last touched a document without loading the full revision history first.

### Document history

When the `history` capability is granted, you can walk the document revision list and load historical snapshots. Prefer `revisionId` for follow-up reads: it is a stable, DAG-backed identifier for the exact document revision, while timestamps are mainly useful for display and backwards-compatible point-in-time lookups.

```ts
// List all revisions
const history = await db.documents.listHistory(docId);
// Each entry:
// {
//   revisionId,
//   timestamp,
//   heads?,
//   publicKey,
//   identityLabel?,
//   isDeleted,
//   isCurrent,
//   summary?,
//   dependencyIds?,
//   decryptionKeyId?
// }

// Load the document state at an exact DAG revision
const snapshot = await db.documents.getAtRevision(
  docId,
  history[0]!.revisionId,
);
// {
//   id,
//   revisionId,
//   timestamp,
//   heads?,
//   state: "exists" | "deleted" | "missing",
//   data,
//   attachments?,
//   attachmentSnapshotRevisionId?
// }

// Timestamp lookup is still available when all you have is a timestamp.
const pointInTime = await db.documents.getAtTimestamp(
  docId,
  history[0]!.timestamp,
);
```

Historical snapshots include the document data payload as it existed at that revision. When the snapshot has attachments, `attachments` reflects the historical `_attachments` array for that same revision, including the attachment reference that Haven needs to stop at the correct historical `lastChunkId`.

#### What one revision changed

To show a diff, you need both sides of a revision. Pass `{ phase: "before" }` to read the state the revision was written against instead of the state it produced:

```ts
const after = await db.documents.getAtRevision(docId, revisionId);
const before = await db.documents.getAtRevision(docId, revisionId, {
  phase: "before",
});
```

`before` is always a single document, even when the revision merged concurrent branches: it is the merge of all its parents, which is exactly what its author had loaded. For the document's creation there is no prior state, so `before` reports `state: "missing"`.

The `dependencyIds` on each history entry are that revision's parents — the edges of the signed change graph. Since a timeline is only one linearization of that graph, use them to draw or walk the graph itself, and `getAtHeads` to materialize any point in it:

```ts
const merged = await db.documents.getAtHeads(docId, entry.dependencyIds ?? []);
```

An id in `dependencyIds` may name a revision the timeline does not list, because a change that left the document state untouched produces no timeline row. Draw only the edges whose endpoints you have; `getAtHeads` still resolves the full list.

`decryptionKeyId` is per revision, so a document whose key changed over its life shows that in the timeline — useful when deciding which key to grant before handing an old version to someone. It follows the same rule as on `documents.get`: absent for person-encrypted revisions.

### Pinning a state: versions and approvals

Every loaded document carries `version`, an opaque id of exactly that state — including which edits from other devices it contains. Store it to pin a state, for example when someone approves a text, and use the history API to check it later. The SDK does not prescribe what an approval looks like: put the version under any field name, usually in a separate approval document so the approval itself does not change the approved document.

```ts
import { captureDocumentVersion } from "mindoodb-app-sdk";

// The document object the reviewer has on screen — not one loaded again on click.
const captured = await captureDocumentVersion(shownDocument);
await db.documents.create({
  set: { form: "approval", article: captured.docId, state: captured.version },
  decryptionKeyId: captured.decryptionKeyId, // same readers as the article
});

// Later, or on another device:
const approved = await db.documents.getAtVersion(articleId, approval.data.state);
const relation = await db.documents.compareVersions(articleId, approval.data.state);
// "equal": unchanged since the approval; "before": changed since; "unknown": not resolvable here yet
const since = await db.documents.changesSince(articleId, approval.data.state, { details: true });
// since.changes: who, when (author clock and witness `receivedAt`), which fields,
// and `concurrent: true` for edits made in parallel that were merged in later
```

`getAtVersion` replays only the changes the version contains. An edit made offline before the approval that syncs afterwards is merged into the live document, but never into the approved state — publish `getAtVersion(approved)` rather than the live document when only approved content counts. For deadlines, judge late changes by `receivedAt` (signed by the witnessing server) rather than `timestamp` (the author's clock).

To keep a copy of the approved content for quick access, store `captured.data` and `captured.contentHash`, encrypted with the article's key. `verifyCapturedVersion(db.documents, captured)` checks later that the copy still matches its version.

### A database at a past date

`session.openDatabase(id, { timeTravelDate })` opens a granted database read-only as it stood at a moment, next to the live handle. Everything the handle answers is as of the cutoff: `documents.get`, `list`, `query` (from that moment's summary), history and attachments. Writes are rejected with `forbidden`; `createViewNavigator` does not accept a snapshot handle's id. It needs the `history` capability.

```ts
const live = await session.openDatabase("cms");
const lastSpring = await session.openDatabase("cms", { timeTravelDate: new Date("2026-04-01T00:00:00") });
const pages = await lastSpring.documents.query({ filter: 'v.eq(v.field("type"), "cms.page")', fields: ["path"] });
(await lastSpring.info()).timeTravelDate; // the cutoff in epoch ms
```

Cost: the first use of a cutoff builds that moment's summary from the changefeed — about 1.5 s for 1,000 documents with three revisions each on a laptop; afterwards queries cost what live ones do. The host keeps a few recent cutoffs open, so a date picker should snap to whole days (or the moments that matter to the app) and open the handle when the user lets go, not on every pixel of a slider. In a time-travel launch a cutoff later than the launch date is rejected. A host that does not support the option rejects the call: the SDK never hands out live data for a past date.

### Granular JSON edits

When you need to edit nested objects or lists inside a document — not just top-level fields — describe the change as a **granular JSON patch** rather than rewriting the whole document. This is the model behind structured collaborative editing in apps like TeamGrid, where two users can insert different rows into the same worksheet on different devices and the merge keeps both sides cleanly.

A JSON patch is a bag of four operation kinds applied at specific JSON paths inside `document.data`, all carried with the document version (`baseHeads`) the app was looking at when it composed them:

- `set` — assign or replace a value at a path
- `unset` — remove a key (or list entry, when the host accepts it) at a path
- `listInsert` — splice values into a list at a position
- `listDelete` — remove a contiguous run of entries from a list

```ts
interface MindooDBAppJsonSetPatch {
  path: Array<string | number>;
  value: unknown;
}

interface MindooDBAppJsonUnsetPatch {
  path: Array<string | number>;
}

interface MindooDBAppJsonListInsertPatch {
  path: Array<string | number>;
  index: number;
  values: unknown[];
}

interface MindooDBAppJsonListDeletePatch {
  path: Array<string | number>;
  index: number;
  deleteCount: number;
}

interface MindooDBAppJsonPatch {
  baseHeads?: string[];
  set?: MindooDBAppJsonSetPatch[];
  unset?: MindooDBAppJsonUnsetPatch[];
  listInsert?: MindooDBAppJsonListInsertPatch[];
  listDelete?: MindooDBAppJsonListDeletePatch[];
}
```

Send the patch through `documents.update({ json })`:

```ts
const doc = await db.documents.get(docId);

await db.documents.update(docId, {
  json: {
    baseHeads: doc!.heads,
    set: [
      { path: ["worksheets", "ws-1", "title"], value: "Q1 numbers" },
      {
        path: ["worksheets", "ws-1", "cellsByRowCol", "row-3:col-2", "value"],
        value: 42,
      },
    ],
    listInsert: [
      {
        path: ["worksheets", "ws-1", "rowOrder"],
        index: 5,
        values: ["row-new"],
      },
    ],
    listDelete: [
      {
        path: ["worksheets", "ws-1", "tombstoneRows"],
        index: 0,
        deleteCount: 1,
      },
    ],
  },
});
```

Haven applies the patch causally at `baseHeads` and merges it with any concurrent changes that arrived since, the same way the text and rich-text APIs do. List inserts authored against the same `baseHeads` interleave cleanly via Automerge's list CRDT instead of overwriting each other — which is exactly what makes two users inserting different rows on the same worksheet at the same time merge into a consistent grid rather than a last-writer-wins.

To change many documents, use `documents.updateMany()` instead of a loop. Haven writes them together, which is many times faster from about a hundred documents on. Every document still gets its own revision, as with `update()`:

```ts
const { changed, skipped } = await db.documents.updateMany(
  tasks.map((task) => ({ docId: task.id, patch: { set: { status: "done" } } })),
);
```

`skipped` lists documents that are missing, deleted or not readable. The access rules are checked for every document. Haven writes in parts of up to 200 documents or 4 MiB: when a part fails, nothing of it is written, earlier parts stay, and the call rejects with a message that says how many documents were changed. On a Haven version without this method, the SDK sends one `update()` after the other. `documents.undeleteMany(docIds)` brings many deleted documents back in the same way; there `skipped` also lists what is not deleted.

Patch flavors compose. `set`/`unset` (top-level fields), `json`, `text`, and `richText` can all appear in the same `documents.update()` call and are applied atomically to one new document revision. Prefer small, intentional operations over whole-document rewrites so MindooDB change tracking stays meaningful and Automerge produces cleaner merges.

### Typed values: atomic strings, counters, timestamps, text

`document.data` is JSON, and JSON has one kind of string and one kind of number. For collaborative data that is not enough, so the SDK adds **typed values**. You create them with `MindooDBAppValue` and use them anywhere you write a value: `documents.create({ set })`, `documents.update({ set })`, and `set` / `listInsert` values of a JSON patch, also nested inside objects and arrays.

```ts
import { MindooDBAppValue } from "mindoodb-app-sdk";

const task = await db.documents.create({
  set: {
    title: "Write release notes",                    // collaborative text
    status: MindooDBAppValue.atomic("open"),          // atomic string
    votes: MindooDBAppValue.counter(0),               // counter
    dueAt: MindooDBAppValue.timestamp("2026-10-01T12:00:00Z"),
    assignee: { userId: MindooDBAppValue.atomic("u-42"), name: "Ada" },
  },
});

task.data.status; // "open"
task.data.votes;  // 0
task.data.dueAt;  // "2026-10-01T12:00:00.000Z"
```

| Helper | Use it for | Reads back as |
|---|---|---|
| `MindooDBAppValue.atomic(string)` | ids, status and enum values, URLs, hashes, stored text cursors | `string` |
| `MindooDBAppValue.counter(initial = 0)` | tallies several people change: votes, likes, stock, seats | `number` |
| `MindooDBAppValue.timestamp(Date \| ms \| ISO string)` | dates and times | ISO 8601 string (UTC, with ms) |
| `MindooDBAppValue.text(string)` | a text of 64 KB or more that people edit together | `string` |

Why they matter:

- **Plain strings are collaborative text.** Concurrent edits are merged character by character, which is right for titles, notes and bodies. For a status that one user changes from `"open"` to `"closed"` while another changes it to `"blocked"`, text merging can produce a mix of both words. An **atomic** string is replaced as a whole: one of the two values wins. It is also cheaper to store.
- **Collaborative text costs memory.** Automerge keeps one operation per character, about 100–500 bytes of memory each whenever the document loads, and a WebAssembly instance has 4 GB for all documents together. So from 64 KB on, Haven stores a new plain string atomic. Write a large text that people really edit together with `MindooDBAppValue.text()`; keep generated or imported content atomic or in an attachment.
- **Plain numbers are last-writer-wins.** If two users both read `votes: 4` and each save `5`, one vote is lost. A **counter** sums concurrent increments, so the result is `6`.
- **An ISO string written as a plain string is text**, not a date. A **timestamp** stays a date for everyone who reads the document.

The helpers produce plain JSON (`{ "$mindoo": "atomic", "value": "open" }`), so the values pass the bridge unchanged, and Haven converts them into the matching collaborative type. The key `$mindoo` is reserved: an object carrying it must be one of these values, otherwise the write is rejected.

Reads return plain JSON, so **a value keeps its type only if you write it again with the helper.** Writing `status: "done"` stores text; write `status: MindooDBAppValue.atomic("done")`. Haven's database browser keeps the type when a user edits such a field in the JSON view.

#### Counters

Create a counter once, then change it only with `counterIncrement`:

```ts
interface MindooDBAppJsonCounterIncrementPatch {
  path: Array<string | number>;
  delta: number; // safe integer, negative to decrement
}

await db.documents.update(docId, {
  json: { counterIncrement: [{ path: ["votes"], delta: 1 }] },
});
```

- Writing `MindooDBAppValue.counter(n)` or a plain number over an existing counter resets it. That is an assignment and does not merge with concurrent increments, so use it for creation and deliberate resets only.
- `counterIncrement` on a missing field creates the counter with value `delta`. If two devices do that concurrently for the same field, only one creation survives, so create shared counters up front, ideally in `documents.create`.
- `counterIncrement` on a plain number is rejected: the field is not a counter.
- `counterIncrement` runs after the other operations of the same JSON patch, so a patch may create an object with `set` and increment a counter inside it.
- In Haven's database browser a counter can be edited in the JSON view: the new value is saved as the difference to the loaded value, so increments made by others in the meantime are kept.

### Text cursors (anchors for comments and highlights)

An index like "character 120" breaks as soon as another user inserts text before it. A **text cursor** identifies a character instead of a position, so it keeps pointing at the same spot while the text around it changes. Use cursors for comment and review anchors, highlights, bookmarks, "continue reading here" markers or links into a long text.

```ts
// Anchor a comment to characters 120..134 of the body (end exclusive: 135).
// The end cursor names the LAST character of the range, see below.
const doc = await db.documents.get(docId);
const { cursors } = await db.documents.getTextCursors(docId, ["body"], [120, 134], {
  heads: doc!.heads, // the version the user selected in
});
await db.documents.update(docId, {
  json: {
    listInsert: [{
      path: ["comments"],
      index: 0,
      values: [{
        text: "Source?",
        from: MindooDBAppValue.atomic(cursors[0]!),
        to: MindooDBAppValue.atomic(cursors[1]!),
      }],
    }],
  },
});

// Later, after other users edited the body
const current = (await db.documents.get(docId))!;
const comment = current.data.comments[0];
const { positions } = await db.documents.resolveTextCursors(docId, ["body"], [comment.from, comment.to], {
  heads: current.heads, // resolve in the version you are about to render
});
const [start, last] = positions;
const quoted = current.data.body.slice(start, last + 1);
```

Details:

- A cursor names the character at its index. Text inserted exactly at that index lands in front of the character, so the cursor moves right. For a range, anchor the start on its first character and the end on its **last** character, then add 1 after resolving. An end cursor on the character after the range would grow the range whenever someone types at its end.
- `positions` accepts character indexes (clamped to the text length) and `"start"` / `"end"`. An `"end"` cursor stays at the end when text is appended.
- A cursor whose character was deleted resolves to where the character used to be. `move: "before"` makes it resolve towards the start of the text instead of the end.
- `heads` (or `revisionId`) creates or resolves cursors against that document version. Pass the heads your editor rendered from so positions the user selected are interpreted in the text they saw.
- Cursors only work on collaborative text: plain strings and rich text. Atomic strings, numbers and missing fields are rejected. Store the cursor strings themselves as atomic strings.
- Both calls need the `read` capability. The mock bridge from `mindoodb-app-sdk/testing` returns cursors that do not follow later edits; test anchoring behavior against Haven.

### Collaborative text editing

MindooDB stores collaborative text fields as Automerge text CRDTs internally, but apps never touch Automerge directly -- the SDK bridge is JSON-only. Instead, your app describes text changes as **granular splice operations** against a known document version, and Haven applies and merges them on its side.

Two layers are available:

- **Low level**: raw text patches via `documents.update({ text: [...] })`.
- **High level**: `createMindooDBTextBuffer(...)` -- a small editor-friendly helper that tracks local edits and flushes them as one patch.

The end-to-end flow is the same in both cases:

```mermaid
flowchart TB
  edit(["edit"]) --> buffer["App buffer<br/>(local string + pending splices)"]
  buffer -- "flush: documents.update({ text: [{ path, baseHeads, edits }] })" --> merge["Haven applies edits at baseHeads<br/>and merges with concurrent changes via Automerge"]
  merge -- "canonical merged document" --> reconcile["App reconciles its editor<br/>with the canonical text"]
```

#### Text patch shape

```ts
interface MindooDBAppTextEdit {
  index: number; // 0-based position in the current string at baseHeads
  deleteCount: number; // number of characters to remove at `index`
  insert?: string; // text to insert at `index` after deletion
}

interface MindooDBAppTextPatch {
  path: Array<string | number>; // path inside `document.data`, e.g. ["body"]
  baseHeads?: string[]; // document version the edits were authored against
  edits: MindooDBAppTextEdit[]; // applied in order
}
```

Each edit is a JavaScript-style `splice(index, deleteCount, insert)`. Multiple patches in a single `update()` call are applied atomically.

#### Low-level: `documents.update({ text: [...] })`

If your editor already exposes raw text operations (e.g. ProseMirror or CodeMirror transactions), forward them directly:

```ts
const doc = await db.documents.get(docId);

// User typed "Hello, " at the beginning of the body.
const result = await db.documents.update(docId, {
  text: [
    {
      path: ["body"],
      baseHeads: doc!.heads,
      edits: [{ index: 0, deleteCount: 0, insert: "Hello, " }],
    },
  ],
});

// `result.data.body`  -- canonical merged text
// `result.heads`      -- new heads to use as `baseHeads` next time
```

When two app instances send patches concurrently against the same `baseHeads`, Haven merges both via Automerge and returns the canonical text. If the merged result differs from what your editor currently displays, replace the editor content with `result.data[path]`.

#### High-level: `createMindooDBTextBuffer`

For WYSIWYG editors that emit a full markdown / plain-text string after each transaction (Milkdown, TinyMCE, etc.), the SDK ships a small buffer helper that does the splice diffing and flush bookkeeping for you:

```ts
import { createMindooDBTextBuffer } from "mindoodb-app-sdk";

const doc = await db.documents.get(docId);
const buffer = createMindooDBTextBuffer({
  database: db,
  document: doc!,
  path: ["body"], // string field inside `document.data`
});

editor.value = buffer.value;

// Editor reports a new full markdown value -- the buffer turns it into one splice.
editor.on("update", (next: string) => {
  buffer.replaceText(next);
});

// On save (e.g. Cmd+S), flush all pending edits to Haven.
async function save() {
  const result = await buffer.flush();
  if (result.reconciled) {
    // Haven merged in concurrent changes; show the canonical merged text.
    editor.value = result.value;
  }
}

// Re-read the document without saving (e.g. a Refresh button).
async function refresh() {
  const fresh = await db.documents.get(docId);
  if (fresh && buffer.reconcile(fresh)) {
    editor.value = buffer.value;
  }
}
```

Buffer API at a glance:

| Member                                | Description                                                                |
| ------------------------------------- | -------------------------------------------------------------------------- |
| `value` / `toString()`                | Current local text value                                                   |
| `dirty` / `pendingCount`              | Whether/how many local splices are buffered                                |
| `splice(index, deleteCount, insert?)` | Record an exact text operation                                             |
| `replaceText(next)`                   | Diff `value` against `next` and record one minimal splice                  |
| `reconcile(document)`                 | Adopt a fresh document snapshot, drop pending edits                        |
| `flush()`                             | Send pending edits to Haven; resolves to `{ document, value, reconciled }` |

`flush()` always sends the original `baseHeads` captured when the buffer was created (or last reconciled), so two windows editing the same document at the same heads will both produce a clean merge -- they will not overwrite each other.

#### Concurrent-edit walkthrough

1. Window A and window B both `documents.get(docId)` and create a buffer at the same `baseHeads`.
2. Window A inserts text at the top, window B deletes a paragraph in the middle.
3. Window A calls `buffer.flush()` first. Haven applies its patch, advances the document heads, and returns the canonical text to A.
4. Window B calls `buffer.flush()` next. Haven still applies B's patch causally at B's original `baseHeads`, then merges with A's already-stored change. B's `result.reconciled` is `true` and `result.value` contains both A's and B's edits.

#### End-to-end sample

TeamEdit wires `MindooDBTextBuffer` to a Milkdown markdown editor with Save / Refresh / preview pane; its code is not public, so build on the snippets above.

### Collaborative rich-text editing

For structured documents that need formatting — headings, bold/italic runs, lists, tables, fonts, colors — use the **rich-text patch API**. This is the surface behind TeamEdit's Word/.docx mode, where two users can edit the same document at the same time and Haven merges both formatting and structure on its side via Automerge's rich-text CRDT.

Rich-text fields are stored internally as Automerge rich-text, but apps never see Automerge directly. The bridge speaks JSON and represents a rich-text field as an ordered list of **spans** — text runs with marks for inline formatting, plus block markers for paragraphs, headings, lists, and tables:

```ts
interface MindooDBAppRichTextTextSpan {
  type: "text";
  value: string;
  // Inline marks: bold, italic, underline, font, color, link, ...
  marks?: Record<string, MindooDBAppRichTextMaterializeValue>;
}

interface MindooDBAppRichTextBlockSpan {
  type: "block";
  // Block markers: paragraph, heading, list item, table cell, ...
  value: Record<string, MindooDBAppRichTextMaterializeValue>;
}

type MindooDBAppRichTextSpan =
  | MindooDBAppRichTextTextSpan
  | MindooDBAppRichTextBlockSpan;
```

#### Reading the current spans

```ts
const snapshot = await db.documents.getRichText(docId, ["body"]);
// snapshot = { path: ["body"], heads: ["<commit>"], spans: [...] }

editor.loadFromSpans(snapshot.spans);
```

`getRichText(docId, path, options?)` also accepts `{ revisionId }` so you can load the rich-text spans of an exact historical document revision (handy for read-only revision pickers).

#### Writing back a span snapshot

The simplest write is a full snapshot — replace the field's spans with the editor's current state:

```ts
await db.documents.update(docId, {
  richText: [
    {
      path: ["body"],
      baseHeads: snapshot.heads,
      spans: editor.toSpans(),
    },
  ],
});
```

Haven applies the snapshot via Automerge's `updateSpans` and merges it with any concurrent rich-text changes that arrived since `baseHeads`. The optional `updateSpansConfig` field is forwarded to Automerge for editors that need to tune merge behavior at the span level.

#### High-level: `createMindooDBRichTextHandle`

For editors that emit a complete spans array after each transaction, the SDK ships a buffer helper that mirrors `MindooDBTextBuffer`:

```ts
import { createMindooDBRichTextHandle } from "mindoodb-app-sdk";

const doc = await db.documents.get(docId);
const initial = await db.documents.getRichText(doc!.id, ["body"]);

const handle = createMindooDBRichTextHandle({
  database: db,
  document: doc!,
  path: ["body"],
  spans: initial.spans,
});

editor.loadFromSpans(handle.spans);

// Editor reports a fresh spans array after every change.
editor.on("change", (spans) => {
  handle.replaceSpans(spans);
});

// On save (e.g. Cmd+S) flush the local snapshot to Haven.
async function save() {
  const result = await handle.flush();
  if (result.reconciled) {
    // Haven merged in concurrent rich-text edits; show the canonical merged spans.
    editor.loadFromSpans(result.snapshot.spans);
  }
}

// Optional: poll for remote changes while the editor is idle.
handle.startPolling(2000);
handle.on("change", (snapshot) => {
  if (!handle.dirty) editor.loadFromSpans(snapshot.spans);
});
```

Handle API at a glance:

| Member                               | Description                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `spans`                              | Current local span snapshot                                                   |
| `dirty`                              | Whether local edits are buffered                                              |
| `baseHeads`                          | Heads the local snapshot was authored against                                 |
| `replaceSpans(spans)`                | Replace the local spans buffer with a fresh snapshot                          |
| `refresh()`                          | Re-read `getRichText` and return the canonical snapshot                       |
| `pollOnce()`                         | Re-read and reconcile if the document advanced and there are no local edits  |
| `startPolling(ms)` / `stopPolling()` | Poll `pollOnce` on a timer                                                    |
| `flush(updateSpansConfig?)`          | Send pending spans to Haven; resolves to `{ document, snapshot, reconciled }` |
| `on/off("change", listener)`         | Subscribe to local or reconciled-change events                                |

Like the text buffer, the rich-text handle always sends the original `baseHeads` captured when it was created or last reconciled, so two windows editing the same document at the same heads merge correctly without overwriting each other.

#### End-to-end sample

TeamEdit's Word/.docx mode is the **only supported in-repo use case** for the Automerge binary sync API below — it needs a local replica and binary flush because `set`/`unset` and the JSON patch APIs are not sufficient for that editor. For span-only rich-text apps, use `createMindooDBRichTextHandle` instead.

### Automerge binary sync (advanced)

> **Avoid these APIs unless you have no alternative.** For normal app editing, use `documents.update({ set })`, `documents.update({ unset })`, and the JSON patch operations (`text`, `richText`, `json`) documented above. `getAutomergeSnapshot` and `applyAutomergeChanges` were added as an **escape hatch** for the one case where those APIs are not enough: TeamEdit's Word/.docx mode, which hosts a local `@automerge/automerge` replica and flushes raw change bytes on save. Do not adopt binary sync for new features unless you have the same constraint — you take on an Automerge dependency, manual replica lifecycle, and a much harder integration path.

If you must use binary sync, Haven decrypts the canonical document, merges incoming change batches with `Automerge.applyChanges`, and persists the result. Your app never sends encrypted blobs or sync metadata; it only sends the same binary change format Automerge produces locally.

Typical flow:

```mermaid
flowchart TB
  open(["open"]) --> snapshot["getAutomergeSnapshot<br/>→ load local replica"]
  snapshot --> local["Local Automerge doc<br/>(or span edits applied locally)"]
  editStep(["edit"]) --> local
  local -- "getChangesSince(baseHeads)" --> apply["applyAutomergeChanges({<br/>baseHeads, replicaHeads, changes })"]
  saveStep(["save"]) --> apply
  apply -- "Haven merges + persists" --> result["Apply result.changesSince locally<br/>(or skip if empty)"]
```

Bridge RPCs: `documents.automerge.getSnapshot` and `documents.automerge.applyChanges`.

#### `getAutomergeSnapshot`

Export the full internal Automerge document as a binary snapshot plus the current document heads:

```ts
const snapshot = await db.documents.getAutomergeSnapshot(docId);
// snapshot = { binary: Uint8Array, heads: string[] }

const localDoc = Automerge.load(snapshot.binary);
const baseHeads = [...snapshot.heads];
```

Options:

```ts
interface MindooDBAppAutomergeGetOptions {
  revisionId?: MindooDBAppDocumentRevisionId; // historical read via documents.listHistory()
}
```

Only call this when binary sync is unavoidable — e.g. opening a local replica, refreshing after `applyAutomergeChanges`, or read-only historical preview at a `revisionId`. For normal reads, use `getRichText` or `documents.get`.

#### `applyAutomergeChanges`

Merge a batch of raw Automerge change bytes into the canonical document on Haven:

```ts
const changes = Automerge.getChangesSince(localDoc, baseHeads as Automerge.Heads);
const replicaHeads = Automerge.getHeads(localDoc);

const result = await db.documents.applyAutomergeChanges(docId, {
  baseHeads, // optional metadata: heads when the local batch was authored
  replicaHeads, // local heads after authoring; enables incremental catch-up in the response
  changes: changes.map((change) => new Uint8Array(change)),
});

// result.document — updated MindooDBAppDocument snapshot (includes merged data + heads)
// result.heads     — new Automerge heads after the merge
// result.changesSince — incremental bytes to reconcile the local replica (when replicaHeads was sent)
if (result.changesSince?.changes.length) {
  [localDoc] = Automerge.applyChanges(
    localDoc,
    result.changesSince.changes.map((change) => new Uint8Array(change)),
  );
}
baseHeads = [...result.heads];
```

Patch and result types:

```ts
interface MindooDBAppAutomergeChangesPatch {
  baseHeads?: string[];   // correlation only; merge is not rejected when Haven moved on
  replicaHeads?: string[]; // local heads after authoring `changes`; enables `changesSince` in the response
  changes: Uint8Array[];  // from Automerge.getChangesSince (or equivalent)
}

interface MindooDBAppAutomergeChangesSince {
  sinceHeads: string[];   // echo of `replicaHeads`
  changes: Uint8Array[];  // apply locally with Automerge.applyChanges
}

interface MindooDBAppAutomergePatchResult {
  document: MindooDBAppDocument;
  heads: string[];
  changesSince?: MindooDBAppAutomergeChangesSince;
}
```

Haven applies `changes` with `Automerge.applyChanges` against its **current** document, so concurrent edits from other clients are merged by Automerge's CRDT logic rather than rejected. `baseHeads` is optional logging metadata — it does not gate the merge.

When you include `replicaHeads` (the local replica's heads after authoring your batch), the response includes `changesSince`: the incremental change bytes your replica still needs after the merge. Apply them locally with `Automerge.applyChanges` and set `baseHeads = result.heads`. When there was no concurrent edit, `changesSince.changes` is empty and your local doc is already up to date — no full snapshot download needed. Omit `replicaHeads` only if you plan to reload via `getAutomergeSnapshot` instead.

#### When to use binary sync vs JSON patches

| Approach | App sends | When to use |
| -------- | --------- | ----------- |
| `documents.update({ set })` / `{ unset }` | Field paths | **Default** for structured document data |
| `documents.update({ richText })` | JSON span snapshots | **Default** for rich-text fields |
| `documents.update({ text })` | Text splices | Plain markdown / string fields |
| `documents.update({ json })` | JSON Patch (RFC 6902) | Arbitrary nested JSON paths |
| `applyAutomergeChanges` | Binary change bytes | **Last resort only** — TeamEdit Word/.docx with a local Automerge replica |

Requires the `update` capability (same as other write operations). For historical reads, prefer `getRichText(..., { revisionId })`; only use `getAutomergeSnapshot(..., { revisionId })` when you truly need the full binary at a revision.

#### Reference implementation (not a template)

TeamEdit's Word/.docx mode is why these RPCs exist. Treat them as an unsupported edge case, not as a pattern for new apps.

### Queries & Live Queries

`documents.query()` runs ad-hoc queries against the database's **document summary buffer** on the host: declarative filtering, dynamic sorting, paging, and field projection — without materializing documents. This is the fastest way to find and order documents from an app and the right default for lists, search results, and dashboards.

```ts
import { createViewLanguage } from "mindoodb-app-sdk";

const v = createViewLanguage<{ type: string; total: number }>();

const result = await db.documents.query({
  filter: v.and(
    v.eq(v.field("type"), v.string("invoice")),
    v.gt(v.toNumber(v.field("total")), v.number(100)),
  ),
  sortBy: [{ field: "total", direction: "descending" }],
  limit: 50,
  offset: 0,
  fields: ["total", "customer"],
});

console.log(result.total); // matching docs before paging
console.log(result.coverage); // "full" | "rebuilding" | "full-scan"
for (const row of result.rows) {
  console.log(row.docId, row.fields, row.lastModified);
}
```

The `filter` also accepts formula source text, which the SDK parses locally before it crosses the bridge (only the JSON expression AST travels):

```ts
const invoices = await db.documents.query({
  filter: 'v.eq(v.field("type"), "invoice")',
});
```

Notes:

- The host caps `limit` (default 200, maximum 1000) so result payloads stay bounded. Page with `offset` for more rows.
- `coverage: "rebuilding"` means the summary buffer is still backfilling — results may be incomplete and will improve on their own.
- Queries that reference encrypted fields or fields outside the summary configuration are rejected with a `query-not-supported` bridge error. Use a view with `useFullDocuments` (see below) or `documents.list()` for those cases.
- Queries require the `read` capability. In a time-travel launch, and on a handle opened with `openDatabase(id, { timeTravelDate })`, they answer from that moment's summary; live queries there deliver one result, as a past state never changes.

**Restricting by document id prefix** — when your ids encode where a document belongs (e.g. chat messages `m_<roomId>_<yyyymm>_<ulid>`, or `inv_…` next to bulky `chunk_…` documents), pass `idPrefix` with one prefix or a list:

```ts
const october = await db.documents.query({
  idPrefix: ["m_r3_202610", "m_r3_202611"],   // room r3, two months
  sortBy: [{ field: "sentAt", direction: "ascending" }],
});
```

- Matching is boundary-aware: `"m_r3"` matches `m_r3` and `m_r3_…`, not `m_r30_…`. A prefix must end at a `_` segment boundary, so `"m_r3_2026"` does **not** match `m_r3_202611_x` — list the months instead.
- Works for `query()`, `liveQuery()` and views (`createViewNavigator({ …, idPrefix })`). On views that index from materialized documents, non-matching documents are skipped before they are loaded or decrypted, so the first build only pays for the matching slice.
- To keep bulky documents out of the summary buffer entirely, scope it once per database (see "Scoping the summary" below).

**Full-text search** — a query can additionally carry a `text` clause, evaluated against the database's client-side full-text index on the host and combined with `filter` as a logical AND:

```ts
const result = await db.documents.query({
  text: { query: "solar panels" },              // full-text match + relevance score
  filter: 'v.eq(v.field("type"), "article")',   // optional structured filter
});

for (const row of result.rows) {
  console.log(row.docId, row.textScore);        // higher score = better match
}
```

- Options: `fields` (restrict matching to specific index fields), `prefix` (default `true` — `"sol"` matches `"solar"`), `fuzzy` (edit-distance tolerance, default off), `combineWith` (`"AND"` default | `"OR"`).
- Rows gain a `textScore`; without an explicit `sortBy`, results come best score first. Sorting can reference the score explicitly with `sortBy: [{ special: "textScore", direction: "descending" }]`.
- Full-text indexing is **opt-in per database** (`fulltextSetup` in the `dbsetup` document). A `text` clause against a database without it is rejected with a `fulltext-not-enabled` bridge error — catch it and hide/disable the search UI.
- `liveQuery` supports `text` clauses unchanged; the host rounds scores in its result fingerprint so minor relevance drift does not spam your callback.

**Search by meaning** — a model turns a text or a picture into a list of numbers (an embedding), and similar content into similar numbers. Store that list as a document field; a `near` clause finds the documents nearest to a given one. The app brings the model, MindooDB stores (encrypted and synced like any field) and compares on the device:

```ts
import { encodeMindooDBVector } from "mindoodb-app-sdk";

// Once per database. setFulltextSetup() replaces the setup, so keep what is there.
const setup = await db.getFulltextSetup();
await db.setFulltextSetup({ ...setup, vectors: ["meaning"] });

await db.documents.update(id, {
  set: { text, meaning: encodeMindooDBVector(await model.embed(text)) },
});

const result = await db.documents.query({
  near: { field: "meaning", vector: await model.embed("holidays by the sea"), limit: 10 },
  filter: 'v.eq(v.field("type"), "article")',
});
// result.rows[0].nearness: 1 for the same direction, 0 for nothing in common
```

- `filter`, `text`, `idPrefix` and `related` decide first which documents are allowed; the nearest are looked for among those. `near.limit` (default 100) is how many are found, the query's own `limit`, `offset` and `after` page through them.
- Without `sortBy` the nearest come first; `{ special: "nearness", direction: "descending" }` combines with other sort keys. There is always a nearest document, so leave out rows below a `nearness` that suits your model.
- Works in `query()`, `liveQuery()` and `queryAcross()`, not in views and `aggregate()`.
- A field that is not in `vectors` is rejected with `fulltext-not-enabled`. `enabled` is about words and is not needed for vectors.
- Hosts older than this clause ignore it and return ordinary rows. Rows without `nearness` mean: not supported here.
- Write the vector in the same change as the text, use one model per field, prefer 256 to 512 numbers, and give the sections of a long text a small document each. An embedding service sees the plain text, a model on the device does not. More in MindooDB's [Best Practices, 4.8](https://github.com/klehmann/MindooDB/blob/main/docs/best-practices.md#48-find-by-meaning-with-vectors) and [Vector Search](https://github.com/klehmann/MindooDB/blob/main/docs/vector-search.md).

**Search by place** — a `geo` clause finds documents in a circle, on a part of the map, or both. A document has its place as two numbers in degrees, by default in the fields `lat` and `lng`:

```ts
const nearby = await db.documents.query({
  geo: { around: { lat: 52.52, lng: 13.405, radius: 5000 } }, // meters
  filter: 'v.eq(v.field("type"), "site")',
  limit: 50,
});
// nearby.rows[0].distance: meters, the nearest first

const onMap = await db.documents.query({
  geo: { within: { south: 52.4, west: 13.2, north: 52.6, east: 13.6 } },
  limit: 500,
});
```

- Without a `radius` every document with a place is allowed: with a `limit` these are the nearest, wherever they are. `{ special: "distance" }` combines with other sort keys.
- It combines with `filter`, `text`, `near`, `idPrefix` and `related`, and works in `query()`, `liveQuery()` and `queryAcross()`, not in views and `aggregate()`.
- Coordinates in an object are named with `fields: { lat: "place.lat", lng: "place.lng" }` and have to be in the `include` of the database's summary setup.
- A box may cross the 180th meridian (`west: 170, east: -170`, or `east: 190`). Documents without valid coordinates, also with text instead of numbers, are not found.
- Hosts older than this clause ignore it and return ordinary rows. With `around`, rows without `distance` mean: not supported here.
- `distanceBetween(a, b)` computes the same distance in the app, for example for a marker that moves.
- More in MindooDB's [Best Practices, 4.9](https://github.com/klehmann/MindooDB/blob/main/docs/best-practices.md#49-find-by-place) and [Geo Search](https://github.com/klehmann/MindooDB/blob/main/docs/geo-search.md).

**Enabling full-text indexing** — apps turn indexing on themselves through the database handle. The configuration is stored in the synced `dbsetup` document, so it applies on every replica (each device builds its own local, encrypted index):

```ts
// Idempotent — safe to call on every app start (no write when unchanged).
// Requires the `update` capability.
await db.setFulltextSetup({
  enabled: true,
  attachments: true, // index text extracted from attachments (PDF, Office, …)
  language: "de",    // BCP-47 tag steering tokenization; omit for language-neutral
});

const setup = await db.getFulltextSetup(); // null when never configured
```

- Without `include`, every non-underscore top-level field with extractable text is indexed (auto mode). Pass `include: ["subject", "body"]` to pin the indexed fields, including nested/long-text fields outside the summary buffer.
- HTML fields: list them in `html` so tags, scripts, styles and inline-hidden elements stay out of the index. An `include` entry may name alternatives, e.g. `include: ["subject", "htmlBody|textBody"], html: ["htmlBody", "textBody"]` indexes the plain text only for documents without HTML.
- Haven keeps the index in SQLite: in the desktop and native apps, and in browsers on OPFS. A browser without OPFS holds it in memory (about 7 KB per e-mail of 1 KB text). Set `maxMemoryDocuments` for databases that can grow large: above it a host without SQLite builds no index, and `text` clauses fail with `fulltext-not-enabled`, so keep a `contains` filter as fallback.
- The first query with a `text` clause waits until the index is built, which can take minutes for a large database. Show results of a plain filter meanwhile.
- `attachments: true` indexes attachment text under the synthetic `_attachments` field using the host's extractors (Haven ships anydoc for Office/PDF/… plus plain-text extractors). Restrict a query to attachment content with `text: { query, fields: ["_attachments"] }`.
- Changing the configuration (including `language`) rebuilds the index in the background; queries during the rebuild report `coverage: "rebuilding"`.

**Making nested fields queryable** — `query()` only sees fields in the database's summary buffer. By default that is every top-level scalar or array of scalars up to 1 KB; nested objects and arrays of objects are skipped. Include what your list UIs need so they don't have to `documents.get` each document:

```ts
// Idempotent, synced via the `dbsetup` document. Requires the `update` capability.
const current = await db.getSummarySetup(); // null = default auto-include
const include = [...new Set([...(current?.include ?? []), "phases"])];
await db.setSummarySetup({ ...current, include });
```

- `include` paths may be nested (`"meta.author"`) or non-scalar and bypass the size cap; `exclude` wins over both.
- A change re-extracts all documents in the background; queries report `coverage: "rebuilding"` until the backfill finishes, so keep a fallback for missing fields.

**Scoping the summary** — the summary buffer covers every document of the database, and its first build loads and decrypts all of them. When a database mixes the records your lists need with bulky documents nobody queries (spreadsheet chunks, imports, archives), restrict it to id prefixes:

```ts
const current = await db.getSummarySetup();
await db.setSummarySetup({ ...current, idPrefixes: ["m", "room"] });
```

- Documents outside the scope are skipped before they are loaded or decrypted; the first build scales with the share of documents inside the scope (roughly 10 % of the time for 10 % of the documents).
- Summary-backed reads then only see the scope, so they must say which part they want: `documents.query()` without an `idPrefix` inside the scope is rejected, and views without a matching `idPrefix` fall back to indexing from materialized documents.
- Changing the scope rebuilds the summary in the background (`coverage: "rebuilding"`); documents that fall out of the scope disappear right away.
- Needs MindooDB 0.0.96+ on the host. Older hosts ignore `idPrefixes` and `idPrefix` (queries then return unfiltered results), so check the host version before relying on it.

**Extracting text from bytes you already have** (requires `attachments`):

```ts
const stream = await db.attachments.openReadStream(docId, fileName);
const chunks: Uint8Array[] = [];
for (;;) {
  const chunk = await stream.read();
  if (chunk === null) break;
  chunks.push(chunk);
}
await stream.close();
const bytes = concatUint8Arrays(chunks); // your helper

const { text, handled, format, engine } = await db.attachments.extractText({
  bytes,
  mimeType: "application/pdf",
  fileName,
  format: "markdown", // default — or "plainText"
});
if (handled) {
  console.log(engine, format, text.slice(0, 200));
}
```

**Nested lookups (`include`)** fetch related documents alongside the matching rows — from the same database or from any other database the app is mapped to. The host resolves a slot with **one scan per slot**, not one query per row, so a list with its related records is a single round trip:

```ts
const result = await db.documents.query<{
  customer: MindooDBAppQueryRow | null;
  lines: MindooDBAppQueryRow[];
}>({
  filter: 'v.eq(v.field("type"), "invoice")',
  fields: ["total", "customerId"],
  include: {
    customer: {
      databaseId: "customers",     // another mapped database; omit for this one
      cardinality: "one",          // → a row or null
      localKey: "customerId",      // this row's field holds the customer's id
      fields: ["name"],
    },
    lines: {
      cardinality: "many",         // → an array (possibly empty, never null)
      filter: 'v.eq(v.field("invoiceId"), v.parentDocId())',
      sortBy: [{ field: "position", direction: "ascending" }],
      limit: 50,
    },
  },
});

for (const row of result.rows) {
  console.log(row.fields.total, row.includes?.customer?.fields.name);
  console.log(row.includes?.lines.length);
}
```

- Related documents live under `row.includes[slot]`, never as sibling keys, so a slot name can never collide with `docId` / `fields` / `lastModified`. Pass the slot types to `query<TIncludes>()` to have them typed.
- The join condition relates the related document to the parent row: `v.parentDocId()` for the parent's id, `v.parent("<path>")` for one of its fields. `localKey` is shorthand for "this row's field holds the related document's id" (an array value joins every element). Exactly one such equality is allowed per slot — further conditions may narrow the related documents but must not mention the parent.
- Slots nest (`row.includes.customer.includes.address`) up to three levels.
- `databaseId` is checked like any other database parameter: the app must be mapped to it with the `read` capability, at every level. Unmapped or view-only ids are rejected with `database-not-found`, a missing capability with `forbidden`.
- Hydration happens after sorting and paging, so only the returned rows are joined and `total` stays the unpaged match count. Per-slot `limit` is capped at 1000, and a query may carry at most 10 slots in total.

**Facets and totals** — `documents.aggregate()` groups the matching documents by the values of one or more fields, like SQL `GROUP BY`, and returns the document count plus named totals per group. Use it for filter bars with counts ("Open 12 · Done 40"), dashboards, or revenue per region — no view to build, no rows to transfer:

```ts
const { groups, total } = await db.documents.aggregate({
  filter: 'v.eq(v.field("type"), "deal")',
  groupBy: ["region"],
  totals: {
    revenue: { op: "sum", field: "amount" },
    average: { op: "avg", field: "amount" },
    withAmount: { op: "count", field: "amount" },
  },
  orderBy: "count",
  direction: "descending",
  limit: 10,
});

// groups: [{ key: ["Nord"], count: 120, totals: { revenue: 5400, average: 45, withAmount: 120 } }, …]
// total:  number of matching documents, each counted once
```

- `groupBy` takes one or more summary fields; `key` holds one value per field. A **list** value puts the document into one group per distinct element (an empty list into none), so `groupBy: ["tags"]` counts documents per tag. A missing or `null` value groups under `null`; `1`, `"1"` and `true` are different groups.
- `totals`: `sum`, `avg`, `min`, `max` consider only numbers (`avg` divides by the number of documents that have one; a group without any number reports `null`), `count` counts documents whose field has a value (not missing, `null` or `""`).
- `filter`, `text` and `idPrefix` work as in `documents.query()`, with the same coverage rules and errors (`query-not-supported`, `fulltext-not-enabled`).
- Groups are ordered by key (default) or by `count`; `limit` keeps the first groups after ordering.
- On hosts that keep the summary in SQLite (Haven desktop and mobile) one `GROUP BY` query answers it; elsewhere the host groups the matching summary entries. Hosts without `db.aggregate()` support reject the call with `unsupported`.

**Questions about relations** — `include` loads related rows onto a page; `related` asks *about* them. Per candidate row it counts the related documents and totals their fields **before** the rows are filtered, sorted and paged, so "customers with an open invoice", "contacts without an appointment" or "customers by open amount" are one query:

```ts
const page = await customers.documents.query({
  filter: 'v.eq(v.field("type"), "customer")',
  related: {
    invoices: {
      databaseId: "invoices",       // another mapped database; omit for this one
      filter: 'v.and(v.eq(v.field("customerId"), v.parentDocId()), v.eq(v.field("status"), "open"))',
      totals: { open: { op: "sum", field: "amount" } },
      require: "some",              // or "none"; omit to keep every row
      having: 'v.gte(v.field("open"), 1000)',
    },
  },
  sortBy: [{ related: "invoices", total: "open", direction: "descending" }],
  limit: 20,
});

page.rows[0].related?.invoices; // { count: 3, totals: { open: 12840.5 } }
```

- The join works like an include filter (one equality between the related document and `v.parentDocId()` / `v.parent(path)`); `localKey` joins by the related document's id, also over a list (each related document counts once). Joined on a field, a list on the row is rejected because a related document could be counted twice.
- `totals` follow `documents.aggregate()`; `having` reads `count` and the totals' names. Sort with `{ related, total }` or `{ related }` for the count; rows without a total come last in either direction. `total` and `nextCursor` include the effect of `require` and `having`.
- At most 4 entries per query, not in `queryAcross()`. `databaseId` is checked like for includes. Only documents the host has locally and can decrypt count: with partial sync `"none"` means "none visible".
- Hosts without support ignore `related` (rows carry no `related` key).

**Several databases in one result** — `session.queryAcross()` runs one query over several mapped databases and returns their rows in one order, counted and paged together. Each row carries the `origin` of its source (default: the database id):

```ts
const sources = [
  { databaseId: "sales" },
  { databaseId: "archive", filter: 'v.gte(v.field("year"), 2025)', origin: "archive" }, // replaces the query's filter here
];
let page = await session.queryAcross(sources, {
  filter: 'v.eq(v.field("type"), "deal")',
  sortBy: [{ field: "amount", direction: "descending" }],
  limit: 50,
});
for (const row of page.rows) console.log(row.origin, row.docId, row.fields.amount);
if (page.nextCursor) {
  page = await session.queryAcross(sources, { ...sameQuery, after: page.nextCursor });
}
```

- Per source, `filter`, `idPrefix` and `text` can replace the query's; `origin` names the source and must be unique.
- Rows with equal sort values are ordered by document id, then by origin, so the same document id in two databases is two rows. `total` counts the rows of all sources.
- `include` is not supported (use `documents.query()` on a source for joins). The app needs `read` on every source.
- Hosts without MindooDB `queryAcross()` reject the call with `unsupported`.

**Live queries** keep a query result up to date. The callback receives the initial result and runs again whenever the result actually changed — the host coalesces bursts of writes and fingerprints results, so you only hear about real changes:

```ts
const subscription = await db.documents.liveQuery(
  { filter: 'v.eq(v.field("status"), "open")', limit: 100 },
  (result) => {
    renderList(result.rows);
  },
);

// Force a re-evaluation (delivers a result even when nothing changed):
await subscription.refresh();

// Always dispose when the consuming UI goes away:
await subscription.dispose();
```

Live query results are pushed from the host over the bridge port — no polling. Subscriptions are cleaned up automatically when the app disconnects, but dispose them explicitly when the UI that consumes them unmounts. A live query with `include` also watches every related database, so a change to a joined document delivers a new result too.

### Incremental sync

The changefeed-backed `documents.list()` API is also the right primitive for app-side indexes, search, and other derived caches. For plain "show me matching documents" use cases, prefer [`documents.query()`](#queries--live-queries); the changefeed shines when you need deletions and a durable resume checkpoint for derived state.

**Initial scan from the beginning:**

```ts
let cursor: string | null = null;

while (true) {
  const page = await db.documents.list({
    cursor,
    limit: 500,
    status: "all",
    metadataOnly: true,
  });

  for (const item of page.items) {
    if (!item.isDeleted) {
      const doc = await db.documents.get(item.id);
      // add or rebuild the derived index entry
    }
  }

  if (!page.nextCursor) {
    break;
  }
  cursor = page.nextCursor;
}

// Save `cursor` after the last non-empty page.
```

**Resume later from the saved checkpoint:**

```ts
const page = await db.documents.list({
  cursor: savedCursor,
  limit: 500,
  status: "all",
  metadataOnly: true,
});

let updated = 0;
let deleted = 0;

for (const item of page.items) {
  if (item.isDeleted) {
    deleted += 1;
    // remove from index
  } else {
    updated += 1;
    const doc = await db.documents.get(item.id);
    // update index
  }
}

console.log(`Updated index with ${updated} changes and ${deleted} deletions.`);
```

Use `status: "all"` for external indexes so deletions are visible and can be removed from your derived state.

### Attachments

When the `attachments` capability is granted, each document can carry file attachments. The SDK uses **chunked binary streams** over the bridge for uploads and downloads:

```ts
// List attachments for a document
const files = await db.attachments.list(docId);
// Each: { attachmentId, fileName, mimeType, size }

// Download (pull-based read stream)
const reader = await db.attachments.openReadStream(docId, "report.pdf");
const chunks: Uint8Array[] = [];
let chunk = await reader.read();
while (chunk !== null) {
  chunks.push(chunk);
  chunk = await reader.read();
}
await reader.close();

// Upload (push-based write stream)
const writer = await db.attachments.openWriteStream(
  docId,
  "photo.jpg",
  "image/jpeg",
);
await writer.write(fileBytes);
await writer.close();

// Host-provided document scanner
const scan = await db.attachments.scan(docId, {
  defaultFileName: "invoice.pdf",
  preset: "a4-portrait",
  mimeType: "application/pdf",
});
// scan = { ok: true, attachment: { attachmentId, fileName, mimeType, size } }
//   or { ok: false }                    if the user cancelled the scanner
//   or rejected with an error           if the host has no scanner UI

// Remove
await db.attachments.remove(docId, "old-file.txt");
```

`attachments.scan()` asks Haven to open its document scanner UI on top of your app. Haven handles camera or file selection, runs edge detection through a slim on-device OpenCV WebAssembly pipeline, lets the user fine-tune the corners, applies the perspective correction to the chosen output size, and writes the resulting bytes as a normal MindooDoc attachment via the same path `openWriteStream` would have taken. The user can add further pages; two or more pages always come back as one multi-page PDF. The scanner runs entirely locally — the picked image and the perspective-corrected result never leave the browser tab.

Options shape:

```ts
type MindooDBAppDocumentScanPreset =
  | "auto"            // free-form, keep the detected aspect ratio
  | "a4-portrait"
  | "a4-landscape"
  | "letter-portrait"
  | "letter-landscape";

interface MindooDBAppScanAttachmentOptions {
  defaultFileName?: string;                                  // suggested filename in the dialog
  preset?: MindooDBAppDocumentScanPreset;                    // output page geometry
  mimeType?: "image/jpeg" | "image/png" | "application/pdf"; // output format
}

interface MindooDBAppScanAttachmentResult {
  ok: boolean;
  attachment?: MindooDBAppAttachmentInfo | null;
}
```

Apps need both the `attachments` and `update` capabilities for this method, because the scanner writes the resulting bytes back to the document. Hosts that do not provide scanner UI may reject this method or return `{ ok: false }`.

The same scanner is also reachable as a top-level **Quick Scan** entry in Haven's sidebar. There it runs detached from any document — the user can download the resulting file or hand it to the operating system's share sheet, but the "Add to document" action is hidden because there is no document context. Apps do not need to do anything to support this; it is part of Haven, not the SDK.

For historical reads, pass the same `revisionId` you received from `documents.listHistory()` or from a `MindooDBAppHistoricalDocument`. This tells Haven to resolve the attachment from that revision's document payload instead of the latest document state:

```ts
const history = await db.documents.listHistory(docId);
const revisionId = history[0]!.revisionId;
const historical = await db.documents.getAtRevision(docId, revisionId);

const historicalFiles = await db.attachments.list(docId, {
  revisionId,
});

const historicalReader = await db.attachments.openReadStream(
  docId,
  historicalFiles[0]!.fileName,
  { revisionId },
);
```

Use `revisionId` instead of `timestamp` whenever possible. Attachment blobs can grow over time by appending chunks and changing the attachment's `lastChunkId` in newer document revisions; `revisionId` ensures Haven reads from the historical attachment reference and does not accidentally include chunks added later.

### Attachments on the device (pins)

A database can keep attachments on the device or leave them on the server. `db.info()` reports which, in `attachmentStorage`:

| Value | Meaning |
| --- | --- |
| `"local"` (or absent) | The local replica syncs all attachments; files are on the device after a sync. |
| `"onDemand"` | The user set the database to load attachments when needed: only their own and pinned files are on the device, others are fetched from the server when opened. |
| `"remote"` | The database is opened directly on the server; nothing is stored on the device. |

Pin what must open without a connection, e.g. the presentation for a meeting in a dead zone. Pins belong to your app and this device. Leave out the attachment name to pin every attachment of a document, including ones added later:

```ts
const { state } = await db.attachments.pin(deckId);            // "local" or "queued"
const sub = await db.attachments.onAvailabilityChange((row) => {
  // state: "queued" | "downloading" | "local" | "error" | "remote"
  updateRow(row.docId, row.attachmentId, row.state, row.bytesLocal / row.size);
});
await db.attachments.unpin(deckId);  // Haven frees the copy once the server has the whole file
```

`pin()` answers at once; Haven downloads in the background and retries a failed download on the next sync. For an attachment list, read all rows at once and let the SDK pick icon, tooltip and menu action (in all languages Haven speaks):

```ts
import { describeAttachmentAvailability } from "mindoodb-app-sdk";

const { attachmentStorage } = await db.info(); // ctx = await session.getLaunchContext()
const rows = await db.attachments.availability([{ docId }]); // all attachments of the document
for (const row of rows) {
  const view = describeAttachmentAvailability(row, attachmentStorage, ctx.locale);
  // view.icon: "cloud" | "pin" | "download" | "error" | null, view.label, view.progress, view.action
}
```

Hosts that predate pins report every attachment as `"local"`, return no pins and reject `pin()` with `unsupported`. The mock in `mindoodb-app-sdk/testing` follows `info.attachmentStorage`: with `"onDemand"` files start as `"remote"` and a pin reports a short download.

### Attachment previews

Haven includes a **built-in file viewer** that your app can open for common attachment formats. This is one of the most powerful SDK features -- it works with both online and offline data, and media formats support streaming playback with skip/seek.

**Supported preview formats:**

| Mode          | Formats                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `image`       | All common image formats (JPEG, PNG, GIF, WebP, SVG, ...)                                              |
| `pdf`         | PDF documents                                                                                          |
| `markdown`    | Markdown rendered to HTML (.md, .markdown, .mdown, .mkd, .mkdn)                                        |
| `text`        | Plain text, CSV, JSON, XML, YAML, SVG, log files                                                       |
| `docx`        | Microsoft Word (.docx)                                                                                 |
| `pptx`        | Microsoft PowerPoint (.pptx)                                                                           |
| `spreadsheet` | Microsoft Excel (.xls, .xlsx, .xlsm, .xlsb)                                                            |
| `video`       | Video files with embedded player, streaming + seek (.mp4, .m4v, .webm, .ogv, .ogg, plus any `video/*`) |
| `audio`       | Audio files with embedded player, streaming + seek (.mp3, .m4a, .wav, .aac, .oga, plus any `audio/*`)  |

**Open the Haven preview dialog:**

```ts
await db.attachments.openPreview(docId, "presentation.pptx");
```

You can also preview attachments from a **historical document snapshot**:

```ts
await db.attachments.openPreview(docId, "report.pdf", {
  revisionId: historyEntry.revisionId,
});
```

`timestamp` is still accepted in attachment options for compatibility, but `revisionId` is the preferred identifier because it targets an exact DAG revision.

**Check preview support locally** before showing a preview button:

```ts
import { canPreviewAttachment } from "mindoodb-app-sdk";

const mode = canPreviewAttachment("slides.pptx", "application/octet-stream");
// Returns "pptx" -- Haven can preview this file

const unsupported = canPreviewAttachment(
  "data.bin",
  "application/octet-stream",
);
// Returns null -- no built-in preview available
```

### Virtual Views

Views let you query documents with categorization, sorting, filtering, and aggregation -- similar to a spreadsheet pivot table. The SDK now exposes a **stateful navigator API** that mirrors the core `VirtualViewNavigator` closely.

There are two ways to open one:

**App-defined multi-database views** -- create a view definition programmatically and immediately open a navigator:

```ts
import { createViewLanguage } from "mindoodb-app-sdk";

const v = createViewLanguage<{ employee: string; hours: number }>();

const navigator = await session.createViewNavigator({
  databaseIds: ["main", "archive"],
  definition: {
    title: "Hours by employee",
    defaultExpand: "collapsed",
    filter: {
      mode: "expression",
      expression: v.gt(v.toNumber(v.field("hours")), v.number(0)),
    },
    columns: [
      {
        name: "employee",
        title: "Employee",
        role: "category",
        expression: v.field("employee"),
        sorting: "ascending",
      },
      {
        name: "hours",
        title: "Hours",
        role: "display",
        expression: v.toNumber(v.field("hours")),
      },
    ],
  },
});

const batch = await navigator.entriesForward({ limit: 100 });
console.log(batch.entries);

await navigator.dispose();
```

Pass `idPrefix` (one prefix or a list) to build the view over a slice of the source databases only, e.g. one chat room: `createViewNavigator({ databaseIds: ["chat"], idPrefix: "m_r3", definition })`. Matching follows the same boundary-aware rule as `documents.query()` (see "Restricting by document id prefix" above). Give each prefix its own `definition.id` (e.g. `room-r3`): Haven persists one index per id, and a different prefix under the same id rebuilds it.

**Haven-configured views** -- open a view that Haven attached to the app registration:

```ts
const viewDefs = ctx.views; // from launch context

const navigator = await session.openViewNavigator(viewDefs[0]!.id, {
  includeCategories: true,
  includeDocuments: true,
  hideEmptyCategories: true,
});

await navigator.gotoFirst();
const current = await navigator.getCurrentEntry();
console.log(current);

await navigator.dispose();
```

#### Common navigator patterns

**Single-step traversal**:

```ts
await navigator.gotoFirst();

do {
  const entry = await navigator.getCurrentEntry();
  if (entry) {
    console.log(entry.kind, entry.categoryPath, entry.columnValues);
  }
} while (await navigator.gotoNext());
```

**Batch reads for UI rendering**:

```ts
const page1 = await navigator.entriesForward({ limit: 50 });
const page2 = page1.nextPosition
  ? await navigator.entriesForward({
      limit: 50,
      startPosition: page1.nextPosition,
    })
  : null;
```

**Category lookup plus child traversal**:

```ts
const category = await navigator.findCategoryEntryByParts(["Ada"]);
if (category) {
  const docs = await navigator.childDocuments(category.key);
  console.log(docs.map((entry) => entry.docId));
}
```

**Key lookup and key-range lookup**:

```ts
const category = await navigator.findCategoryEntryByParts(["Ada"]);
if (category) {
  const exact = await navigator.childDocumentsByKey(
    category.key,
    "2026-04-14",
    true,
  );
  const range = await navigator.childDocumentsBetween(category.key, {
    startKey: "2026-04-01",
    endKey: "2026-04-30",
  });
}
```

**Expansion and selection state**:

```ts
await navigator.expandAll();
await navigator.select("main", "doc-123");

const expansion = await navigator.getExpansionState();
const selection = await navigator.getSelectionState();

await navigator.setExpansionState(expansion);
await navigator.setSelectionState(selection);
```

**Live updates** -- the host keeps the view bound to its source databases' change feeds. Subscribe with `onDidUpdate` and re-read the visible page when it fires; there is no need to poll or call `refresh()`:

```ts
const unsubscribe = navigator.onDidUpdate(({ addedCount, removedCount }) => {
  console.log(`view changed: +${addedCount} / -${removedCount}`);
  void rerenderVisiblePage();
});

// later, when the consuming UI unmounts:
unsubscribe();
```

**A large view the first time** -- Haven makes a view once and then only follows changes. The first time, over many documents, takes a while. Opening waits for the complete view; `onProgress` tells how far it is, and an `AbortSignal` stops it. What is done stays, also after Haven was closed, and the next open goes on from there:

```ts
const stop = new AbortController();
cancelButton.onclick = () => stop.abort();

const navigator = await session.createViewNavigator({
  databaseIds: ["main"],
  definition,
  options: {
    signal: stop.signal, // rejects with an AbortError
    onProgress: ({ phase, processed, total }) => showProgress(phase, processed / total),
  },
});
```

`refresh({ onProgress, signal })` takes the same. Or show what is there at once, and let the rows arrive:

```ts
const navigator = await session.createViewNavigator({ databaseIds: ["main"], definition, options: { asIs: true } });
navigator.onDidUpdate(() => void rerenderVisiblePage());
await rerenderVisiblePage(); // rows may be missing: navigator.isComplete() is false

await navigator.refresh(); // fills it; onDidUpdate fires as rows arrive
// or step by step, about 50 ms each, for as long as the app wants it:
while (!(await navigator.updateView(50)).done);
```

- Until `isComplete()`, rows are missing, and counts, totals and positions change. Mark such a list, and don't take a missing row for a deleted document. A root category that is not there yet has no entries.
- `phase` is `"summary"` (reads the fields of documents), `"fulltext"` (reads their words, for views that search) or `"view"` (makes the rows). `processed` and `total` count the documents of that phase and go on over several calls.
- Navigators of the same view share the work: whoever joins sees the progress of the run under way. A run ends when nobody waits for it any more, or when the app closes.
- A step can take longer than asked: the time is looked at between groups of documents. Each step also ends with a write, so many short steps take longer in all than `refresh()`. Use them when the app has something of its own to do in between.
- On a Haven without this, opening returns the complete view as before, without progress, and `asIs` is ignored. `isComplete()` is then `true`, and `updateView()` does everything in one call. A stopped call rejects at once, but such a Haven finishes the work.

The expression language is fully declarative: apps define filter and column logic through a typed builder API that compiles to JSON-safe expression objects. No app-provided JavaScript runs inside the bridge host.

#### Performance notes

- Navigator views are built **summary-first**: whenever the view definition (filter + column expressions) can be answered from the database's document summary buffer, the host feeds the view from the summary without materializing a single document. Views fall back to the (slower) document path automatically when they need decrypted fields, JS value functions, or fields outside the summary configuration.
- Pass `useFullDocuments: true` in `createViewNavigator` input to force the document path explicitly — the escape hatch for views that deliberately need full document data.
- `goto*()` and `getCurrentEntry()` are lightweight stateful cursor operations. They may still produce many bridge round-trips if you call them for every rendered row.
- `entriesForward()` and `entriesBackward()` exist specifically to reduce those round-trips for UI rendering.
- `refresh()` performs an incremental catch-up on the host-side view (no pipeline rebuild). With `onDidUpdate` in place you rarely need it — the host pushes updates on its own. It completes a view opened `asIs`.
- `session.listDocumentsSinceViewCursor(cursor)` remains available as a **legacy polling/delta-sync path**; prefer `onDidUpdate` pushes and `documents.liveQuery()` for keeping UI current.
- Child/key/range helpers operate on the same host-side navigator session. They do not create a separate query engine.

Available expression helpers:

- **Field access:** `field()`, `value()`, `origin()`
- **Literals and conversion:** `literal()`, `string()`, `number()`, `boolean()`, `toNumber()`, `toString()`, `toBoolean()`
- **Math and comparisons:** `add()`, `sub()`, `mul()`, `div()`, `mod()`, `eq()`, `neq()`, `gt()`, `gte()`, `lt()`, `lte()`
- **Boolean logic:** `and()`, `or()`, `not()`
- **String helpers:** `concat()`, `lower()`, `upper()`, `trim()`, `contains()`, `startsWith()`, `endsWith()`
- **Null/existence:** `coalesce()`, `exists()`, `notExists()`
- **Date/path:** `datePart()`, `pathJoin()`
- **Control flow:** `ifElse()`, `let()` — `ifElse()` accepts multiple condition/value pairs followed by a default, like Domino's `@If`: `v.ifElse(cond1, val1, cond2, val2, default)`
- **Lists:** `union()`, `split()`
- **Folders:** `folders()`, `inFolder()` (see [Folders (filing)](#folders-filing))

The full language guide lives in the `mindoodb-view-language` package. The SDK re-exports `createViewLanguage()` for convenience.

### Folders (filing)

Folders let users file documents into named folders **without changing the documents**: each filed document gets a small sidecar document in a filing database, holding the folders it is in. Moving a document is one small change of that sidecar. So an app can file mail it may only read, keep private folders over shared documents (a personal database as filing database), and put documents of several databases into one folder. One view shows all folders of a design at once, with the folder as a category — counts and unread totals come from the view.

```ts
const db = await session.openDatabase("main");
const filing = db.filing("mail");                       // a filing store in this database

const projects = await filing.createFolder({ name: "Projects" });   // { folderId: "fld_…", name, parentId, role, design }
await filing.createFolder({ name: "Inbox", folderId: "inbox", role: "inbox" }); // fixed id: devices converge
await filing.add(docId, projects.folderId);              // file a document of this database
await filing.add({ databaseId: "crm", docId: dealId }, projects.folderId); // …or of another mapped database
await filing.move(docId, { from: "inbox", to: projects.folderId });       // one small sidecar change
await filing.move(docId, { to: projects.folderId });     // leave every other folder of the store
await filing.remove(docId, projects.folderId);           // without folder ids: out of every folder
await filing.foldersOf(docId);                           // ["fld_…"]
await filing.count(projects.folderId);
const page = await filing.contents(projects.folderId, { limit: 100 }); // { items: [{ databaseId, docId, filedAt }], nextCursor }
await filing.renameFolder(projects.folderId, "Projects 2026");
await filing.deleteFolder(projects.folderId);            // { keepFiling: true } keeps the memberships hidden
await filing.listFolders();
```

- **Capabilities:** filing needs `update` on the filing database; for a document of another database, `read` on that database is enough — the filed document is never written. Reads (`foldersOf`, `contents`, `listFolders` …) need `read`.
- **References:** a plain string is a document id in the filing database; `{ databaseId, docId }` names a document of another database by the app's binding id. Haven stores the physical identity, so references stay valid across devices and tenants. `contents()` reports `databaseId: null` for documents of databases the app has not mapped.
- **Folder ids** are stable (views categorize by them), so renaming a folder changes no row. They must not contain a backslash.
- **Deleted documents** leave their folders after a grace period (default 30 days, so an undelete keeps the folders): documents of the filing database automatically, documents of other databases with `await filing.prune({ databaseIds: ["crm"] })` (returns `{ removed, pending }`, needs `update`). Documents the user cannot read are never removed.

**Views with folders.** Join a filing store with `filingStores` and use `v.folders(name)` (the folder ids of a document — a multi-value category) and `v.inFolder(name, folderId?)` (a filter, AND-combined with the rest):

```ts
const v = createViewLanguage<{ subject: string; receivedAt: string; isRead: boolean; mailboxTags: string }>();

const navigator = await session.createViewNavigator({
  databaseIds: ["main"],
  filingStores: [{ name: "mail", databaseId: "main", store: "mail" }],
  definition: {
    id: "mail-by-folder-v1",
    title: "Mail by folder",
    filter: { mode: "expression", expression: v.and(v.eq(v.field("type"), "message"), v.inFolder("mail")) },
    columns: [
      { name: "folder", role: "category", expression: v.folders("mail"), sorting: "ascending" },
      { name: "receivedAt", role: "sort", expression: v.field("receivedAt"), sorting: "descending" },
      { name: "subject", role: "display", expression: v.field("subject") },
      { name: "unread", role: "total", expression: v.ifElse(v.field("isRead"), 0, 1), totalMode: "sum" },
    ],
  },
  options: { includeDocuments: false },               // just the folders, for counters
});

const { entries } = await navigator.entriesForward({ limit: 500 });
for (const folder of entries) {
  // Category entries carry the totals of total columns, and the document count.
  console.log(folder.categoryValue, folder.columnValues.unread, folder.descendantDocumentCount);
}
```

- Filing changes update the view live (`onDidUpdate`), also when the filing database is not one of the view's `databaseIds`.
- `v.union(a, b, …)` and `v.split(text, separator)` combine folders from different sources, e.g. folders a server sync writes into the document plus own folders: `v.union(v.split(v.field("mailboxTags"), "|"), v.folders("mail"))`.
- A filter `v.inFolder(name, "<folderId>")` (alone or in a top-level `v.and`) reads only that folder's members — a cheap view for one folder with its own columns.
- `documents.query` / `liveQuery` cannot evaluate folder expressions; use a view.

**Several folders as one list.** The open option `rootCategoryPaths` reads several categories of the same view as one list, merged by the view's document sort columns, each document once — e.g. "inbox of all accounts", or folders with the same name merged. Switching which folders are shown only opens another navigator over the same persisted view; nothing is rebuilt:

```ts
const inboxes = await session.createViewNavigator({
  databaseIds: ["main"],
  filingStores: [{ name: "mail", databaseId: "main", store: "mail" }],
  definition: mailByFolder,                            // the same definition (same id) as above
  options: { rootCategoryPaths: [["acc1/inbox"], ["acc2/INBOX"], ["inbox"]] },
});
const first = await inboxes.entriesForward({ limit: 50 });  // documents only, newest first
const next = await inboxes.entriesForward({ startPosition: first.nextPosition!, limit: 50 });
```

In the test helpers (`mindoodb-app-sdk/testing`) filing works in memory with the same semantics, including capability checks, live view updates and `rootCategoryPaths`.

## Drafts: a database in memory

Content the user opens, or an agent builds, without storing it ("open without saving", a file built only to pass it on) needs somewhere to live while the app's editor works on it. `mindoodb-app-sdk/memory` gives the app a database in its own memory: the API of a Haven database (Automerge-backed `update` with text and rich-text patches, attachments, history, queries), but nothing reaches MindooDB or Haven, and it is gone when the app closes or reloads. Saving the draft copies the result into a real database.

```ts
const { createMemoryDatabase } = await import("mindoodb-app-sdk/memory");
const drafts = createMemoryDatabase({ title: "Draft" });
const draft = await drafts.documents.create({ set: { subject: "Letter", body: markdown } });
// …the editor runs on `drafts` like on any database; "Save" creates the document in the real one.
```

Import it lazily: it shares the implementation of the test host's databases and is not small. Tell the user a draft is not stored, and ask before closing one.

## Testing without Haven

You do **not** need a full Haven environment to test apps that use `mindoodb-app-sdk`.

The SDK ships a dedicated `mindoodb-app-sdk/testing` entrypoint with two levels of test helpers:

- **Level 1 -- app tests:** Returns a fake `MindooDBAppSession` and bridge for unit, composable, store, and component tests. No `postMessage` or `MessageChannel` involved. With the optional `mindoodb` peer, `createViewNavigator` evaluates view definitions against seeded documents (same VirtualView engine as Haven).
- **Level 2 -- bridge protocol tests:** A fake host harness that exercises the real `createMindooDBAppBridge()` handshake over `postMessage` and `MessageChannel`. Useful for integration-style tests.

Use Level 1 when you are testing app behavior. Use Level 2 when you want to validate the bridge transport itself.

See [`TESTING.md`](./TESTING.md) for setup instructions and Vitest examples.

## Deployment

MindooDB Apps are standard web applications -- deploy them anywhere you can serve static files.

**Cloudflare Pages / Workers** is one of the easiest options. The [example app](https://github.com/klehmann/mindoodb-app-example) is deployed this way at https://app-example.mindoodb.com using a simple `wrangler.jsonc` configuration:

```bash
pnpm build
wrangler deploy
```

Other static hosting options work just as well: Netlify, Vercel, any web server serving your `dist/` folder.

### Sharing an app by its URL

Anyone who opens your app's address directly — not from inside Haven — has no host to talk to. Instead of letting the bridge handshake time out into an error, branch on `isLaunchedByHaven()` before mounting and show a landing page:

```ts
import { isLaunchedByHaven, renderHavenAppLandingPage } from "mindoodb-app-sdk";

if (isLaunchedByHaven()) {
  createApp(App).mount("#app");
} else {
  void renderHavenAppLandingPage();
}
```

Haven puts `mindoodbAppLaunchId` into every launch URL, so the check is synchronous. `renderHavenAppLandingPage()` reads `haven-app.json` from the same origin and shows the app's name, summary, description and screenshots (a click opens a full-screen gallery with captions: arrow keys or swipe to step through, Escape to close), plus a button to `https://haven.mindoodb.com/?app=<your app URL>` (pass `havenUrl` for another Haven instance). Haven then walks a new user through setup with your app installed at the end, or offers an existing user to add it. The page speaks Haven's languages (en, de, es, fr, it, nb, nl, pl) by `navigator.language` — `no`/`nn` read Bokmål, others English — and takes the listing texts for the same locale; pass `locale` to override.

What the page shows comes from the optional `listing` in `haven-app.json`. Haven's setup wizard shows the same fields:

```json
{
  "publicUrl": "https://trips.example.com/",
  "listing": {
    "summary": { "en": "Plan trips together.", "de": "Reisen gemeinsam planen." },
    "description": { "en": "First paragraph.\n\nSecond paragraph." },
    "descriptionMarkdown": { "en": "**Plan** together.\n\n- Shared board\n- [Website](https://trips.example.com)" },
    "icon": "listing/icon.png",
    "screenshots": [{ "file": "listing/01-board.webp", "caption": { "en": "The trip board" } }],
    "shareImage": "listing/share.png",
    "publisher": { "name": "Mindoo GmbH", "url": "https://mindoo.de" }
  }
}
```

Texts are a string or a per-locale map with an `en` fallback. Image paths are relative to the app origin or absolute `https:` URLs. The listing is display-only and grants nothing.

Opening the app URL directly also puts share tags into `index.html` (Open Graph tags plus `twitter:card`), so Messages, Slack, X and others show a preview when the address is shared. With `listing.shareImage` (a 1200×630 PNG or JPEG) the preview is a large card with that image; without it a small `summary` card with the app icon. The SDK draws the share image for you from the icon, the app name and the first listing screenshot, and records it in `haven-app.json`:

```bash
npx -p playwright@1 -p mindoodb-app-sdk mindoodb-share-image          # in the app folder
npx -p playwright@1 -p mindoodb-app-sdk mindoodb-share-image --screenshot 2   # another screenshot, 0 = none
```

It writes `public/listing/share.png` and sets `"shareImage": "listing/share.png"`. The image holds only the app name and "MindooDB Haven", so one image fits every language; run it again when the icon or the screenshots change. A production build takes the absolute URL from `publicUrl` in `haven-app.json`. `vite dev` uses the dev server's own origin instead, so `http://127.0.0.1:<port>/` previews against itself. Crawlers do not run the landing page's JavaScript, which is why the tags are in the HTML file.

`description` is plain text. `descriptionMarkdown` is the same text with formatting, in a small Markdown subset: paragraphs, headings, bullet and numbered lists, `**bold**`, `_italic_`, `` `code` ``, `[text](https://…)`, `[text](mailto:…)` and bare `https://…` links. Links to any other scheme render as plain text. Readers that know `descriptionMarkdown` show it instead of `description`; older Haven versions ignore it, so set both if they matter. `listingMarkdownToPlainText()` derives the plain version. A publisher `url` (`https:` only) turns the publisher name into a link.

For automated and manual tests use a separate test URL that frames the app with a mock host instead — see "Browser test host" in [`TESTING.md`](./TESTING.md). End users never see that page, and they never see mock data.

### Haven-hosted bundles

Instead of Haven loading your app from your server on every launch, you can hand Haven the build itself. Haven stores it in its own cache and serves it from a service worker on an opaque origin, so the app loads offline and runs in a stricter sandbox than an external URL gets.

You can upload a build directory by hand, but the useful form is to publish a **bundle manifest** next to your app and let Haven fetch and update it. Add the plugin to your Vite config:

```ts
import { havenBundle } from "mindoodb-app-sdk/vite";

export default defineConfig({
  // Haven serves the bundle under a path it picks, so assets must be relative.
  base: "./",
  plugins: [havenBundle()],
});
```

After `vite build`, `dist/` additionally contains `haven-bundle.json` (app id, version, a SHA-256 for every file, and one for the bundle as a whole) and `haven-bundle.zip` (all of it in one archive). The app's own service worker files are left out — Haven serves the bundle and a second service worker would only fight it for the scope. The user pastes the app origin into Haven's application settings (the same URL as for external hosting); Haven fetches `/haven-bundle.json` from there, downloads the archive, rejects it unless every hash matches the manifest, and installs it.

Haven then owns updates. It re-reads the manifest before launches and on a slow background timer, and installs a new version when the `contentHash` changes — which means an app in hosted mode should **not** run its own update logic:

```ts
import { isHostedBundleRuntime } from "mindoodb-app-sdk";

if (!isHostedBundleRuntime()) {
  registerServiceWorker();
}
```

Serving the manifest and archive to Haven needs CORS, since Haven is on a different origin than your app:

```
/haven-bundle.json
  Access-Control-Allow-Origin: *
  Cache-Control: no-cache

/haven-bundle.zip
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=300
```

The manifest must not be cached — it is the signal that a new version exists. The archive can be, because the manifest pins it by hash.

#### Storage in hosted mode

An opaque origin has no storage: touching `localStorage` throws a `SecurityError`. The host keeps a small amount of key/value state for the app instead, reachable at `session.storage`:

```ts
await session.storage.set("my-app.theme", "dark");
const theme = await session.storage.get("my-app.theme");
```

That is asynchronous, and most existing app code reads preferences synchronously during render. For those, install a shim before the app boots. It replaces the global `localStorage` with one hydrated from the host, serves reads from memory, and writes keys under the given prefixes back to the host in the background:

```ts
// entry point, before importing the app
await installHavenStorageShim({ persistPrefixes: ["my-app-"] });
await import("./main");
```

Outside hosted mode this does nothing and the real `localStorage` stays in place. Keys outside `persistPrefixes` still work but live only for the session — a deliberate choice, since the budget is meant for preferences.

Two things are worth knowing when you use it. Writes are coalesced, so a value written on every `pointermove` costs one message rather than sixty per second; still, prefer committing such a value once when the interaction ends. And the budget is finite (256 KB per installed app, 64 KB per value), so `setItem` can throw `QuotaExceededError` just as it can in a browser. Anything larger than a preference belongs in a database.

Haven asks the app to flush pending writes before it tears the iframe down, so a preference set immediately before closing is not lost. The shim answers that on its own.

## Local development workflow

For interactive development with the full Haven host bridge:

1. Run Haven locally.
2. Run your app on its own dev server (e.g. `pnpm dev` with Vite).
3. Register the dev server URL in Haven's Application settings.
4. Map databases and optionally views to the app.
5. Launch from Haven -- you get hot reload, real bridge communication, and live theme/viewport events.

This is separate from the automated testing workflow above. Running Haven is useful for interactive development but not required for Level 1 or Level 2 tests.

## API reference

### MindooDBAppBridge

| Method              | Returns                       |
| ------------------- | ----------------------------- |
| `connect(options?)` | `Promise<MindooDBAppSession>` |

Connect options: `launchId?`, `targetOrigin?`, `connectTimeoutMs?`.

### MindooDBAppSession

| Method                                | Returns                              |
| ------------------------------------- | ------------------------------------ |
| `getLaunchContext()`                  | `Promise<MindooDBAppLaunchContext>`  |
| `listDatabases()`                     | `Promise<MindooDBAppDatabaseInfo[]>` |
| `openDatabase(databaseId, options?)`  | `Promise<MindooDBAppDatabase>` — `{ timeTravelDate }` opens a read-only snapshot |
| `createViewNavigator(input)`          | `Promise<MindooDBAppViewNavigator>`  |
| `openViewNavigator(viewId, options?)` | `Promise<MindooDBAppViewNavigator>`  |
| `openSealedChannel(input)`            | `Promise<MindooDBAppSealedChannelOpenResult>` |
| `sealedChannelRequest(input)`         | `Promise<T>`                         |
| `closeSealedChannel(channelId)`       | `Promise<void>`                      |
| `getMediaGateway()`                   | `Promise<MindooDBAppMediaGateway \| null>` — the tenant's media gateway for calls |
| `getEventGateway()`                   | `Promise<MindooDBAppEventGateway \| null>` — the tenant's event and booking gateway, its website addresses and (optional) its directory user `gatewayUsername` |
| `getDevice()`                         | `Promise<MindooDBAppDeviceInfo \| null>` |
| `accounts.list()`                     | `Promise<MindooDBAppAccountSummary[]>` |
| `accounts.request(input)`             | `Promise<MindooDBAppAccountRequestResult>` |
| `accounts.release(accountId)`         | `Promise<void>`                      |
| `accounts.jmapSession(accountId)`     | `Promise<MindooDBAppJmapSession>`    |
| `accounts.jmap(accountId, request)`   | `Promise<MindooDBAppJmapResponse>`   |
| `accounts.uploadBlob(accountId, input)` | `Promise<{ blobId; type; size }>`  |
| `accounts.downloadBlob(accountId, input)` | `Promise<{ name; type; data }>`  |
| `menus.show(input)`                   | `Promise<MindooDBAppShowMenuResult>` |
| `menus.hide()`                        | `Promise<void>`                      |
| `requestHostFocus()`                  | `Promise<void>`                      |
| `hasHostFocus()`                      | `Promise<boolean>`                   |
| `onHostFocusChange(listener)`         | `() => void` (unsubscribe)           |
| `notify(input)`                       | `Promise<{ id: string }>`            |
| `pdf.sign(input)`                     | `Promise<MindooDBAppPdfSignResult>`  |
| `files.share(files, options?)`        | `Promise<MindooDBAppFilesShareResult>` |
| `files.print(file)`                    | `Promise<MindooDBAppFilesPrintResult>` |
| `localFiles.state()`                  | `Promise<MindooDBAppLocalFilesState>` |
| `localFiles.estimate()`               | `Promise<{ used; available }>`       |
| `localFiles.create(name, { size, backup? })` | `Promise<MindooDBAppLocalFileWriter>` (`write(data, at)`, `close()`, `abort()`) |
| `localFiles.open(name)`               | `Promise<MindooDBAppLocalFileReader>` (`read(offset, length)`, `readMany(ranges)`, `close()`) |
| `localFiles.stat(name)` / `list(prefix?)` / `remove(name)` | `Promise<MindooDBAppLocalFileInfo \| null>` / `Promise<MindooDBAppLocalFileInfo[]>` / `Promise<void>` |
| `agent?.registerTools(tools)`         | `Promise<MindooDBAppAgentRegistration>` |
| `agent?.setContext(context)`          | `Promise<void>`                      |
| `agent?.provideFile(data, options)`   | `Promise<{ fileRef: string; size: number }>` |
| `agent?.takeFile(fileRef)`            | `Promise<File>`                      |
| `agent?.provideImage(data, options)`  | `Promise<MindooDBAppAgentImage>`     |
| `drag.setProfile(profile)`            | `Promise<void>`                      |
| `drag.start(input)`                   | `Promise<MindooDBAppDragStartResult>` |
| `drag.cancel()`                       | `Promise<void>`                      |
| `drag.reportPointer({ x, y })`        | `Promise<void>`                      |
| `drag.release({ x, y })`              | `Promise<void>`                      |
| `drag.bindSource(el, options)`        | `() => void` (unbind)                |
| `storage`                             | `MindooDBAppStorageApi`              |
| `onThemeChange(listener)`             | `() => void` (unsubscribe)           |
| `onViewportChange(listener)`          | `() => void` (unsubscribe)           |
| `setEdgeToEdge(enabled)`              | `Promise<boolean>`                   |
| `onLocaleChange(listener)`            | `() => void` (unsubscribe)           |
| `onBeforeClose(listener)`             | `() => void` (unsubscribe)           |
| `onDocumentsReverted(listener)`       | `() => void` (unsubscribe), see [Changes the user takes back](#changes-the-user-takes-back) |
| `disconnect()`                        | `Promise<void>`                      |

### MindooDBAppStorageApi

Host-kept key/value state, the only durable storage a hosted app has. See [Storage in hosted mode](#storage-in-hosted-mode).

| Method                | Returns                             |
| --------------------- | ----------------------------------- |
| `snapshot(options?)`  | `Promise<Record<string, string>>`   |
| `get(key)`            | `Promise<string \| null>`           |
| `set(key, value)`     | `Promise<void>`                     |
| `remove(key)`         | `Promise<void>`                     |
| `keys(options?)`      | `Promise<string[]>`                 |
| `clear(options?)`     | `Promise<void>`                     |

### MindooDBAppDatabase

| Property / Method            | Returns                                        |
| ---------------------------- | ---------------------------------------------- |
| `info()`                     | `Promise<MindooDBAppDatabaseInfo>`             |
| `documents`                  | `MindooDBAppDocumentApi`                       |
| `attachments`                | `MindooDBAppAttachmentApi`                     |
| `getFulltextSetup()`         | `Promise<MindooDBAppFulltextSetup \| null>`    |
| `setFulltextSetup(config)`   | `Promise<void>`                                |
| `getSummarySetup()`          | `Promise<MindooDBAppSummarySetup \| null>`     |
| `setSummarySetup(config)`    | `Promise<void>`                                |
| `filing(store)`              | `MindooDBAppFilingApi` (folders, see above)    |

### MindooDBAppDocumentApi

| Method                             | Returns                                      |
| ---------------------------------- | -------------------------------------------- |
| `query<TIncludes>(query?)`         | `Promise<MindooDBAppQueryResult<TIncludes>>` |
| `liveQuery<TIncludes>(query, onResult)` | `Promise<MindooDBAppLiveQuerySubscription>` |
| `list(query?)`                     | `Promise<MindooDBAppDocumentListResult>`     |
| `listInaccessible(query?)`         | `Promise<MindooDBAppInaccessibleDocumentListResult>` |
| `get(docId)`                       | `Promise<MindooDBAppDocument \| null>`       |
| `getRichText(docId, path, opts?)`  | `Promise<MindooDBAppRichTextSnapshot>`       |
| `getAutomergeSnapshot(docId, opts?)` | `Promise<MindooDBAppAutomergeSnapshot>`   |
| `applyAutomergeChanges(docId, patch)` | `Promise<MindooDBAppAutomergePatchResult>` |
| `create(input)`                    | `Promise<MindooDBAppDocument>`               |
| `update(docId, patch)`             | `Promise<MindooDBAppDocument>`               |
| `addRecipients(docId, recipients, options?)` | `Promise<MindooDBAppDocument>`     |
| `revealHistory(docId, recipients)` | `Promise<MindooDBAppDocument>`               |
| `removeRecipients(docId, recipients)` | `Promise<MindooDBAppDocument>`            |
| `setRecipients(docId, recipients)` | `Promise<MindooDBAppDocument>`               |
| `createDepositKey?(groupDocId)`    | `Promise<MindooDBAppDepositKey>`             |
| `listDepositKeys?(groupDocId?)`    | `Promise<MindooDBAppDepositKey[]>`           |
| `delete(docId)`                    | `Promise<{ ok: true }>`                      |
| `undelete(docId)`                  | `Promise<{ ok: true }>`                      |
| `undeleteMany(docIds)`             | `Promise<{ changed: string[]; skipped: string[] }>` |
| `requestPurge(docIds)`             | `Promise<{ ok: true; requestId: string }>`   |
| `getDefaultCreateKeyId()`          | `Promise<string>`                            |
| `listCreateKeys()`                 | `Promise<MindooDBAppCreateKeyInfo[]>`        |
| `listHistory(docId)`               | `Promise<MindooDBAppDocumentHistoryEntry[]>` |
| `getAtTimestamp(docId, timestamp)` | `Promise<MindooDBAppHistoricalDocument>`     |
| `getAtRevision(docId, revisionId, opts?)` | `Promise<MindooDBAppHistoricalDocument>` |
| `getAtHeads(docId, headIds)`       | `Promise<MindooDBAppHistoricalDocument>`     |
| `getAtVersion(docId, version)`     | `Promise<MindooDBAppHistoricalDocument>`     |
| `compareVersions(docId, a, b?)`    | `Promise<MindooDBAppVersionRelation>`        |
| `changesSince(docId, version, opts?)` | `Promise<MindooDBAppVersionChanges>`      |

`getAutomergeSnapshot` and `applyAutomergeChanges` are **discouraged** escape-hatch APIs for binary Automerge sync. Prefer `set`/`unset` and JSON patches (`text`, `richText`, `json`) instead. See [Automerge binary sync (advanced)](#automerge-binary-sync-advanced).

`list(query?)` accepts the changefeed query options documented above. The `cursor` value is an opaque checkpoint string managed by Haven and should be stored and passed back unchanged.

`listInaccessible(query?)` returns documents that exist locally but the current user cannot decrypt (not a recipient, or missing the document key). Those ids never appear in `list` / `get`. Each row is unsigned store metadata only (`id`, `createdAt`, `decryptionKeyId`, optional `authorLabel`) — the app does not get CAS access. Use it to distinguish an empty database from one sealed to someone else. For documents the user *can* open, the same key id is on `documents.get` and on each `listHistory` entry; `documents.list` rows do not carry it.

For `create(input)`, use `MindooDBAppCreateDocumentInput` with shape `{ set: Record<string, unknown>; decryptionKeyId?: string; recipients?: string[]; recipientOptions?: { includeSelf?: boolean }; id?: string }`. Omit both `decryptionKeyId` and `recipients` to use the database default shared key (`getDefaultCreateKeyId()` / `listCreateKeys()`). Pass `recipients` to encrypt the document for specific directory users (the launching user is included unless `recipientOptions.includeSelf` is `false`). Use `includeSelf: false` to write initial `set` values and hand the document to someone else — empty `recipients` with `includeSelf: false` is rejected. Changing that list later is `addRecipients` / `removeRecipients` / `setRecipients` — do not write `_encryptFor` via `update`. The optional `id` lets the app pick the document id instead of letting MindooDB generate an ObjectId; when provided it must match `/^[a-z][a-z0-9_]*$/` (lowercase only, since ids become on-disk filenames) and existing live documents with that id are returned as-is (idempotent create-if-missing). If an existing custom-id document is deleted, `create({ id })` undeletes it and preserves the previous document body. Documents created with the same custom id on different replicas converge correctly when synced.

`delete(docId)` writes a lifecycle tombstone; it does not erase the document body from the append-only history. Use `undelete(docId)` to make the latest document state live again. If you want to record a deletion reason, first call `update(docId, { set: { intendedDeletionReason: "..." } })`, then call `delete(docId)`.

For `update(docId, patch)`, use `MindooDBAppUpdateDocumentInput`:

```ts
interface MindooDBAppUpdateDocumentInput {
  set?: Record<string, unknown>; // shallow assign top-level fields
  unset?: string[]; // remove top-level fields entirely
  json?: MindooDBAppJsonPatch; // granular structured edits at JSON paths
  text?: MindooDBAppTextPatch[]; // granular collaborative text edits
  richText?: MindooDBAppRichTextPatch[]; // collaborative rich-text span snapshots
}
```

`set` and `unset` apply to top-level fields only. `json`, `text`, and `richText` patches operate at any JSON path inside `document.data` and are merged on the Haven side using the document's Automerge heads. See [Granular JSON edits](#granular-json-edits), [Collaborative text editing](#collaborative-text-editing), and [Collaborative rich-text editing](#collaborative-rich-text-editing).

### MindooDBAppAttachmentApi

| Method                                                   | Returns                                        |
| -------------------------------------------------------- | ---------------------------------------------- |
| `list(docId, options?)`                                  | `Promise<MindooDBAppAttachmentInfo[]>`         |
| `remove(docId, attachmentName)`                          | `Promise<{ ok: true }>`                        |
| `openReadStream(docId, attachmentName, options?)`        | `Promise<MindooDBAppReadableAttachmentStream>` |
| `openWriteStream(docId, attachmentName, contentType?)`   | `Promise<MindooDBAppWritableAttachmentStream>` |
| `scan(docId, options?)`                                  | `Promise<MindooDBAppScanAttachmentResult>`     |
| `preparePreviewSession(docId, attachmentName, options?)` | `Promise<MindooDBAppAttachmentPreviewSession>` |
| `openPreview(docId, attachmentName, options?)`           | `Promise<{ ok: true }>`                        |
| `pin(docId, attachmentName?)`                            | `Promise<MindooDBAppAttachmentPinResult>`      |
| `unpin(docId, attachmentName?)`                          | `Promise<{ ok: true }>`                        |
| `availability(refs)`                                     | `Promise<MindooDBAppAttachmentAvailability[]>` |
| `listPins()`                                             | `Promise<MindooDBAppAttachmentPin[]>`          |
| `onAvailabilityChange(listener)`                         | `Promise<{ dispose(): Promise<void> }>`        |

`options` accepts `{ timestamp?: number; revisionId?: string }` for read-only historical attachment access. Mutation methods (`openWriteStream`, `remove`) always target the current document.

### MindooDBAppViewNavigator

| Method                                                     | Returns                                           |
| ---------------------------------------------------------- | ------------------------------------------------- |
| `getDefinition()`                                          | `Promise<MindooDBAppViewDefinition>`              |
| `refresh(options?)`                                        | `Promise<string \| null>` (new view cursor)       |
| `updateView(milliseconds?)`                                | `Promise<MindooDBAppViewUpdate>`                  |
| `isComplete()`                                             | `boolean`                                         |
| `onDidUpdate(listener)`                                    | `() => void` (unsubscribe)                        |
| `getViewCursor()`                                          | `Promise<string \| null>`                         |
| `getCurrentEntry()`                                        | `Promise<MindooDBAppViewEntry \| null>`           |
| `gotoFirst()` / `gotoLast()`                               | `Promise<boolean>`                                |
| `gotoNext()` / `gotoPrev()`                                | `Promise<boolean>`                                |
| `gotoNextSibling()` / `gotoPrevSibling()`                  | `Promise<boolean>`                                |
| `gotoParent()`                                             | `Promise<boolean>`                                |
| `gotoFirstChild()` / `gotoLastChild()`                     | `Promise<boolean>`                                |
| `gotoPos(position)`                                        | `Promise<boolean>`                                |
| `getPos(position)`                                         | `Promise<MindooDBAppViewEntry \| null>`           |
| `findCategoryEntryByParts(parts)`                          | `Promise<MindooDBAppViewEntry \| null>`           |
| `entriesForward(options?)`                                 | `Promise<MindooDBAppViewNavigatorPageResult>`     |
| `entriesBackward(options?)`                                | `Promise<MindooDBAppViewNavigatorPageResult>`     |
| `gotoNextSelected()` / `gotoPrevSelected()`                | `Promise<boolean>`                                |
| `select(origin, docId, selectParentCategories?)`           | `Promise<void>`                                   |
| `deselect(origin, docId)`                                  | `Promise<void>`                                   |
| `selectAllEntries()` / `deselectAllEntries()`              | `Promise<void>`                                   |
| `isSelected(origin, docId)`                                | `Promise<boolean>`                                |
| `getSelectionState()`                                      | `Promise<MindooDBAppViewNavigatorSelectionState>` |
| `setSelectionState(state)`                                 | `Promise<void>`                                   |
| `expand(origin, docId)` / `collapse(origin, docId)`        | `Promise<void>`                                   |
| `expandAll()` / `collapseAll()`                            | `Promise<void>`                                   |
| `expandToLevel(level)`                                     | `Promise<void>`                                   |
| `isExpanded(entryKey)`                                     | `Promise<boolean>`                                |
| `getExpansionState()`                                      | `Promise<MindooDBAppViewNavigatorExpansionState>` |
| `setExpansionState(state)`                                 | `Promise<void>`                                   |
| `childEntries(entryKey, descending?)`                      | `Promise<MindooDBAppViewEntry[]>`                 |
| `childCategories(entryKey, descending?)`                   | `Promise<MindooDBAppViewEntry[]>`                 |
| `childDocuments(entryKey, descending?)`                    | `Promise<MindooDBAppViewEntry[]>`                 |
| `childCategoriesByKey(entryKey, key, exact?, descending?)` | `Promise<MindooDBAppViewEntry[]>`                 |
| `childDocumentsByKey(entryKey, key, exact?, descending?)`  | `Promise<MindooDBAppViewEntry[]>`                 |
| `childCategoriesBetween(entryKey, range)`                  | `Promise<MindooDBAppViewEntry[]>`                 |
| `childDocumentsBetween(entryKey, range)`                   | `Promise<MindooDBAppViewEntry[]>`                 |
| `getSortedDocIds(descending?)`                             | `Promise<MindooDBAppScopedDocId[]>`               |
| `getSortedDocIdsScoped(entryKey, descending?)`             | `Promise<MindooDBAppScopedDocId[]>`               |
| `dispose()`                                                | `Promise<void>`                                   |

### Exported functions

| Function                                   | Description                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `createMindooDBAppBridge()`                | Create the bridge object used to connect to Haven                                           |
| `createMindooDBTextBuffer(options)`        | Create an editor-friendly buffer for granular collaborative text edits on a document field  |
| `createMindooDBRichTextHandle(options)`    | Create an editor-friendly handle for collaborative rich-text span snapshots on a document field |
| `canPreviewAttachment(fileName, mimeType)` | Check if Haven can preview a file (returns mode or `null`)                                  |
| `captureDocumentVersion(document)`         | Version, content, content hash and key of a document state, e.g. for an approval            |
| `documentContentHash(data)`                | SHA-256 over canonical JSON of document fields                                              |
| `verifyCapturedVersion(documents, captured)` | Whether a stored copy still matches the state its version names                           |
| `describeAttachmentAvailability(row, storage, locale)` | Icon, tooltip, progress and pin action for an attachment-list row, in Haven's languages |
| `createViewLanguage<T>()`                  | Create a typed expression builder for view definitions                                      |
| `abbreviateCanonicalName(value)`           | Convert a canonical Notes-style name like `cn=Jane/ou=Dev/o=Mindoo` to `Jane/Dev/Mindoo`    |
| `expandAbbreviatedName(value)`             | Convert an abbreviated Notes-style name like `Jane/Dev/Mindoo` to `cn=Jane/ou=Dev/o=Mindoo` |
| `isHostedBundleRuntime(search?)`           | Whether Haven is serving this app as a hosted bundle rather than from its own URL           |
| `installHavenStorageShim(options?)`        | Replace `localStorage` with a host-backed shim in hosted mode; a no-op everywhere else      |

The Vite plugin lives behind its own entrypoint:

| Function                | Import from               | Description                                              |
| ----------------------- | ------------------------- | -------------------------------------------------------- |
| `havenBundle(options?)` | `mindoodb-app-sdk/vite`   | Emit `haven-bundle.json` and `haven-bundle.zip` on build |

## Permissions and mappings

Apps never choose arbitrary database targets. Haven decides:

- which databases are visible to the app
- what capabilities each database has (`read`, `create`, `update`, `delete`, `history`, `attachments`, `views`)
- how each logical database maps to a concrete tenant and database target

Your app should always adapt to what Haven grants instead of assuming a fixed environment.

## When not to use this SDK

`mindoodb-app-sdk` is for web apps that integrate with the Haven host bridge.

If you are embedding generic third-party web content that does not speak the MindooDB bridge protocol, use a general iframe integration instead of this SDK.

## Current limitations

- The bridge expects a browser environment with `window`, `postMessage`, and `MessagePort`.
- Viewport updates are host-driven and only available when the app is launched by Haven.
- Your app is responsible for its own UI layout and responsive behavior after receiving host theme and viewport updates.
