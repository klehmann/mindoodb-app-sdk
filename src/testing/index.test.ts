import * as Automerge from "@automerge/automerge";
import { afterEach, describe, expect, it } from "vitest";

import { createMindooDBAppBridge } from "../client/createMindooDBAppBridge";
import { eventSiteOrigin } from "../eventGateway";
import { createMindooDBRichTextHandle } from "../richTextHandle";
import { createMindooDBTextBuffer } from "../textBuffer";
import {
  createFakeBridgeHost,
  createMockMindooDBAppBridge,
  createMockMindooDBAppSession,
} from "./index";
import type {
  MindooDBAppQueryResult,
  MindooDBAppQueryRow,
  MindooDBAppResolvedViewDefinition,
  MindooDBAppViewNavigator,
  MindooDBAppCapability,
  MindooDBAppDocumentQuery,
} from "../types";
import { MindooDBAppValue } from "../values";
import { distanceBetween } from "../geo";
import { decodeMindooDBVector, encodeMindooDBVector } from "../vectors";

describe("mindoodb-app-sdk/testing", () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  it("creates a mock bridge and session for simple app tests", async () => {
    const mock = createMockMindooDBAppBridge({
      launchContext: {
        appId: "timerecords",
        launchParameters: {
          decryptionKeyId: "payroll",
        },
      },
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    await expect(session.getLaunchContext()).resolves.toMatchObject({
      appId: "timerecords",
      licensedProducts: [],
      launchParameters: {
        decryptionKeyId: "payroll",
      },
    });
    await expect(session.listDatabases()).resolves.toEqual([{
      id: "main",
      title: "Main",
      capabilities: ["read", "create"],
    }]);
  });

  it("delivers the host locale and pushes locale changes to subscribers", async () => {
    const mock = createMockMindooDBAppBridge({
      launchContext: {
        appId: "lehrerpult",
        locale: "de",
      },
    });

    const session = await mock.bridge.connect();
    await expect(session.getLaunchContext()).resolves.toMatchObject({
      locale: "de",
    });

    const localeChanges: string[] = [];
    const unsubscribe = session.onLocaleChange((locale) => {
      localeChanges.push(locale);
    });

    mock.emitLocaleChange("en");
    mock.emitLocaleChange("fr");
    expect(localeChanges).toEqual(["en", "fr"]);
    await expect(session.getLaunchContext()).resolves.toMatchObject({
      locale: "fr",
    });

    unsubscribe();
    mock.emitLocaleChange("de");
    expect(localeChanges).toEqual(["en", "fr"]);
  });

  it("answers getEventGateway with the configured gateway, and null without one", async () => {
    const gateway = {
      gatewayUrl: "https://eventgw1.example.com",
      eventsUrl: eventSiteOrigin("events", "acme", "eventgw1.example.com"),
      bookingUrl: "https://booking.acme.org",
      siteBaseHost: "eventgw1.example.com",
      tenantId: "acme",
    };
    const mock = createFakeBridgeHost({ eventGateway: gateway });
    mock.install();
    const session = await createMindooDBAppBridge().connect();
    await expect(session.getEventGateway()).resolves.toEqual({ ...gateway, eventsUrl: "https://e-acme.eventgw1.example.com" });
    expect(mock.requests.some((request) => request.method === "session.getEventGateway")).toBe(true);
    mock.dispose();

    const none = createFakeBridgeHost();
    none.install();
    const bare = await createMindooDBAppBridge().connect();
    await expect(bare.getEventGateway()).resolves.toBeNull();
    none.dispose();
  });

  it("passes the gateway's directory user (gatewayUsername) through, and leaves it out when unset", async () => {
    const gateway = {
      gatewayUrl: "https://eventgw1.example.com",
      eventsUrl: "https://e-acme.eventgw1.example.com",
      bookingUrl: null,
      gatewayUsername: "CN=events-gateway/O=acme",
      tenantId: "acme",
    };
    const mock = createFakeBridgeHost({ eventGateway: gateway });
    mock.install();
    const session = await createMindooDBAppBridge().connect();
    const answer = await session.getEventGateway();
    expect(answer?.gatewayUsername).toBe("CN=events-gateway/O=acme");
    expect(answer).toEqual(gateway);
    mock.dispose();

    const { gatewayUsername: _unused, ...withoutUser } = gateway;
    const older = createFakeBridgeHost({ eventGateway: withoutUser });
    older.install();
    const olderSession = await createMindooDBAppBridge().connect();
    const olderAnswer = await olderSession.getEventGateway();
    expect(olderAnswer).not.toHaveProperty("gatewayUsername");
    older.dispose();

    // The in-process mock session answers the same.
    const inProcess = await createMockMindooDBAppSession({ eventGateway: gateway }).bridge.connect();
    await expect(inProcess.getEventGateway()).resolves.toEqual(gateway);
  });

  it("answers getMediaGateway with the configured gateway, and null without one", async () => {
    const gateway = {
      gatewayUrl: "https://calls.example.com",
      mediaUrls: ["wss://media.example.com"],
      source: "tenant" as const,
    };
    const mock = createFakeBridgeHost({ mediaGateway: gateway });
    mock.install();
    const session = await createMindooDBAppBridge().connect();
    await expect(session.getMediaGateway()).resolves.toEqual(gateway);
    expect(mock.requests.some((request) => request.method === "session.getMediaGateway")).toBe(true);
    mock.dispose();

    const none = createFakeBridgeHost();
    none.install();
    const bare = await createMindooDBAppBridge().connect();
    await expect(bare.getMediaGateway()).resolves.toBeNull();
    none.dispose();
  });

  it("exposes licensed products from mock sessions and fake hosts", async () => {
    const mock = createFakeBridgeHost({
      launchContext: {
        licensedProducts: ["Haven Enterprise", "Custom Product"],
      },
    });

    mock.install();
    const session = await createMindooDBAppBridge().connect();

    await expect(session.getLicensedProducts()).resolves.toEqual(["Haven Enterprise", "Custom Product"]);
    expect(mock.requests.some((request) => request.method === "session.getLicensedProducts")).toBe(true);
    mock.dispose();
  });

  it("records the Haven views the app opens", async () => {
    const mock = createFakeBridgeHost();
    mock.install();
    const session = await createMindooDBAppBridge().connect();
    await session.openHavenView("sync");
    expect(mock.openedHavenViews).toEqual(["sync"]);
    expect((await session.getLaunchContext()).hostProfile).toEqual({ id: "" });
  });

  it("declines proposeApp by default and records what was asked", async () => {
    const mock = createFakeBridgeHost();
    mock.install();
    const session = await createMindooDBAppBridge().connect();

    // The real host needs a human to approve, so an unconfigured test sees the
    // answer it would get if nobody did.
    await expect(session.proposeApp({ url: "https://new-app.example.com" })).resolves.toEqual({
      ok: false,
      reason: "declined",
    });
    expect(mock.proposedApps).toEqual([{ url: "https://new-app.example.com" }]);
    mock.dispose();
  });

  it("tells the status of a declared key and sets it up only where the test says", async () => {
    const mock = createFakeBridgeHost();
    mock.install();
    const session = await createMindooDBAppBridge().connect();
    await expect(session.keys.status("evgw_events")).resolves.toEqual({ status: "held", shared: true });
    await expect(session.keys.create("evgw_events")).resolves.toEqual({ status: "held", shared: true, done: false });
    expect(mock.keyCalls).toEqual([{ method: "status", keyId: "evgw_events" }, { method: "create", keyId: "evgw_events" }]);
    mock.dispose();

    const admin = createFakeBridgeHost({
      keyStatus: () => ({ status: "createAsAdmin", admin: "CN=Admin/O=Acme" }),
      createKey: () => ({ status: "held", shared: true, done: true }),
    });
    admin.install();
    const again = await createMindooDBAppBridge().connect();
    await expect(again.keys.status("bkgw_booking")).resolves.toEqual({ status: "createAsAdmin", admin: "CN=Admin/O=Acme" });
    await expect(again.keys.create("bkgw_booking")).resolves.toEqual({ status: "held", shared: true, done: true });
    admin.dispose();
  });

  it("opens Haven's settings: opened by default, else what the test says", async () => {
    const mock = createFakeBridgeHost();
    mock.install();
    const session = await createMindooDBAppBridge().connect();
    await expect(session.openSettings({ target: "eventGateway" })).resolves.toEqual({ status: "opened" });
    await expect(session.openSettings({ target: "keyDistribution", keyId: "evgw_events" })).resolves.toEqual({ status: "opened" });
    expect(mock.openedSettings).toEqual([{ target: "eventGateway" }, { target: "keyDistribution", keyId: "evgw_events" }]);
    mock.dispose();

    const member = createFakeBridgeHost({ openSettings: () => ({ status: "notAdmin", admin: "cn=Administrator/o=Acme" }) });
    member.install();
    const again = await createMindooDBAppBridge().connect();
    await expect(again.openSettings({ target: "server" })).resolves.toEqual({ status: "notAdmin", admin: "cn=Administrator/o=Acme" });
    member.dispose();
  });

  it("asks for declared databases: declined by default, else what the test says", async () => {
    const mock = createFakeBridgeHost();
    mock.install();
    const session = await createMindooDBAppBridge().connect();
    await expect(session.requestDatabases({ databaseIds: ["website"] })).resolves.toEqual({ status: "declined", granted: [] });
    expect(mock.requestedDatabases).toEqual([{ databaseIds: ["website"] }]);
    mock.dispose();

    const granting = createFakeBridgeHost({ requestDatabases: (input) => ({ status: "granted", granted: input.databaseIds ?? [], relaunch: true }) });
    granting.install();
    const again = await createMindooDBAppBridge().connect();
    await expect(again.requestDatabases({ databaseIds: ["website"] })).resolves.toEqual({ status: "granted", granted: ["website"], relaunch: true });
    granting.dispose();
  });

  it("returns the configured proposeApp outcome", async () => {
    const mock = createFakeBridgeHost({
      proposeApp: (input) => ({
        ok: true,
        appId: "new-app",
        appInstanceId: "instance-1",
        label: input.label ?? "New App",
        warnings: [],
      }),
    });
    mock.install();
    const session = await createMindooDBAppBridge().connect();

    await expect(
      session.proposeApp({ url: "https://new-app.example.com", label: "My App" }),
    ).resolves.toEqual({
      ok: true,
      appId: "new-app",
      appInstanceId: "instance-1",
      label: "My App",
      warnings: [],
    });
    expect(mock.requests.some((request) => request.method === "apps.propose")).toBe(true);
    mock.dispose();
  });

  it("stores and returns full-text setup on mock database handles", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [
        {
          info: {
            id: "plain",
            title: "Plain",
            capabilities: ["read", "update"],
          },
        },
        {
          info: {
            id: "preconfigured",
            title: "Preconfigured",
            capabilities: ["read"],
          },
          fulltextSetup: { enabled: true, attachments: true, language: "de" },
        },
      ],
    });

    const session = await mock.bridge.connect();

    const plain = await session.openDatabase("plain");
    await expect(plain.getFulltextSetup()).resolves.toBeNull();
    await plain.setFulltextSetup({ enabled: true, include: ["subject", "body"] });
    await expect(plain.getFulltextSetup()).resolves.toEqual({
      enabled: true,
      include: ["subject", "body"],
    });
    await plain.setFulltextSetup(null);
    await expect(plain.getFulltextSetup()).resolves.toBeNull();

    const preconfigured = await session.openDatabase("preconfigured");
    await expect(preconfigured.getFulltextSetup()).resolves.toEqual({
      enabled: true,
      attachments: true,
      language: "de",
    });
  });

  it("stores and returns summary setup on mock database handles", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [
        {
          info: {
            id: "plain",
            title: "Plain",
            capabilities: ["read", "update"],
          },
        },
        {
          info: {
            id: "preconfigured",
            title: "Preconfigured",
            capabilities: ["read"],
          },
          summarySetup: { include: ["phases"], maxValueBytes: 2048 },
        },
      ],
    });

    const session = await mock.bridge.connect();

    const plain = await session.openDatabase("plain");
    await expect(plain.getSummarySetup()).resolves.toBeNull();
    await plain.setSummarySetup({ include: ["phases", "meta.author"], exclude: ["body"] });
    await expect(plain.getSummarySetup()).resolves.toEqual({
      include: ["phases", "meta.author"],
      exclude: ["body"],
    });
    await plain.setSummarySetup(null);
    await expect(plain.getSummarySetup()).resolves.toBeNull();

    const preconfigured = await session.openDatabase("preconfigured");
    await expect(preconfigured.getSummarySetup()).resolves.toEqual({
      include: ["phases"],
      maxValueBytes: 2048,
    });
  });

  it("stores and returns extraction setup on mock database handles", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [
        {
          info: {
            id: "plain",
            title: "Plain",
            capabilities: ["read", "update"],
          },
        },
        {
          info: {
            id: "preconfigured",
            title: "Preconfigured",
            capabilities: ["read"],
          },
          extractionSetup: { enabled: true, languages: ["deu", "eng"] },
        },
      ],
    });

    const session = await mock.bridge.connect();

    const plain = await session.openDatabase("plain");
    await expect(plain.getExtractionSetup()).resolves.toBeNull();
    await plain.setExtractionSetup({ enabled: true, mimeTypes: ["image/"] });
    await expect(plain.getExtractionSetup()).resolves.toEqual({
      enabled: true,
      mimeTypes: ["image/"],
    });
    await plain.setExtractionSetup(null);
    await expect(plain.getExtractionSetup()).resolves.toBeNull();

    const preconfigured = await session.openDatabase("preconfigured");
    await expect(preconfigured.getExtractionSetup()).resolves.toEqual({
      enabled: true,
      languages: ["deu", "eng"],
    });
  });

  it("honors caller-provided document ids and is idempotent in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      id: "appsettings",
      set: {
        title: "Initial",
      },
    });
    expect(created.id).toBe("appsettings");

    const reCreated = await database.documents.create({
      id: "appsettings",
      set: {
        title: "Should not overwrite",
      },
    });
    expect(reCreated.id).toBe("appsettings");
    expect(reCreated.data).toEqual({ title: "Initial" });

    const fetched = await database.documents.get("appsettings");
    expect(fetched).toMatchObject({
      id: "appsettings",
      data: { title: "Initial" },
      attachments: [],
    });
  });

  it("applies top-level set and unset operations in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: {
        title: "Original",
        keep: true,
        removeMe: "legacy",
      },
    });
    await expect(database.documents.update(created.id, {
      set: {
        title: "Updated",
      },
      unset: ["removeMe"],
    })).resolves.toEqual({
      id: created.id,
      data: {
        title: "Updated",
        keep: true,
      },
      heads: expect.any(Array),
      version: expect.any(String),
      attachments: [],
      updatedAt: expect.any(String),
      decryptionKeyId: "default",
    });
  });

  it("creates and lists deposit keys of a key group over the bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{ info: { id: "inbox", title: "Inbox", capabilities: ["read", "create", "update"] } }],
    });
    const session = await mock.bridge.connect();
    const database = await session.openDatabase("inbox");
    const group = await database.documents.create({ set: { type: "cms.keygroup", title: "Event feedback" }, recipients: ["cn=Ada/o=Acme"] });
    const key = await database.documents.createDepositKey!(group.id);
    expect(key).toMatchObject({ groupDocId: group.id, publicKeyPem: expect.stringContaining("BEGIN PUBLIC KEY") });
    expect(await database.documents.listDepositKeys!(group.id)).toEqual([key]);
    expect(await database.documents.listDepositKeys!("other")).toEqual([]);
    // Only a group document (created with recipients) can have one.
    const plain = await database.documents.create({ set: { title: "plain" } });
    await expect(database.documents.createDepositKey!(plain.id)).rejects.toThrow(/created with recipients/);
  });

  it("adds and removes sealed recipients in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: { title: "Secret" },
      recipients: ["cn=Ada/o=Acme"],
    });
    expect(created.data._encryptFor).toEqual({
      "cn=Ada/o=Acme": { kind: "user" },
    });

    const added = await database.documents.addRecipients(created.id, ["cn=Bob/o=Acme"]);
    expect(added.data._encryptFor).toEqual({
      "cn=Ada/o=Acme": { kind: "user" },
      "cn=Bob/o=Acme": { kind: "user" },
    });

    const removed = await database.documents.removeRecipients(created.id, ["cn=Ada/o=Acme"]);
    expect(removed.data._encryptFor).toEqual({
      "cn=Bob/o=Acme": { kind: "user" },
    });

    const late = await database.documents.addRecipients(created.id, ["cn=Carol/o=Acme"], { history: "none" });
    expect((late.data._encryptFor as Record<string, { historyFrom?: number }>)["cn=Carol/o=Acme"]?.historyFrom).toBe(2);
    const revealed = await database.documents.revealHistory(created.id, ["CN=carol/O=acme"]);
    expect(revealed.data._encryptFor).toEqual({
      "cn=Bob/o=Acme": { kind: "user" },
      "cn=Carol/o=Acme": { kind: "user" },
    });
  });

  it("reports the shared key a document is encrypted with", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: { title: "Shared" },
      decryptionKeyId: "team-key",
    });
    expect(created.decryptionKeyId).toBe("team-key");

    const loaded = await database.documents.get(created.id);
    expect(loaded?.decryptionKeyId).toBe("team-key");

    const updated = await database.documents.update(created.id, { set: { title: "Still shared" } });
    expect(updated.decryptionKeyId).toBe("team-key");
  });

  it("reports no shared key for a person-encrypted document", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: { title: "Secret" },
      recipients: ["cn=Ada/o=Acme"],
    });
    expect(created.decryptionKeyId).toBeUndefined();

    const loaded = await database.documents.get(created.id);
    expect(loaded?.decryptionKeyId).toBeUndefined();
  });

  it("rejects an empty recipient list with includeSelf: false", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    await expect(
      database.documents.create({
        set: { title: "Nobody" },
        recipients: [],
        recipientOptions: { includeSelf: false },
      }),
    ).rejects.toThrow(/nobody can read/);
  });

  it("applies granular JSON operations in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: {
        teamgrid: {
          workbook: {
            worksheetOrder: ["sheet_1"],
            worksheetsById: {
              sheet_1: {
                rowOrder: ["row_1"],
                cellsById: {},
              },
            },
          },
        },
      },
    });

    const updated = await database.documents.update(created.id, {
      json: {
        baseHeads: created.heads,
        set: [{
          path: ["teamgrid", "workbook", "worksheetsById", "sheet_1", "cellsById", "row_1:col_1"],
          value: { id: "row_1:col_1", value: { kind: "number", value: 7 } },
        }],
        listInsert: [{
          path: ["teamgrid", "workbook", "worksheetsById", "sheet_1", "rowOrder"],
          index: 1,
          values: ["row_2"],
        }],
      },
    });

    expect(updated.data.teamgrid).toMatchObject({
      workbook: {
        worksheetsById: {
          sheet_1: {
            rowOrder: ["row_1", "row_2"],
            cellsById: {
              "row_1:col_1": { value: { kind: "number", value: 7 } },
            },
          },
        },
      },
    });
  });

  it("applies granular JSON text splices in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: {
        bodyDoc: {
          version: 2,
          blocksById: {
            p1: { id: "p1", type: "paragraph", text: "Hello" },
          },
          blockOrder: ["p1"],
          blocks: [{ id: "p1", type: "paragraph", text: "Hello" }],
        },
      },
    });

    const updated = await database.documents.update(created.id, {
      json: {
        baseHeads: created.heads,
        textSplice: [{
          path: ["bodyDoc", "blocksById", "p1", "text"],
          index: 5,
          deleteCount: 0,
          insert: " world",
        }],
      },
    });

    expect((updated.data.bodyDoc as any).blocksById.p1.text).toBe("Hello world");
  });

  it("creates and increments counters in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: { title: "Poll", votes: { yes: MindooDBAppValue.counter(0) } },
    });
    const updated = await database.documents.update(created.id, {
      json: {
        counterIncrement: [
          { path: ["votes", "yes"], delta: 2 },
          { path: ["votes", "no"], delta: 1 },
        ],
      },
    });

    expect(updated.data.votes).toEqual({ yes: 2, no: 1 });
    await expect(database.documents.update(created.id, {
      json: { counterIncrement: [{ path: ["title"], delta: 1 }] },
    })).rejects.toThrow(/non-counter/);
  });

  it("stores typed values like Haven returns them", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: { title: "Task", status: MindooDBAppValue.atomic("open") },
    });
    expect(created.data.status).toBe("open");

    const updated = await database.documents.update(created.id, {
      set: { dueAt: MindooDBAppValue.timestamp("2026-10-01T12:00:00Z") },
      json: {
        set: [{ path: ["meta", "createdAt"], value: MindooDBAppValue.timestamp(1700000000000) }],
        listInsert: [{ path: ["tags"], index: 0, values: [MindooDBAppValue.atomic("urgent")] }],
      },
    });

    expect(updated.data.status).toBe("open");
    expect(updated.data.dueAt).toBe("2026-10-01T12:00:00.000Z");
    expect(updated.data.meta).toEqual({ createdAt: "2023-11-14T22:13:20.000Z" });
    expect(updated.data.tags).toEqual(["urgent"]);
    expect(() => MindooDBAppValue.timestamp("someday")).toThrow(/ISO 8601/);
    await expect(database.documents.update(created.id, {
      json: { set: [{ path: ["x"], value: { $mindoo: "unknown" } }] },
    })).rejects.toThrow(/reserved/);
  });

  it("creates and resolves text cursors in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({ set: { body: "hello world", count: 1 } });

    const { cursors } = await database.documents.getTextCursors(created.id, ["body"], [6, "start", "end", 99]);
    expect(cursors).toHaveLength(4);
    const resolved = await database.documents.resolveTextCursors(created.id, ["body"], cursors);
    expect(resolved.positions).toEqual([6, 0, 11, 11]);
    await expect(
      database.documents.getTextCursors(created.id, ["count"], [0]),
    ).rejects.toThrow(/text field/);
  });

  it("flushes buffered text edits through the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: {
        body: "Hello world",
      },
    });
    const buffer = createMindooDBTextBuffer({
      database,
      document: created,
      path: ["body"],
    });

    buffer.replaceText("Hello collaborative world");
    expect(buffer.value).toBe("Hello collaborative world");
    expect(buffer.dirty).toBe(true);

    const result = await buffer.flush();
    expect(result.value).toBe("Hello collaborative world");
    expect(result.reconciled).toBe(false);
    expect(buffer.dirty).toBe(false);
    await expect(database.documents.get(created.id)).resolves.toMatchObject({
      data: {
        body: "Hello collaborative world",
      },
      heads: expect.any(Array),
    });
  });

  it("flushes rich-text spans through the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: {
        type: "word",
        body: [],
      },
    });
    const handle = createMindooDBRichTextHandle({
      database,
      document: created,
      path: ["body"],
    });

    handle.replaceSpans([
      {
        type: "block",
        value: {
          type: { type: "immutableString", value: "paragraph" },
          parents: [],
          attrs: {},
          isEmbed: false,
        },
      },
      {
        type: "text",
        value: "Hello rich text",
        marks: {
          strong: true,
        },
      },
    ]);

    const result = await handle.flush();
    expect(result.reconciled).toBe(true);
    expect(result.snapshot.spans).toEqual([{ type: "text", value: "Hello rich text" }]);
    await expect(database.documents.getRichText(created.id, ["body"])).resolves.toMatchObject({
      spans: result.snapshot.spans,
      heads: expect.any(Array),
    });
  });

  it("flushes text edits as rich-text steps for merge-friendly saves", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: {
        type: "word",
        body: [{ type: "text", value: "Hello" }],
      },
    });
    const handle = createMindooDBRichTextHandle({
      database,
      document: created,
      path: ["body"],
      spans: [{ type: "text", value: "Hello" }],
    });

    handle.replaceSpans([{ type: "text", value: "Hello world" }]);
    const result = await handle.flush();

    expect(result.snapshot.spans).toEqual([{ type: "text", value: "Hello world" }]);
    await expect(database.documents.get(created.id)).resolves.toMatchObject({
      data: {
        body: "Hello world",
      },
    });
  });

  it("connects through the real bridge using the fake host harness", async () => {
    const host = createFakeBridgeHost({
      launchContext: {
        appId: "timerecords",
        launchId: "launch-sdk-testing",
      },
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read"],
        },
        methods: {
          documents: {
            async list() {
              return {
                items: [{ id: "doc-1" }],
                nextCursor: null,
              };
            },
            async get(docId) {
              return {
                id: docId,
                data: {
                  title: "Hello",
                },
              };
            },
          },
        },
      }],
    });

    host.install();
    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");

    await expect(session.getLaunchContext()).resolves.toMatchObject({
      appId: "timerecords",
      launchId: "launch-sdk-testing",
    });
    await expect(database.documents.list()).resolves.toEqual({
      items: [{ id: "doc-1" }],
      nextCursor: null,
    });
    await expect(database.documents.get("doc-1")).resolves.toEqual({
      id: "doc-1",
      data: {
        title: "Hello",
      },
    });

    host.dispose();
  });

  it("supports structured host-rendered menus in the mock and fake bridge helpers", async () => {
    const mock = createMockMindooDBAppBridge();
    const mockSession = await mock.bridge.connect();
    const pendingSelection = mockSession.menus.show({
      anchor: {
        type: "point",
        x: 16,
        y: 24,
      },
      items: [{
        id: "rename",
        label: "Rename",
      }],
    });
    await mockSession.menus.hide();
    await expect(pendingSelection).resolves.toEqual({
      action: "dismissed",
      reason: "hide",
    });

    const host = createFakeBridgeHost({
      requestHandlers: {
        "menus.show": () => ({
          action: "selected",
          itemId: "properties",
        }),
      },
    });

    host.install();
    const session = await createMindooDBAppBridge().connect();
    await expect(session.menus.show({
      anchor: {
        type: "rect",
        rect: {
          left: 20,
          top: 30,
          width: 80,
          height: 24,
        },
      },
      kind: "dropdown",
      items: [{
        id: "properties",
        label: "Properties",
      }],
    })).resolves.toEqual({
      action: "selected",
      itemId: "properties",
    });
    host.dispose();
  });

  it("lets tests resolve a hanging mock drag.start", async () => {
    const mockSession = createMockMindooDBAppBridge();
    await mockSession.session.drag.setProfile({
      accepts: ["text/plain"],
    });
    expect(mockSession.getDragProfile()?.accepts).toEqual(["text/plain"]);
    const pending = mockSession.session.drag.start({
      offers: [{ type: "text/plain", data: "hi" }],
      preview: {
        png: new ArrayBuffer(8),
        width: 10,
        height: 10,
        hotspotX: 1,
        hotspotY: 1,
      },
      pointer: { x: 0, y: 0 },
    });
    mockSession.resolveDrag({ action: "copied" });
    await expect(pending).resolves.toEqual({ action: "copied" });
  });

  it("answers summary queries with filters, sorting, and paging in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    await database.documents.create({ set: { type: "invoice", total: 250, customer: "acme" } });
    await database.documents.create({ set: { type: "invoice", total: 80, customer: "globex" } });
    await database.documents.create({ set: { type: "offer", total: 500, customer: "acme" } });

    // Formula-string filter, parsed locally by the SDK/mock.
    const filtered = await database.documents.query({
      filter: 'v.eq(v.field("type"), "invoice")',
      sortBy: [{ field: "total", direction: "descending" }],
    });
    expect(filtered.total).toBe(2);
    expect(filtered.coverage).toBe("full");
    expect(filtered.rows.map((row) => row.fields.total)).toEqual([250, 80]);

    // Paging + field projection.
    const paged = await database.documents.query({
      sortBy: [{ field: "total", direction: "ascending" }],
      offset: 1,
      limit: 1,
      fields: ["customer"],
    });
    expect(paged.total).toBe(3);
    expect(paged.rows).toHaveLength(1);
    expect(paged.rows[0].fields).toEqual({ customer: "acme" });
  });

  it("aggregates groups with counts and totals in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{ info: { id: "main", title: "Main", capabilities: ["read", "create"] } }],
    });
    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    await database.documents.create({ set: { type: "deal", region: "Nord", amount: 100, tags: ["a", "a", "b"] } });
    await database.documents.create({ set: { type: "deal", region: "Nord", amount: 50, tags: ["a"] } });
    await database.documents.create({ set: { type: "deal", region: "Süd", amount: "7" } });
    await database.documents.create({ set: { type: "lead", region: "Nord", amount: 1 } });

    const byRegion = await database.documents.aggregate({
      filter: 'v.eq(v.field("type"), "deal")',
      groupBy: ["region"],
      totals: { sum: { op: "sum", field: "amount" }, avg: { op: "avg", field: "amount" }, n: { op: "count", field: "amount" } },
    });
    expect(byRegion.total).toBe(3);
    expect(byRegion.coverage).toBe("full");
    expect(byRegion.groups).toEqual([
      { key: ["Nord"], count: 2, totals: { sum: 150, avg: 75, n: 2 } },
      { key: ["Süd"], count: 1, totals: { sum: null, avg: null, n: 1 } },
    ]);

    // A list puts a document into a group per distinct element.
    const byTag = await database.documents.aggregate({ groupBy: ["tags"], orderBy: "count", direction: "descending" });
    expect(byTag.groups.map((group) => [group.key[0], group.count])).toEqual([
      [null, 2],
      ["a", 2],
      ["b", 1],
    ]);
  });

  it("queries across databases in one order with origins and cursors in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [
        { info: { id: "sales", title: "Sales", capabilities: ["read", "create"] } },
        { info: { id: "archive", title: "Archive", capabilities: ["read", "create"] } },
      ],
    });
    const session = await mock.bridge.connect();
    const sales = await session.openDatabase("sales");
    const archive = await session.openDatabase("archive");
    for (const amount of [10, 20, 30]) await sales.documents.create({ set: { type: "deal", amount } });
    for (const [amount, year] of [[15, 2020], [25, 2025]]) await archive.documents.create({ set: { type: "deal", amount, year } });

    const sources = [{ databaseId: "sales" }, { databaseId: "archive", filter: 'v.gte(v.field("year"), 2024)', origin: "old" }];
    const all = await session.queryAcross(sources, { sortBy: [{ field: "amount", direction: "descending" }] });
    expect(all.total).toBe(4);
    expect(all.rows.map((row) => [row.origin, row.fields.amount])).toEqual([
      ["sales", 30],
      ["old", 25],
      ["sales", 20],
      ["sales", 10],
    ]);

    const seen: string[] = [];
    let page = await session.queryAcross(sources, { sortBy: [{ field: "amount", direction: "descending" }], limit: 3 });
    seen.push(...page.rows.map((row) => `${row.origin}/${row.docId}`));
    while (page.nextCursor) {
      page = await session.queryAcross(sources, { sortBy: [{ field: "amount", direction: "descending" }], limit: 3, after: page.nextCursor });
      seen.push(...page.rows.map((row) => `${row.origin}/${row.docId}`));
    }
    expect(seen).toEqual(all.rows.map((row) => `${row.origin}/${row.docId}`));
  });

  it("pages through query results with keyset cursors in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{ info: { id: "main", title: "Main", capabilities: ["read", "create"] } }],
    });
    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    for (let i = 0; i < 23; i++) {
      await database.documents.create({ set: { type: "task", priority: i % 3 } });
    }
    const sortBy = [{ field: "priority", direction: "descending" as const }];
    const full = await database.documents.query({ sortBy, limit: 100 });
    expect(full.nextCursor).toBeUndefined();

    const ids: string[] = [];
    let page = await database.documents.query({ sortBy, limit: 5 });
    ids.push(...page.rows.map((row) => row.docId));
    while (page.nextCursor) {
      page = await database.documents.query({ sortBy, limit: 5, after: page.nextCursor });
      expect(page.total).toBe(23);
      ids.push(...page.rows.map((row) => row.docId));
    }
    expect(ids).toEqual(full.rows.map((row) => row.docId));

    const first = await database.documents.query({ sortBy, limit: 5 });
    await expect(
      database.documents.query({ sortBy: [{ field: "priority" }], limit: 5, after: first.nextCursor }),
    ).rejects.toThrow(/different sort order/);
  });

  it("returns only summary-buffer fields in query rows, like the host", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      set: {
        type: "lesson",
        topic: "Burgen",
        tags: ["ge", "7b"],
        phases: [{ title: "Einstieg", minutes: 10 }],
        boardItems: [{ id: "board_1", kind: "drawing" }],
        notes: "x".repeat(2000),
      },
    });

    // Defaults: scalars and scalar arrays up to 1024 bytes only.
    const defaults = await database.documents.query({ filter: 'v.eq(v.field("type"), "lesson")' });
    expect(defaults.rows[0].fields).toEqual({ type: "lesson", topic: "Burgen", tags: ["ge", "7b"] });

    // `include` adds nested and long values, `exclude` removes fields.
    await database.setSummarySetup({ include: ["phases", "notes"], exclude: ["tags"] });
    const configured = await database.documents.query({ fields: ["phases", "tags", "boardItems"] });
    expect(configured.rows[0].fields).toEqual({
      phases: [{ title: "Einstieg", minutes: 10 }],
      tags: undefined,
      boardItems: undefined,
    });

    // The full document still has everything.
    const full = await database.documents.get(created.id);
    expect(full?.data.boardItems).toEqual([{ id: "board_1", kind: "drawing" }]);
  });

  it("projects the recipients of people-encrypted documents into query rows, like MindooDB", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{ info: { id: "main", title: "Main", capabilities: ["read", "create", "update", "directory"] } }],
    });
    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    await database.documents.create({ set: { type: "secret" }, recipients: ["cn=Ada Lovelace/o=Mindoo"] });

    const rows = (await database.documents.query({ filter: 'v.eq(v.field("type"), "secret")' })).rows;
    const recipients = rows[0].fields._encryptFor as Record<string, { kind: string }>;
    expect(Object.keys(recipients).join(" ")).toContain("Ada Lovelace");
    expect(Object.values(recipients).every((entry) => entry.kind === "user")).toBe(true);

    // `includeRecipients: false` (or excluding `_encryptFor`) leaves them out.
    await database.setSummarySetup({ includeRecipients: false });
    const without = (await database.documents.query({ filter: 'v.eq(v.field("type"), "secret")' })).rows;
    expect(without[0].fields._encryptFor).toBeUndefined();
  });

  it("joins related documents through include slots in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [
        {
          info: { id: "billing", title: "Billing", capabilities: ["read", "create"] },
          documents: [
            { id: "inv_1", data: { type: "invoice", total: 250, customerId: "cust_1" } },
            { id: "inv_2", data: { type: "invoice", total: 80, customerId: "cust_2" } },
            { id: "line_1", data: { type: "line", invoiceId: "inv_1", amount: 100 } },
            { id: "line_2", data: { type: "line", invoiceId: "inv_1", amount: 150 } },
            { id: "line_3", data: { type: "line", invoiceId: "inv_2", amount: 80 } },
          ],
        },
        {
          info: { id: "customers", title: "Customers", capabilities: ["read"] },
          documents: [
            { id: "cust_1", data: { name: "Acme", countryId: "de" } },
            { id: "cust_2", data: { name: "Globex", countryId: "us" } },
          ],
        },
        {
          info: { id: "geo", title: "Geo", capabilities: ["read"] },
          documents: [{ id: "de", data: { label: "Germany" } }],
        },
      ],
    });

    const session = await mock.bridge.connect();
    const billing = await session.openDatabase("billing");

    const result = await billing.documents.query<{
      customer: MindooDBAppQueryRow | null;
      lines: MindooDBAppQueryRow[];
    }>({
      filter: 'v.eq(v.field("type"), "invoice")',
      fields: ["total"],
      sortBy: [{ field: "total", direction: "descending" }],
      include: {
        // Cross-database lookup by the parent's foreign key, plus a nested
        // slot on the related document itself.
        customer: {
          databaseId: "customers",
          cardinality: "one",
          localKey: "customerId",
          fields: ["name"],
          include: {
            country: {
              databaseId: "geo",
              cardinality: "one",
              localKey: "countryId",
              fields: ["label"],
            },
          },
        },
        // Same-database back-reference, ordered and projected.
        lines: {
          cardinality: "many",
          filter: 'v.eq(v.field("invoiceId"), v.parentDocId())',
          fields: ["amount"],
          sortBy: [{ field: "amount", direction: "descending" }],
        },
      },
    });

    expect(result.rows.map((row) => row.docId)).toEqual(["inv_1", "inv_2"]);

    const [first, second] = result.rows;
    expect(first.includes?.customer?.fields).toEqual({ name: "Acme" });
    expect(first.includes?.customer?.includes?.country).toMatchObject({
      docId: "de",
      fields: { label: "Germany" },
    });
    expect(first.includes?.lines.map((line) => line.fields.amount)).toEqual([150, 100]);

    expect(second.includes?.customer?.fields).toEqual({ name: "Globex" });
    // The nested slot of one parent must not leak onto another.
    expect(second.includes?.customer?.includes?.country).toBeNull();
    expect(second.includes?.lines.map((line) => line.docId)).toEqual(["line_3"]);
  });

  it("counts, totals, filters and orders by related documents in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [
        {
          info: { id: "customers", title: "Customers", capabilities: ["read"] },
          documents: [
            { id: "c_1", data: { type: "customer", name: "Acme" } },
            { id: "c_2", data: { type: "customer", name: "Globex" } },
            { id: "c_3", data: { type: "customer", name: "Initech" } },
            { id: "m_1", data: { type: "meeting", participantIds: ["c_1", "c_3", "c_1"] } },
          ],
        },
        {
          info: { id: "invoices", title: "Invoices", capabilities: ["read"] },
          documents: [
            { id: "i_1", data: { customerId: "c_1", status: "open", amount: 100 } },
            { id: "i_2", data: { customerId: "c_1", status: "open", amount: 50 } },
            { id: "i_3", data: { customerId: "c_2", status: "open", amount: 400 } },
            { id: "i_4", data: { customerId: "c_3", status: "paid", amount: 70 } },
            { id: "i_5", data: { customerId: "c_3", status: "open" } },
          ],
        },
      ],
    });
    const session = await mock.bridge.connect();
    const customers = await session.openDatabase("customers");
    const openInvoices = {
      databaseId: "invoices",
      filter: 'v.and(v.eq(v.field("customerId"), v.parentDocId()), v.eq(v.field("status"), "open"))',
      totals: { open: { op: "sum" as const, field: "amount" } },
    };
    const customerFilter = 'v.eq(v.field("type"), "customer")';

    const all = await customers.documents.query({
      filter: customerFilter,
      related: { invoices: openInvoices },
      sortBy: [{ related: "invoices", total: "open", direction: "descending" }],
    });
    expect(all.rows.map((row) => [row.docId, row.related?.invoices])).toEqual([
      ["c_2", { count: 1, totals: { open: 400 } }],
      ["c_1", { count: 2, totals: { open: 150 } }],
      // An open invoice without an amount: counted, no total, last.
      ["c_3", { count: 1, totals: { open: null } }],
    ]);

    const big = await customers.documents.query({
      filter: customerFilter,
      related: { invoices: { ...openInvoices, having: 'v.gte(v.field("open"), 200)' } },
    });
    expect(big.rows.map((row) => row.docId)).toEqual(["c_2"]);

    const paid = await customers.documents.query({
      filter: customerFilter,
      related: { paid: { databaseId: "invoices", filter: 'v.and(v.eq(v.field("customerId"), v.parentDocId()), v.eq(v.field("status"), "paid"))', require: "none" } },
    });
    expect(paid.rows.map((row) => row.docId)).toEqual(["c_1", "c_2"]);

    // By id over a list: each related document once.
    const meeting = await customers.documents.query({
      filter: 'v.eq(v.field("type"), "meeting")',
      related: { people: { localKey: "participantIds" } },
    });
    expect(meeting.rows[0].related).toEqual({ people: { count: 2, totals: {} } });

    await expect(
      customers.documents.query({ filter: customerFilter, related: { invoices: openInvoices }, sortBy: [{ related: "nope" }] }),
    ).rejects.toThrow(/does not define/);
    await expect(
      customers.documents.query({ filter: customerFilter, related: { invoices: { ...openInvoices, databaseId: "unknown" } } }),
    ).rejects.toThrow(/not mapped/);
  });

  it("mirrors the host's include errors in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [
        {
          info: { id: "billing", title: "Billing", capabilities: ["read"] },
          documents: [
            { id: "inv_1", data: { type: "invoice" } },
            { id: "line_1", data: { type: "line", invoiceId: "inv_1" } },
            { id: "line_2", data: { type: "line", invoiceId: "inv_1" } },
          ],
        },
      ],
    });

    const session = await mock.bridge.connect();
    const billing = await session.openDatabase("billing");
    const invoices = { filter: 'v.eq(v.field("type"), "invoice")' };

    // Several matches where a single related document was declared.
    await expect(
      billing.documents.query({
        ...invoices,
        include: {
          line: { cardinality: "one", filter: 'v.eq(v.field("invoiceId"), v.parentDocId())' },
        },
      }),
    ).rejects.toThrow(/cardinality "one", but document "inv_1" matched 2 related documents/);

    // A filter that never relates the two documents would be a full scan per row.
    await expect(
      billing.documents.query({
        ...invoices,
        include: {
          lines: { cardinality: "many", filter: 'v.eq(v.field("type"), "line")' },
        },
      }),
    ).rejects.toThrow(/cannot be joined because it does not reference the parent document/);

    // A database the app was not given.
    await expect(
      billing.documents.query({
        ...invoices,
        include: {
          customer: { databaseId: "customers", cardinality: "one", localKey: "customerId" },
        },
      }),
    ).rejects.toThrow(/which this app is not mapped to/);
  });

  it("re-fires a live query with includes when the joined database changes", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [
        {
          info: { id: "billing", title: "Billing", capabilities: ["read"] },
          documents: [{ id: "inv_1", data: { type: "invoice", customerId: "cust_1" } }],
        },
        {
          info: { id: "customers", title: "Customers", capabilities: ["read", "update"] },
          documents: [{ id: "cust_1", data: { name: "Acme" } }],
        },
      ],
    });

    const session = await mock.bridge.connect();
    const billing = await session.openDatabase("billing");
    const customers = await session.openDatabase("customers");

    const results: MindooDBAppQueryResult<{ customer: MindooDBAppQueryRow | null }>[] = [];
    const subscription = await billing.documents.liveQuery<{
      customer: MindooDBAppQueryRow | null;
    }>(
      {
        filter: 'v.eq(v.field("type"), "invoice")',
        include: {
          customer: { databaseId: "customers", cardinality: "one", localKey: "customerId" },
        },
      },
      (result) => {
        results.push(result);
      },
    );

    expect(results).toHaveLength(1);
    expect(results[0].rows[0].includes?.customer?.fields.name).toBe("Acme");

    await customers.documents.update("cust_1", { set: { name: "Acme Inc." } });

    expect(results).toHaveLength(2);
    expect(results[1].rows[0].includes?.customer?.fields.name).toBe("Acme Inc.");

    await subscription.dispose();
  });

  it("rejects caller-provided ids and prefixes the host would reject, also with an overridden create", async () => {
    const created: string[] = [];
    const mock = createMockMindooDBAppBridge({
      databases: [
        { info: { id: "main", title: "Main", capabilities: ["read", "create"] } },
        {
          info: { id: "custom", title: "Custom", capabilities: ["read", "create"] },
          methods: {
            documents: {
              async create(input) {
                created.push(input.id ?? "");
                return { id: input.id ?? "generated", data: {}, attachments: [], updatedAt: new Date().toISOString() };
              },
            },
          },
        },
      ],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    await expect(database.documents.create({ id: "6ac16a5e71b863b189e9a8ab_game", set: {} })).rejects.toThrow(
      'createDocument: invalid document id "6ac16a5e71b863b189e9a8ab_game". Custom document IDs must match ^[a-z][a-z0-9_]*$.',
    );
    await expect(database.documents.create({ idPrefix: "Cls", set: {} })).rejects.toThrow(/invalid idPrefix "Cls"/);
    await expect(database.documents.createMany([{ id: "ok_1", set: {} }, { id: "Bad", set: {} }])).rejects.toThrow(/invalid document id "Bad"/);
    expect((await database.documents.list()).items).toHaveLength(0);
    await expect(database.documents.create({ id: "game_6ac16a5e71b863b189e9a8ab", set: {} })).resolves.toMatchObject({ id: "game_6ac16a5e71b863b189e9a8ab" });

    const custom = await session.openDatabase("custom");
    await expect(custom.documents.create({ id: "1x", set: {} })).rejects.toThrow(/invalid document id "1x"/);
    await expect(custom.documents.create({ id: "x1", set: {} })).resolves.toMatchObject({ id: "x1" });
    expect(created).toEqual(["x1"]);
  });

  it("narrows documents.list by idPrefix (boundary-aware) in the mock bridge", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const cls1 = await database.documents.create({ idPrefix: "cls", set: { name: "5a" } });
    const cls2 = await database.documents.create({ idPrefix: "cls", set: { name: "5b" } });
    await database.documents.create({ idPrefix: "stu", set: { name: "Ada" } });
    const classroom = await database.documents.create({ idPrefix: "classroom", set: { name: "R1" } });

    const clsPage = await database.documents.list({ idPrefix: "cls", metadataOnly: true });
    expect(clsPage.items.map((item) => item.id).sort()).toEqual([cls1.id, cls2.id].sort());
    // Boundary: the `classroom_…` doc shares the "cls" substring but must not match.
    expect(clsPage.items.map((item) => item.id)).not.toContain(classroom.id);

    const stuPage = await database.documents.list({ idPrefix: "stu", metadataOnly: true });
    expect(stuPage.items).toHaveLength(1);
    expect(stuPage.items[0].id.startsWith("stu_")).toBe(true);

    // No prefix → all four documents.
    const allPage = await database.documents.list({ metadataOnly: true });
    expect(allPage.items).toHaveLength(4);
  });

  it("narrows documents.query by idPrefix and enforces a scoped summary", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: { id: "main", title: "Main", capabilities: ["read", "create", "update"] },
      }],
    });
    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const m1 = await database.documents.create({ id: "m_r1_202610_1", set: { name: "a" } });
    const m2 = await database.documents.create({ id: "m_r2_202611_1", set: { name: "b" } });
    await database.documents.create({ id: "chunk_1", set: { name: "c" } });

    const one = await database.documents.query({ idPrefix: "m_r1" });
    expect(one.rows.map((row) => row.docId)).toEqual([m1.id]);
    const both = await database.documents.query({ idPrefix: ["m_r1", "m_r2_"] });
    expect(both.rows.map((row) => row.docId).sort()).toEqual([m1.id, m2.id].sort());
    expect((await database.documents.query({})).total).toBe(3);

    await database.setSummarySetup({ idPrefixes: ["m"] });
    expect((await database.documents.query({ idPrefix: "m_r2" })).total).toBe(1);
    await expect(database.documents.query({})).rejects.toThrow(/only covers documents with id prefix "m"/);
    await expect(database.documents.query({ idPrefix: "chunk" })).rejects.toThrow(/only covers/);
  });

  it("lists inaccessible seed documents without exposing them to list/get", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read"],
        },
        documents: [
          {
            id: "dbsettings_alice",
            data: { type: "dbsettings" },
            inaccessible: true,
            decryptionKeyId: "sealed_alice",
            authorLabel: "cn=Alice/o=Acme",
            createdAt: "2026-01-01T00:00:00.000Z",
          },
          {
            id: "memo_own",
            data: { type: "memo" },
          },
        ],
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    await expect(database.documents.get("dbsettings_alice")).resolves.toBeNull();
    const visible = await database.documents.list({ metadataOnly: true });
    expect(visible.items.map((item) => item.id)).toEqual(["memo_own"]);

    const hidden = await database.documents.listInaccessible({ idPrefix: "dbsettings" });
    expect(hidden.items).toEqual([
      {
        id: "dbsettings_alice",
        createdAt: "2026-01-01T00:00:00.000Z",
        decryptionKeyId: "sealed_alice",
        authorLabel: "cn=Alice/o=Acme",
      },
    ]);
    await expect(database.documents.listInaccessible({ idPrefix: "memo" })).resolves.toEqual({
      items: [],
    });
  });

  it("evaluates full-text `text` clauses in the mock bridge with relevance ordering", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const many = await database.documents.create({
      set: { type: "article", body: "solar power, solar panels, solar everywhere" },
    });
    const single = await database.documents.create({
      set: { type: "article", title: "solar", body: "one mention only" },
    });
    await database.documents.create({ set: { type: "article", body: "wind energy" } });
    const note = await database.documents.create({
      set: { type: "note", body: "solar notes" },
    });

    // Text clause alone: matches ordered best score first, scores exposed.
    const result = await database.documents.query({ text: { query: "solar" } });
    expect(result.total).toBe(3);
    expect(result.rows[0].docId).toBe(many.id);
    expect(result.rows.every((row) => typeof row.textScore === "number")).toBe(true);

    // Combined with a filter (logical AND).
    const filtered = await database.documents.query({
      text: { query: "solar" },
      filter: 'v.eq(v.field("type"), "note")',
    });
    expect(filtered.rows.map((row) => row.docId)).toEqual([note.id]);

    // Field restriction: only the title mentions "solar" here.
    const titleOnly = await database.documents.query({
      text: { query: "solar", fields: ["title"] },
    });
    expect(titleOnly.rows.map((row) => row.docId)).toEqual([single.id]);

    // Prefix matching is on by default; exact matching can be forced off.
    const prefixed = await database.documents.query({ text: { query: "sol" } });
    expect(prefixed.total).toBe(3);
    const exact = await database.documents.query({
      text: { query: "sol", prefix: false },
    });
    expect(exact.total).toBe(0);
  });

  it("finds the nearest vectors through the near clause, among what the rest of the query allows", async () => {
    const capabilities: MindooDBAppCapability[] = ["read", "create", "update"];
    const mock = createMockMindooDBAppBridge({
      databases: [{ info: { id: "main", title: "Main", capabilities } }, { info: { id: "more", title: "More", capabilities } }],
    });
    const session = await mock.bridge.connect();
    const main = await session.openDatabase("main");
    const more = await session.openDatabase("more");
    const add = async (db: typeof main, type: string, meaning: unknown) =>
      (await db.documents.create({ set: { type, body: `a ${type}`, meaning } })).id;
    const north = await add(main, "note", encodeMindooDBVector([0, 1]));
    const northEast = await add(main, "task", [2, 2]);
    const east = await add(main, "note", encodeMindooDBVector([1, 0]));
    for (const none of [undefined, [0, 0], [1, 2, 3], new Uint8Array(3)]) await add(main, "note", none);
    const near = { field: "meaning", vector: Float32Array.from([0.1, 1]) };

    const all = await main.documents.query({ near });
    expect(all.rows.map((row) => row.docId)).toEqual([north, northEast, east]);
    expect(all.rows[0].nearness).toBeCloseTo(0.995, 3);
    const ids = async (query: MindooDBAppDocumentQuery) => (await main.documents.query(query)).rows.map((row) => row.docId);
    expect(await ids({ near: { ...near, limit: 2 } })).toEqual([north, northEast]);
    // The limit counts documents that pass the filter.
    expect(await ids({ near: { ...near, limit: 2 }, filter: 'v.eq(v.field("type"), "note")' })).toEqual([north, east]);
    expect(await ids({ near, text: { query: "task" } })).toEqual([northEast]);
    expect(await ids({ near, sortBy: [{ special: "nearness" }] })).toEqual([east, northEast, north]);
    const first = await main.documents.query({ near, limit: 2 });
    expect([first.total, first.rows.length]).toEqual([3, 2]);
    expect(await ids({ near, limit: 2, after: first.nextCursor })).toEqual([east]);

    const best = await add(more, "note", [0.1, 1]);
    const across = await session.queryAcross([{ databaseId: "main" }, { databaseId: "more" }], { near: { ...near, limit: 2 } });
    expect(across.rows.map((row) => row.docId)).toEqual([best, north]);
    expect(across.total).toBe(2);

    await expect(main.documents.query({ near: { field: "meaning", vector: [] } })).rejects.toThrow("numbers");
    await expect(main.documents.query({ sortBy: [{ special: "nearness" }] })).rejects.toThrow("near clause");
    expect([...decodeMindooDBVector(encodeMindooDBVector([1.5, -2]))]).toEqual([1.5, -2]);
  });

  it("finds places through the geo clause, in a circle or on a part of the map", async () => {
    const capabilities: MindooDBAppCapability[] = ["read", "create", "update"];
    const mock = createMockMindooDBAppBridge({
      databases: [{ info: { id: "main", title: "Main", capabilities } }, { info: { id: "more", title: "More", capabilities } }],
    });
    const session = await mock.bridge.connect();
    const main = await session.openDatabase("main");
    const add = async (set: Record<string, unknown>, db = main) => (await db.documents.create({ set })).id;
    const gate = await add({ type: "site", body: "gate", lat: 52.5163, lng: 13.3777 });
    const tower = await add({ type: "site", body: "tower", lat: 52.5208, lng: 13.4094 });
    const lagoon = await add({ type: "reef", body: "lagoon", lat: -17.8, lng: 179.9 });
    for (const none of [{}, { lat: "52", lng: "13" }, { lat: 91, lng: 0 }, { lat: 0, lng: 181 }]) await add({ type: "site", ...none });
    const around = { lat: 52.52, lng: 13.405 };
    const ids = async (query: MindooDBAppDocumentQuery) => (await main.documents.query(query)).rows.map((row) => row.docId);

    const near = await main.documents.query({ geo: { around: { ...around, radius: 1000 } } });
    expect(near.rows.map((row) => row.docId)).toEqual([tower]);
    expect(near.rows[0].distance).toBeCloseTo(distanceBetween(around, { lat: 52.5208, lng: 13.4094 }), 6);
    expect(near.rows[0].distance).toBeCloseTo(311, -1);
    expect(await ids({ geo: { around } })).toEqual([tower, gate, lagoon]);
    expect(await ids({ geo: { around }, text: { query: "gate" } })).toEqual([gate]);
    expect(await ids({ geo: { around }, filter: 'v.eq(v.field("type"), "site")', sortBy: [{ special: "distance", direction: "descending" }] })).toEqual([gate, tower]);
    const first = await main.documents.query({ geo: { around }, limit: 1 });
    expect(await ids({ geo: { around }, after: first.nextCursor })).toEqual([gate, lagoon]);
    // Across the 180th meridian, written in two ways; rows have no distance.
    for (const east of [-170, 190]) {
      const box = await main.documents.query({ geo: { within: { south: -20, west: 170, north: 0, east } } });
      expect(box.rows.map((row) => [row.docId, row.distance])).toEqual([[lagoon, undefined]]);
    }
    const nested = await add({ type: "site", place: { y: 52.52, x: 13.405 } });
    expect(await ids({ geo: { fields: { lat: "place.y", lng: "place.x" }, around } })).toEqual([nested]);

    const closest = await add({ type: "site", ...around }, await session.openDatabase("more"));
    const across = await session.queryAcross([{ databaseId: "main" }, { databaseId: "more" }], { geo: { around }, limit: 2 });
    expect(across.rows.map((row) => row.docId)).toEqual([closest, tower]);
    expect(across.rows[0].distance).toBe(0);

    for (const geo of [{}, { around: { lat: 91, lng: 0 } }, { around: { ...around, radius: -1 } }, { within: { south: 1, west: 0, north: 0, east: 1 } }]) {
      await expect(main.documents.query({ geo })).rejects.toThrow("geo clause");
    }
    await expect(main.documents.query({ sortBy: [{ special: "distance" }] })).rejects.toThrow("geo clause");
  });

  it("runs the live query lifecycle in the mock bridge: initial result, coalesced updates, dispose", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create", "update", "delete"],
        },
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    await database.documents.create({ set: { type: "task", title: "First" } });

    const results: number[] = [];
    const subscription = await database.documents.liveQuery(
      { filter: 'v.eq(v.field("type"), "task")' },
      (result) => {
        results.push(result.total);
      },
    );
    expect(results).toEqual([1]);

    // A matching mutation pushes a new result...
    await database.documents.create({ set: { type: "task", title: "Second" } });
    expect(results).toEqual([1, 2]);

    // ...a non-matching mutation is coalesced away (fingerprint unchanged).
    await database.documents.create({ set: { type: "note", title: "Ignored" } });
    expect(results).toEqual([1, 2]);

    // refresh() re-delivers even without changes.
    await subscription.refresh();
    expect(results).toEqual([1, 2, 2]);

    await subscription.dispose();
    await database.documents.create({ set: { type: "task", title: "Third" } });
    expect(results).toEqual([1, 2, 2]);
  });

  it("routes queries and live-query pushes through the fake host and real bridge", async () => {
    const host = createFakeBridgeHost({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "create"],
        },
      }],
    });

    host.install();
    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");

    await database.documents.create({ set: { type: "invoice", total: 100 } });
    await expect(
      database.documents.query({ filter: 'v.eq(v.field("type"), "invoice")' }),
    ).resolves.toMatchObject({
      total: 1,
      coverage: "full",
    });
    expect(host.requests.some((request) => request.method === "documents.query")).toBe(true);

    const totals: number[] = [];
    const subscription = await database.documents.liveQuery(
      { filter: 'v.eq(v.field("type"), "invoice")' },
      (result) => {
        totals.push(result.total);
      },
    );
    expect(totals).toEqual([1]);

    // Mutations on the host push query-result messages back over the port.
    await database.documents.create({ set: { type: "invoice", total: 300 } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(totals).toEqual([1, 2]);

    await subscription.dispose();
    await database.documents.create({ set: { type: "invoice", total: 400 } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(totals).toEqual([1, 2]);
    expect(
      host.requests.some((request) => request.method === "documents.liveQuery.unsubscribe"),
    ).toBe(true);

    host.dispose();
  });

  it("carries DAG parents, the revision phase, and head sets to the host", async () => {
    const calls: Array<Record<string, unknown>> = [];
    const host = createFakeBridgeHost({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read"],
        },
        methods: {
          documents: {
            async listHistory() {
              return [{
                revisionId: "rev-merge",
                timestamp: 3,
                publicKey: "pk-1",
                isDeleted: false,
                isCurrent: true,
                dependencyIds: ["rev-a", "rev-b"],
              }];
            },
            async getAtRevision(docId, revisionId, options) {
              calls.push({ call: "getAtRevision", docId, revisionId, phase: options?.phase });
              return { id: docId, revisionId, timestamp: 3, state: "missing", data: null, attachments: [] };
            },
            async getAtHeads(docId, headIds) {
              calls.push({ call: "getAtHeads", docId, headIds });
              return { id: docId, timestamp: 3, state: "missing", data: null, attachments: [] };
            },
          },
        },
      }],
    });

    host.install();
    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");

    // A merge's parents are what a change-graph view draws its edges from.
    await expect(database.documents.listHistory("doc-1")).resolves.toMatchObject([
      { revisionId: "rev-merge", dependencyIds: ["rev-a", "rev-b"] },
    ]);

    await database.documents.getAtRevision("doc-1", "rev-merge", { phase: "before" });
    await database.documents.getAtRevision("doc-1", "rev-merge");
    await database.documents.getAtHeads("doc-1", ["rev-a", "rev-b"]);

    expect(calls).toEqual([
      { call: "getAtRevision", docId: "doc-1", revisionId: "rev-merge", phase: "before" },
      { call: "getAtRevision", docId: "doc-1", revisionId: "rev-merge", phase: undefined },
      { call: "getAtHeads", docId: "doc-1", headIds: ["rev-a", "rev-b"] },
    ]);

    host.dispose();
  });

  it("answers the bulk document calls Word chunk journals use", async () => {
    const host = createFakeBridgeHost({
      databases: [{
        info: { id: "main", title: "Main", capabilities: ["read", "create", "update", "delete"] },
      }],
    });

    host.install();
    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    expect((await database.info()).id).toBe("main");

    const { ids } = await database.documents.createMany([
      { id: "chunk_a", assumeUniqueId: true, set: { type: "wordChunk" } },
      { id: "chunk_b", assumeUniqueId: true, set: { type: "wordChunk" } },
    ]);
    expect(ids).toEqual(["chunk_a", "chunk_b"]);

    const patches = [];
    for (const docId of ids) {
      const snapshot = await database.documents.getAutomergeSnapshot(docId);
      const base = Automerge.load<Record<string, unknown>>(snapshot.binary);
      const changed = Automerge.change(base, (draft) => {
        draft.text = `Text ${docId}`;
      });
      patches.push({
        docId,
        patch: { baseHeads: snapshot.heads, changes: Automerge.getChanges(base, changed) },
      });
    }
    const results = await database.documents.applyAutomergeChangesBatch(patches);
    expect(results).toHaveLength(2);
    expect((await database.documents.get("chunk_b"))?.data.text).toBe("Text chunk_b");

    expect(
      await database.documents.updateMany([
        { docId: "chunk_a", patch: { set: { n: 1 } } },
        { docId: "none", patch: { set: { n: 1 } } },
        { docId: "chunk_a", patch: { set: { n: 2 }, unset: ["type"] } },
      ]),
    ).toEqual({ changed: ["chunk_a"], skipped: ["none"] });
    expect((await database.documents.get("chunk_a"))?.data).toMatchObject({ n: 2 });
    expect(await database.documents.updateMany([])).toEqual({ changed: [], skipped: [] });

    await database.documents.deleteMany(["chunk_a"]);
    expect(await database.documents.updateMany([{ docId: "chunk_a", patch: { set: { n: 3 } } }]))
      .toEqual({ changed: [], skipped: ["chunk_a"] });
    expect(await database.documents.undeleteMany(["none", "chunk_a", "chunk_a"])).toEqual({ changed: ["chunk_a"], skipped: ["none"] });
    expect((await database.documents.get("chunk_a"))?.data).toMatchObject({ n: 2 });
    expect(await database.documents.undeleteMany(["chunk_a"])).toEqual({ changed: [], skipped: ["chunk_a"] });
    await database.documents.deleteMany(["chunk_a"]);
    expect((await database.documents.list()).items.some((doc) => doc.id === "chunk_a")).toBe(false);

    host.dispose();
  });

  it("delivers navigator onDidUpdate pushes emitted by the fake host", async () => {
    const host = createFakeBridgeHost({
      databases: [{
        info: {
          id: "main",
          title: "Main",
          capabilities: ["read", "views"],
        },
      }],
    });

    host.install();
    const session = await createMindooDBAppBridge().connect();
    const navigator = await session.createViewNavigator({
      databaseIds: ["main"],
      definition: {
        id: "tasks-by-status",
        title: "Tasks",
        columns: [{
          name: "status",
          role: "category",
          expression: { kind: "field", path: "status" },
          sorting: "ascending",
        }],
      },
    });

    const updates: Array<{ addedCount: number; removedCount: number }> = [];
    const unsubscribe = navigator.onDidUpdate((stats) => {
      updates.push(stats);
    });

    host.emitViewChanged("navigator-1", { addedCount: 3, removedCount: 1 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(updates).toEqual([{ addedCount: 3, removedCount: 1 }]);

    // Pushes for other navigators are ignored.
    host.emitViewChanged("navigator-999", { addedCount: 9, removedCount: 9 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(updates).toHaveLength(1);

    unsubscribe();
    host.emitViewChanged("navigator-1", { addedCount: 1, removedCount: 0 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(updates).toHaveLength(1);

    host.dispose();
  });
});

describe("evaluating VirtualView navigators", () => {
  it("filters seeded documents with the view definition expression", async () => {
    const { createViewLanguage } = await import("mindoodb-view-language");
    const v = createViewLanguage();
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "teacher_core",
          title: "Core",
          capabilities: ["read", "views"],
        },
        documents: [
          {
            id: "obs_a",
            data: { type: "observation", classGroupId: "cls_a", title: "A" },
          },
          {
            id: "obs_b",
            data: { type: "observation", classGroupId: "cls_b", title: "B" },
          },
          {
            id: "task_a",
            data: {
              type: "task",
              context: { classGroupId: "cls_a" },
              title: "Task A",
            },
          },
        ],
      }],
    });

    const session = await mock.bridge.connect();
    const navigator = await session.createViewNavigator({
      databaseIds: ["teacher_core"],
      categorizationStyle: "category_then_document",
      definition: {
        id: "class-scoped-test-v1",
        title: "Class scoped",
        filter: {
          mode: "expression",
          expression: v.and(
            v.or(
              v.eq(v.field("type"), "observation"),
              v.eq(v.field("type"), "task"),
            ),
            v.eq(
              v.coalesce(v.field("classGroupId"), v.field("context.classGroupId")),
              "cls_a",
            ),
          ),
        },
        columns: [
          {
            name: "type",
            role: "category",
            expression: v.field("type"),
            sorting: "ascending",
          },
          {
            name: "title",
            role: "display",
            expression: v.field("title"),
            sorting: "ascending",
          },
          {
            name: "sourceType",
            role: "display",
            expression: v.field("type"),
          },
        ],
      },
      options: {
        includeCategories: false,
        includeDocuments: true,
        hideEmptyCategories: true,
      },
    });

    await navigator.expandAll();
    const page = await navigator.entriesForward({ limit: 100 });
    const docIds = page.entries
      .filter((entry) => entry.kind === "document")
      .map((entry) => entry.docId)
      .sort();

    expect(docIds).toEqual(["obs_a", "task_a"]);
    await navigator.dispose();
  });

  it("fires onDidUpdate after a write and shows the new document on the next walk", async () => {
    const { createViewLanguage } = await import("mindoodb-view-language");
    const v = createViewLanguage();
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: { id: "main", title: "Main", capabilities: ["read", "create", "views"] },
        documents: [{ id: "task_a", data: { type: "task", title: "A" } }],
      }],
    });

    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const navigator = await session.createViewNavigator({
      databaseIds: ["main"],
      categorizationStyle: "category_then_document",
      definition: {
        id: "tasks-live",
        title: "Tasks",
        columns: [{ name: "title", role: "display", expression: v.field("title"), sorting: "ascending" }],
      },
      options: { includeCategories: false, includeDocuments: true },
    });
    const updates: unknown[] = [];
    navigator.onDidUpdate((stats) => updates.push(stats));

    const created = await database.documents.create({ set: { type: "task", title: "B" } });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(updates).toHaveLength(1);

    await navigator.expandAll();
    const page = await navigator.entriesForward({ limit: 100 });
    expect(page.entries.filter((entry) => entry.kind === "document").map((entry) => entry.docId).sort())
      .toEqual([created.id, "task_a"].sort());
    await navigator.dispose();
  });

  it("supports calendar-style childDocumentsBetween on sorted display columns", async () => {
    const { createViewLanguage } = await import("mindoodb-view-language");
    const v = createViewLanguage();
    const mock = createMockMindooDBAppBridge({
      databases: [{
        info: {
          id: "events",
          title: "Events",
          capabilities: ["read", "views"],
        },
        documents: [
          { id: "evt_before", data: { startsAt: "2026-09-01T00:00:00.000", title: "Before" } },
          { id: "evt_in", data: { startsAt: "2026-10-15T08:00:00.000", title: "In range" } },
          { id: "evt_after", data: { startsAt: "2026-11-20T00:00:00.000", title: "After" } },
        ],
      }],
    });

    const session = await mock.bridge.connect();
    const navigator = await session.createViewNavigator({
      databaseIds: ["events"],
      categorizationStyle: "category_then_document",
      definition: {
        id: "calendar-range-test-v1",
        title: "Calendar",
        columns: [
          {
            name: "calendarBucket",
            role: "category",
            expression: v.literal("calendar"),
            sorting: "ascending",
          },
          {
            name: "calendarStart",
            role: "display",
            expression: v.field("startsAt"),
            sorting: "ascending",
          },
          {
            name: "title",
            role: "display",
            expression: v.field("title"),
          },
        ],
      },
      options: {
        includeCategories: true,
        includeDocuments: true,
        hideEmptyCategories: true,
      },
    });

    const category = await navigator.findCategoryEntryByParts(["calendar"]);
    expect(category).not.toBeNull();
    const entries = await navigator.childDocumentsBetween(category!.key, {
      startKey: "2026-10-01T00:00:00.000",
      endKey: "2026-10-31T23:59:59.999",
    });
    expect(entries.map((entry) => entry.docId)).toEqual(["evt_in"]);
    await navigator.dispose();
  });
});

describe("configured views (launchContext.views)", () => {
  const contacts = [
    ["acme_1", "ACME", "Alice"],
    ["acme_2", "ACME", "Bob"],
    ["globex_1", "Globex", "Carla"],
  ].map(([id, company, name]) => ({ id: id!, data: { form: "contact", company, name } }));

  const view: MindooDBAppResolvedViewDefinition = {
    id: "contacts_by_company",
    description: "Contacts by company",
    categorizationStyle: "category_then_document",
    previewMode: "table",
    sources: [{ origin: "main", databaseId: "main", title: "Main", targetMode: "local", tenantId: "t", databaseName: "main" }],
    filter: { mode: "rules", match: "all", rules: [{ id: "f", field: "form", operator: "eq", value: "contact" }] },
    columns: [
      { id: "company", name: "company", title: "Company", role: "category", expression: { mode: "field", field: "company" }, sorting: "ascending", totalMode: "none", hidden: false },
      { id: "name", name: "name", title: "Name", role: "display", expression: { mode: "field", field: "name" }, sorting: "ascending", totalMode: "none", hidden: false },
    ],
  };

  async function connect() {
    const mock = createMockMindooDBAppBridge({
      launchContext: { views: [view] },
      databases: [{ info: { id: "main", title: "Main", capabilities: ["read", "views"] }, documents: contacts }],
    });
    return await mock.bridge.connect();
  }

  async function entries(navigator: MindooDBAppViewNavigator) {
    await navigator.expandAll();
    const page = await navigator.entriesForward({ limit: 100 });
    return page.entries.map((entry) => (entry.kind === "category" ? `[${String(entry.categoryValue)}]` : entry.columnValues.name));
  }

  it("evaluates the view over the source database's documents", async () => {
    const session = await connect();
    const navigator = await session.openViewNavigator(view.id);
    expect(await entries(navigator)).toEqual(["[ACME]", "Alice", "Bob", "[Globex]", "Carla"]);
  });

  it("applies the open options to every open, each with a navigator of its own", async () => {
    const session = await connect();
    const all = await session.openViewNavigator(view.id);
    const acme = await session.openViewNavigator(view.id, { rootCategoryPath: ["ACME"] });
    const documents = await session.openViewNavigator(view.id, { includeCategories: false });
    expect(acme).not.toBe(all);
    expect(await entries(acme)).toEqual(["Alice", "Bob"]);
    expect(await entries(documents)).toEqual(["Alice", "Bob", "Carla"]);

    // Disposing one leaves the others and later opens working.
    await all.dispose();
    expect(await entries(documents)).toEqual(["Alice", "Bob", "Carla"]);
    expect(await entries(await session.openViewNavigator(view.id))).toEqual(["[ACME]", "Alice", "Bob", "[Globex]", "Carla"]);
  });

  it("opens a view created with createViewNavigator again by its id, with new options", async () => {
    const session = await connect();
    await session.createViewNavigator({
      databaseIds: ["main"],
      categorizationStyle: "category_then_document",
      definition: {
        id: "dynamic",
        title: "Dynamic",
        columns: [
          { name: "company", role: "category", expression: { kind: "field", path: "company" }, sorting: "ascending" },
          { name: "name", role: "display", expression: { kind: "field", path: "name" }, sorting: "ascending" },
        ],
      },
    });
    const globex = await session.openViewNavigator("dynamic", { rootCategoryPath: ["Globex"] });
    expect(await entries(globex)).toEqual(["Carla"]);
  });
});

describe("document history in the mock", () => {
  it("keeps every write as a revision, readable by revision and by time", async () => {
    const mock = createMockMindooDBAppBridge({
      databases: [{ info: { id: "main", title: "Main", capabilities: ["read", "create", "update", "history"] } }],
    });
    const session = await mock.bridge.connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({ set: { title: "one" } });
    await database.documents.update(created.id, { json: { set: [{ path: ["title"], value: "two" }] } });
    await database.documents.update(created.id, { json: { set: [{ path: ["title"], value: "three" }] } });

    const history = await database.documents.listHistory(created.id);
    expect(history).toHaveLength(3);
    expect(history.map((entry) => entry.isCurrent)).toEqual([true, false, false]);
    expect(history[0]!.timestamp).toBeGreaterThan(history[1]!.timestamp);

    const middle = history[1]!;
    expect((await database.documents.getAtRevision(created.id, middle.revisionId)).data?.title).toBe("two");
    expect((await database.documents.getAtRevision(created.id, middle.revisionId, { phase: "before" })).data?.title).toBe("one");
    expect((await database.documents.getAtTimestamp(created.id, middle.timestamp)).data?.title).toBe("two");
    expect((await database.documents.getAtTimestamp(created.id, history[2]!.timestamp - 1)).state).toBe("missing");
  });
});
