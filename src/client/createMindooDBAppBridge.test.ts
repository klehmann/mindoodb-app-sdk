import { afterEach, describe, expect, it, vi } from "vitest";

import { createMindooDBAppBridge } from "./createMindooDBAppBridge";
import type { MindooDBAppBridgePortMessage } from "../types";
import { createViewLanguage } from "../viewLanguage";

describe("createMindooDBAppBridge attachment streaming", () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  it("rejects connect with the host handshake error instead of timing out", async () => {
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:error",
          error: "Application view \"open-items\" references unknown origin \"archive\".",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-bad-view",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    await expect(createMindooDBAppBridge().connect()).rejects.toThrow(
      "Application view \"open-items\" references unknown origin \"archive\".",
    );
  });

  it("forwards optional document decryptionKeyId on create", async () => {
    let createInput: unknown = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.create") {
            createInput = (message.params as { input: unknown }).input;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                id: "doc-1",
                data: {
                  title: "Secret",
                },
                attachments: [],
              },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-create",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await expect(database.documents.create({
      set: {
        title: "Secret",
      },
      decryptionKeyId: "payroll",
    })).resolves.toEqual({
      id: "doc-1",
      data: {
        title: "Secret",
      },
      attachments: [],
    });

    expect(createInput).toEqual({
      set: {
        title: "Secret",
      },
      decryptionKeyId: "payroll",
    });
  });

  it("forwards recipients on create", async () => {
    let createInput: unknown = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.create") {
            createInput = (message.params as { input: unknown }).input;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                id: "doc-1",
                data: {
                  title: "Secret",
                },
                attachments: [],
              },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-create-recipients",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await database.documents.create({
      set: { title: "Secret" },
      recipients: ["cn=Ada/o=Acme"],
    });

    expect(createInput).toEqual({
      set: { title: "Secret" },
      recipients: ["cn=Ada/o=Acme"],
    });
  });

  it("forwards recipientOptions.includeSelf on create", async () => {
    let createInput: unknown = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.create") {
            createInput = (message.params as { input: unknown }).input;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                id: "doc-1",
                data: { title: "Handoff" },
                attachments: [],
              },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-create-include-self",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await database.documents.create({
      set: { title: "Handoff" },
      recipients: ["cn=Bob/o=Acme"],
      recipientOptions: { includeSelf: false },
    });

    expect(createInput).toEqual({
      set: { title: "Handoff" },
      recipients: ["cn=Bob/o=Acme"],
      recipientOptions: { includeSelf: false },
    });
  });

  it("forwards addRecipients and removeRecipients", async () => {
    let addParams: unknown;
    let removeParams: unknown;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.addRecipients") {
            addParams = message.params;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                id: "doc-1",
                data: {
                  _encryptFor: {
                    "cn=Ada/o=Acme": { kind: "user" },
                    "cn=Bob/o=Acme": { kind: "user" },
                  },
                },
                attachments: [],
              },
            });
            return;
          }
          if (message.method === "documents.removeRecipients") {
            removeParams = message.params;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                id: "doc-1",
                data: { _encryptFor: { "cn=Ada/o=Acme": { kind: "user" } } },
                attachments: [],
              },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-recipient-mutators",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await database.documents.addRecipients("doc-1", ["cn=Bob/o=Acme"]);
    await database.documents.removeRecipients("doc-1", ["cn=Bob/o=Acme"]);

    expect(addParams).toEqual({
      databaseId: "main",
      docId: "doc-1",
      recipients: ["cn=Bob/o=Acme"],
    });
    expect(removeParams).toEqual({
      databaseId: "main",
      docId: "doc-1",
      recipients: ["cn=Bob/o=Acme"],
    });
  });

  it("lists create keys and directory users", async () => {
    const methods: string[] = [];
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          // The session asks for the device on connect (downloads to the share sheet).
          if (message.method === "session.getDevice") {
            return;
          }
          methods.push(message.method);
          if (message.method === "documents.listCreateKeys") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: [
                { keyId: "default", isDefault: true },
                { keyId: "$publicinfos", isDefault: false },
              ],
            });
            return;
          }
          if (message.method === "directory.listUsers") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: ["cn=Ada/o=Acme"],
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-list-keys",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await expect(database.documents.listCreateKeys()).resolves.toEqual([
      { keyId: "default", isDefault: true },
      { keyId: "$publicinfos", isDefault: false },
    ]);
    await expect(database.directory.listUsers()).resolves.toEqual(["cn=Ada/o=Acme"]);
    expect(methods).toEqual(["documents.listCreateKeys", "directory.listUsers"]);
  });

  it("falls back to getDefaultCreateKeyId when listCreateKeys is missing", async () => {
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.listCreateKeys") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "error",
              id: message.id,
              error: { code: "method-not-found", message: "Unknown method." },
            });
            return;
          }
          if (message.method === "documents.getDefaultCreateKeyId") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: "$publicinfos",
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-list-keys-fallback",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await expect(database.documents.listCreateKeys()).resolves.toEqual([
      { keyId: "$publicinfos", isDefault: true },
    ]);
  });

  it("forwards optional caller-provided document id on create", async () => {
    let createInput: unknown = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.create") {
            createInput = (message.params as { input: unknown }).input;
            const input = (message.params as { input: { id?: string } }).input;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                id: input.id ?? "doc-generated",
                data: {
                  title: "Settings",
                },
                attachments: [],
              },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-create-id",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await expect(database.documents.create({
      id: "appsettings",
      set: {
        title: "Settings",
      },
      decryptionKeyId: "payroll",
    })).resolves.toEqual({
      id: "appsettings",
      data: {
        title: "Settings",
      },
      attachments: [],
    });

    expect(createInput).toEqual({
      id: "appsettings",
      set: {
        title: "Settings",
      },
      decryptionKeyId: "payroll",
    });
  });

  it("passes idPrefix through unchanged to the host", async () => {
    let createInput: unknown = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.create") {
            createInput = (message.params as { input: unknown }).input;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                id: "cls_0000000000000000000001",
                data: { title: "5b" },
                attachments: [],
              },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-create-prefix",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    const created = await database.documents.create({
      idPrefix: "cls",
      set: { title: "5b" },
    });
    expect(created.id).toBe("cls_0000000000000000000001");

    // The host generates the id, so the SDK must NOT rewrite the input.
    expect(createInput).toEqual({
      idPrefix: "cls",
      set: { title: "5b" },
    });
  });

  it("forwards documents.list idPrefix in the request params unchanged", async () => {
    let listParams: unknown = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.list") {
            listParams = message.params;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { items: [], nextCursor: null },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-list-prefix",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await database.documents.list({ idPrefix: "cls", metadataOnly: true });

    expect(listParams).toEqual({
      databaseId: "main",
      query: { idPrefix: "cls", metadataOnly: true },
    });
  });

  it("forwards documents.listInaccessible in the request params unchanged", async () => {
    let listParams: unknown = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          if (message.method === "session.openDatabase") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }
          if (message.method === "documents.listInaccessible") {
            listParams = message.params;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { items: [] },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-list-inaccessible",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await database.documents.listInaccessible({ idPrefix: "dbsettings" });

    expect(listParams).toEqual({
      databaseId: "main",
      query: { idPrefix: "dbsettings" },
    });
  });

  it("sends the revision phase and head list on history reads", async () => {
    const requestParams = new Map<string, unknown>();
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          requestParams.set(message.method, message.params);
          port.postMessage({
            protocol: "mindoodb-app-bridge",
            kind: "success",
            id: message.id,
            result: message.method === "session.openDatabase"
              ? { ok: true }
              : { id: "doc-1", state: "exists", data: {}, attachments: [] },
          });
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-history-phase",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");
    await database.documents.getAtRevision("doc-1", "rev-merge", { phase: "before" });
    await database.documents.getAtHeads("doc-1", ["rev-a", "rev-b"]);

    expect(requestParams.get("documents.history.getAtRevision")).toEqual({
      databaseId: "main",
      docId: "doc-1",
      revisionId: "rev-merge",
      phase: "before",
    });
    expect(requestParams.get("documents.history.getAtHeads")).toEqual({
      databaseId: "main",
      docId: "doc-1",
      headIds: ["rev-a", "rev-b"],
    });

    // Callers that omit the option must keep the host's "after" default.
    await database.documents.getAtRevision("doc-1", "rev-merge");
    expect(requestParams.get("documents.history.getAtRevision")).toEqual({
      databaseId: "main",
      docId: "doc-1",
      revisionId: "rev-merge",
      phase: undefined,
    });
  });

  it("streams attachment uploads and downloads over the bridge port", async () => {
    let writeChunk: Uint8Array | null = null;
    let readRequests = 0;
    let removedAttachmentName: string | null = null;
    let readStreamParams: unknown = null;

    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind === "request") {
            if (message.method === "session.openDatabase") {
              port.postMessage({
                protocol: "mindoodb-app-bridge",
                kind: "success",
                id: message.id,
                result: { ok: true },
              });
              return;
            }
            if (message.method === "attachments.openWriteStream") {
              port.postMessage({
                protocol: "mindoodb-app-bridge",
                kind: "success",
                id: message.id,
                result: { streamId: "write-1" },
              });
              return;
            }
            if (message.method === "attachments.list") {
              port.postMessage({
                protocol: "mindoodb-app-bridge",
                kind: "success",
                id: message.id,
                result: [{
                  attachmentId: "attachment-1",
                  fileName: "hello.txt",
                  mimeType: "text/plain",
                  size: 3,
                }],
              });
              return;
            }
            if (message.method === "attachments.remove") {
              removedAttachmentName = (message.params as { attachmentName: string }).attachmentName;
              port.postMessage({
                protocol: "mindoodb-app-bridge",
                kind: "success",
                id: message.id,
                result: { ok: true },
              });
              return;
            }
            if (message.method === "attachments.openReadStream") {
              readStreamParams = message.params;
              port.postMessage({
                protocol: "mindoodb-app-bridge",
                kind: "success",
                id: message.id,
                result: { streamId: "read-1" },
              });
              return;
            }
          }

          if (message.kind === "stream-write") {
            writeChunk = new Uint8Array(message.chunk);
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "stream-ack",
              streamId: message.streamId,
            });
            return;
          }

          if (message.kind === "stream-close") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "stream-ack",
              streamId: message.streamId,
            });
            return;
          }

          if (message.kind === "stream-read") {
            readRequests += 1;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "stream-chunk",
              streamId: message.streamId,
              chunk: readRequests === 1 ? Uint8Array.from([1, 2, 3]).buffer : undefined,
              done: readRequests !== 1,
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-1",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const database = await session.openDatabase("main");

    const writable = await database.attachments.openWriteStream("doc-1", "hello.txt", "text/plain");
    await writable.write(Uint8Array.from([9, 8, 7]));
    await writable.close();

    expect(writeChunk).toEqual(Uint8Array.from([9, 8, 7]));

    await expect(database.attachments.list("doc-1")).resolves.toEqual([{
      attachmentId: "attachment-1",
      fileName: "hello.txt",
      mimeType: "text/plain",
      size: 3,
    }]);
    await expect(database.attachments.remove("doc-1", "hello.txt")).resolves.toEqual({ ok: true });
    expect(removedAttachmentName).toBe("hello.txt");

    const readable = await database.attachments.openReadStream("doc-1", "attachment-1", { revisionId: "rev-1" });
    expect(readStreamParams).toEqual(expect.objectContaining({
      docId: "doc-1",
      attachmentName: "attachment-1",
      revisionId: "rev-1",
    }));
    await expect(readable.read()).resolves.toEqual(Uint8Array.from([1, 2, 3]));
    await expect(readable.read()).resolves.toBeNull();
  });

  it("supports navigator-based view operations over the bridge port", async () => {
    const v = createViewLanguage<{ employee: string; hours: number; rate: number; workDate: string }>();
    const requests: string[] = [];
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }
          requests.push(message.method);
          if (message.method === "session.createViewNavigator") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { navigatorId: "navigator-1", viewCursor: "view-cursor-0" },
            });
            return;
          }
          if (message.method === "viewNavigators.refresh") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { viewCursor: "view-cursor-1" },
            });
            return;
          }
          if (message.method === "viewNavigators.entries.forward") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                entries: [{
                  key: "1",
                  kind: "category",
                  level: 0,
                  origin: "main",
                  docId: null,
                  parentKey: null,
                  categoryPath: ["Ada"],
                  columnValues: { employee: "Ada" },
                  descendantDocumentCount: 1,
                  childCategoryCount: 0,
                  childDocumentCount: 1,
                  position: "1",
                  expanded: true,
                  selected: false,
                  isVisible: true,
                }],
                nextPosition: null,
                hasMore: false,
              },
            });
            return;
          }
          if (message.method === "viewNavigators.current.get" || message.method === "viewNavigators.category.findByParts" || message.method === "viewNavigators.pos.get") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                key: "1",
                kind: "category",
                level: 0,
                origin: "main",
                docId: null,
                parentKey: null,
                categoryPath: ["Ada"],
                columnValues: { employee: "Ada" },
                descendantDocumentCount: 1,
                childCategoryCount: 0,
                childDocumentCount: 1,
                position: "1",
                expanded: true,
                selected: false,
                isVisible: true,
              },
            });
            return;
          }
          if (message.method === "viewNavigators.goto.first" || message.method === "viewNavigators.selection.isSelected") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: message.method === "viewNavigators.goto.first" ? true : false,
            });
            return;
          }
          if (message.method === "viewNavigators.selection.get") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { selectAllByDefault: false, entryKeys: [] },
            });
            return;
          }
          if (message.method === "viewNavigators.expansion.get") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { expandAllByDefault: true, expandLevel: 0, entryKeys: [] },
            });
            return;
          }
          if (
            message.method === "viewNavigators.selection.select"
            || message.method === "viewNavigators.selection.set"
            || message.method === "viewNavigators.expansion.expandAll"
            || message.method === "viewNavigators.expansion.set"
            || message.method === "viewNavigators.dispose"
          ) {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: undefined,
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-2",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const navigator = await session.createViewNavigator({
      databaseIds: ["main"],
      definition: {
        title: "Hours by employee",
        columns: [
          { name: "employee", title: "Employee", role: "category", expression: v.field("employee"), sorting: "ascending" },
          {
            name: "amount",
            title: "Amount",
            role: "display",
            expression: v.let(
              { hours: v.toNumber(v.field("hours")), rate: v.toNumber(v.field("rate")) },
              ({ hours, rate }) => v.mul(v.coalesce(hours, v.number(0)), v.coalesce(rate, v.number(0))),
            ),
            sorting: "descending",
          },
        ],
        filter: {
          mode: "expression",
          expression: v.gt(v.toNumber(v.field("hours")), v.number(0)),
        },
        defaultExpand: "expanded",
      },
    });
    expect(await navigator.getViewCursor()).toBe("view-cursor-0");

    const page = await navigator.entriesForward({ limit: 25 });
    const moved = await navigator.gotoFirst();
    const current = await navigator.getCurrentEntry();
    const category = await navigator.findCategoryEntryByParts(["Ada"]);
    const sameCategory = await navigator.getPos("1");
    await navigator.select("main", "doc-1");
    const selected = await navigator.isSelected("main", "doc-1");
    const selection = await navigator.getSelectionState();
    await navigator.setSelectionState({ selectAllByDefault: false, entryKeys: [] });
    const expansion = await navigator.getExpansionState();
    await navigator.expandAll();
    await navigator.setExpansionState({ expandAllByDefault: true, expandLevel: 0, entryKeys: [] });
    await expect(navigator.refresh()).resolves.toBe("view-cursor-1");
    await navigator.dispose();

    expect(page.entries).toHaveLength(1);
    expect(moved).toBe(true);
    expect(current?.key).toBe("1");
    expect(category?.key).toBe("1");
    expect(sameCategory?.key).toBe("1");
    expect(selected).toBe(false);
    expect(selection).toEqual({ selectAllByDefault: false, entryKeys: [] });
    expect(expansion).toEqual({ expandAllByDefault: true, expandLevel: 0, entryKeys: [] });
    expect(requests).toEqual(expect.arrayContaining([
      "session.createViewNavigator",
      "viewNavigators.entries.forward",
      "viewNavigators.goto.first",
      "viewNavigators.current.get",
      "viewNavigators.category.findByParts",
      "viewNavigators.pos.get",
      "viewNavigators.selection.select",
      "viewNavigators.selection.isSelected",
      "viewNavigators.selection.get",
      "viewNavigators.selection.set",
      "viewNavigators.expansion.get",
      "viewNavigators.expansion.expandAll",
      "viewNavigators.expansion.set",
      "viewNavigators.refresh",
      "viewNavigators.dispose",
    ]));
  });

  it("exposes host theme, viewport, and ui preferences with live update events", async () => {
    let bridgePort: MessagePort | null = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        bridgePort = port;
        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }

          if (message.method === "session.getLaunchContext") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                appId: "timerecords",
                appInstanceId: "app-1",
                launchId: "launch-theme",
                runtime: "iframe",
                theme: {
                  mode: "dark",
                  preset: "mindoo",
                },
                viewport: {
                  width: 960,
                  height: 640,
                },
                uiPreferences: {
                  iosMultitaskingOptimized: false,
                  reduceMotion: false,
                },
                locale: "en",
                user: {
                  id: "user-1",
                  username: "Jane Doe",
                },
                launchParameters: {},
              },
            });
            return;
          }

          if (message.method === "session.disconnect") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-theme",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const themeChanges: Array<{ mode: string; preset: string }> = [];
    const viewportChanges: Array<{ width: number; height: number }> = [];
    const uiPreferencesChanges: Array<{ iosMultitaskingOptimized: boolean; reduceMotion: boolean }> = [];
    const localeChanges: string[] = [];
    const unsubscribe = session.onThemeChange((theme) => {
      themeChanges.push(theme);
    });
    const unsubscribeViewport = session.onViewportChange((viewport) => {
      viewportChanges.push(viewport);
    });
    const unsubscribeUiPreferences = session.onUiPreferencesChange((uiPreferences) => {
      uiPreferencesChanges.push(uiPreferences);
    });
    const unsubscribeLocale = session.onLocaleChange((locale) => {
      localeChanges.push(locale);
    });

    await expect(session.getLaunchContext()).resolves.toMatchObject({
      appId: "timerecords",
      theme: {
        mode: "dark",
        preset: "mindoo",
      },
      viewport: {
        width: 960,
        height: 640,
      },
      uiPreferences: {
        iosMultitaskingOptimized: false,
        reduceMotion: false,
      },
      locale: "en",
    });

    if (!bridgePort) {
      throw new Error("Expected the host bridge port to be captured.");
    }

    const hostPort = bridgePort as MessagePort;

    hostPort.postMessage({
      protocol: "mindoodb-app-bridge",
      kind: "theme-changed",
      theme: {
        mode: "light",
        preset: "nora",
      },
    });
    hostPort.postMessage({
      protocol: "mindoodb-app-bridge",
      kind: "viewport-changed",
      viewport: {
        width: 720,
        height: 480,
      },
    });
    hostPort.postMessage({
      protocol: "mindoodb-app-bridge",
      kind: "ui-preferences-changed",
      uiPreferences: {
        iosMultitaskingOptimized: true,
        reduceMotion: true,
      },
    });
    hostPort.postMessage({
      protocol: "mindoodb-app-bridge",
      kind: "locale-changed",
      locale: "de",
    });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(themeChanges).toEqual([{
      mode: "light",
      preset: "nora",
    }]);
    expect(viewportChanges).toEqual([{
      width: 720,
      height: 480,
    }]);
    expect(uiPreferencesChanges).toEqual([{
      iosMultitaskingOptimized: true,
      reduceMotion: true,
    }]);
    expect(localeChanges).toEqual(["de"]);

    unsubscribe();
    unsubscribeViewport();
    unsubscribeUiPreferences();
    unsubscribeLocale();
    await session.disconnect();
  });

  it("routes host-rendered menu requests over the bridge", async () => {
    let capturedShowParams: unknown = null;
    let hideCalled = false;

    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }

          if (message.method === "menus.show") {
            capturedShowParams = message.params;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: {
                action: "selected",
                itemId: "rename",
              },
            });
            return;
          }

          if (message.method === "menus.hide") {
            hideCalled = true;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
            return;
          }

          if (message.method === "session.disconnect") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-menu",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    await expect(session.menus.show({
      anchor: {
        type: "point",
        x: 120,
        y: 48,
      },
      kind: "context",
      items: [
        {
          id: "rename",
          label: "Rename",
        },
      ],
    })).resolves.toEqual({
      action: "selected",
      itemId: "rename",
    });

    expect(capturedShowParams).toEqual({
      anchor: {
        type: "point",
        x: 120,
        y: 48,
      },
      kind: "context",
      items: [
        {
          id: "rename",
          label: "Rename",
        },
      ],
    });

    await session.menus.hide();
    expect(hideCalled).toBe(true);
    await session.disconnect();
  });

  it("routes host-owned drag requests over the bridge", async () => {
    const { MINIMAL_DRAG_PREVIEW_PNG } = await import("../drag");
    let capturedStart: unknown = null;
    let capturedProfile: unknown = null;
    let hoverReported = false;

    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort | undefined;
        if (!port) {
          throw new Error("Expected bridge connection port transfer.");
        }

        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") {
            return;
          }

          if (message.method === "drag.setProfile") {
            capturedProfile = message.params;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: null,
            });
            return;
          }

          if (message.method === "drag.start") {
            capturedStart = message.params;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { action: "copied" },
            });
            return;
          }

          if (message.method === "drag.reportHover") {
            hoverReported = true;
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: null,
            });
            return;
          }

          if (message.method === "session.disconnect") {
            port.postMessage({
              protocol: "mindoodb-app-bridge",
              kind: "success",
              id: message.id,
              result: { ok: true },
            });
          }
        });
        port.start();
        port.postMessage({
          protocol: "mindoodb-app-bridge",
          type: "mindoodb-app:connected",
        });
      },
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        parent: host,
        opener: null,
        location: {
          search: "?mindoodbAppLaunchId=launch-drag",
        },
        setTimeout,
        clearTimeout,
      },
      configurable: true,
    });

    const session = await createMindooDBAppBridge().connect();
    const drops: Array<Record<string, string>> = [];
    await session.drag.setProfile({
      accepts: ["text/plain", "text/markdown"],
      onDrop: (event) => {
        drops.push(event.items);
      },
    });
    await expect(session.drag.start({
      offers: [{ type: "text/plain", data: "hello" }],
      preview: {
        png: MINIMAL_DRAG_PREVIEW_PNG.buffer.slice(0),
        width: 80,
        height: 32,
        hotspotX: 4,
        hotspotY: 4,
      },
      pointer: { x: 10, y: 12 },
    })).resolves.toEqual({ action: "copied" });
    expect(capturedProfile).toEqual({ accepts: ["text/plain", "text/markdown"] });
    expect(capturedStart).toMatchObject({
      offers: [{ type: "text/plain", data: "hello" }],
      pointer: { x: 10, y: 12 },
    });
    expect(hoverReported).toBe(false);
    await session.disconnect();
  });
});

describe("mock session incoming content", () => {
  it("delivers emitted content once the app registers a handler", async () => {
    const { createMockMindooDBAppSession } = await import("../testing/index");
    const mock = createMockMindooDBAppSession();
    const result = mock.emitIncomingContent({
      acceptId: "attach",
      items: [{ file: new Blob(["abc"], { type: "text/plain" }), path: "a.txt" }, { url: "https://example.com" }],
    });
    mock.session.onIncomingContent(async (content) => {
      const first = await content.items[0]!.readText();
      return { status: "accepted", message: `${first}|${content.items[1]!.kind}` };
    });
    await expect(result).resolves.toEqual({ status: "accepted", message: "abc|url" });
  });
});

describe("openDatabase with timeTravelDate", () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  function hostAnswering(result: unknown) {
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort;
        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind === "request" && message.method === "session.openDatabase") {
            port.postMessage({ protocol: "mindoodb-app-bridge", kind: "success", id: message.id, result });
          }
        });
        port.start();
        port.postMessage({ protocol: "mindoodb-app-bridge", type: "mindoodb-app:connected" });
      },
    };
    Object.defineProperty(globalThis, "window", {
      value: { parent: host, opener: null, location: { search: "?mindoodbAppLaunchId=launch-tt" }, setTimeout, clearTimeout },
      configurable: true,
    });
  }

  it("refuses rather than returning live data when the host ignores the option", async () => {
    hostAnswering({ ok: true });
    const session = await createMindooDBAppBridge().connect();
    await expect(session.openDatabase("main", { timeTravelDate: Date.now() })).rejects.toThrow(/cannot open a database at a past date/);
  });

  it("rejects an invalid date before asking the host", async () => {
    hostAnswering({ ok: true });
    const session = await createMindooDBAppBridge().connect();
    await expect(session.openDatabase("main", { timeTravelDate: new Date("nope") })).rejects.toThrow(/valid date/);
  });
});

describe("createMindooDBAppBridge safe area", () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });

  it("updates many documents in one call, or one by one on older hosts", async () => {
    const calls: { method: string; params: any }[] = [];
    let supported = true;
    let mayRead = true;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort;
        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request") return;
          const params = message.params as any;
          calls.push({ method: message.method, params });
          const answer = (part: object) => port.postMessage({ protocol: "mindoodb-app-bridge", id: message.id, ...part });
          const fail = (code: string) => answer({ kind: "error", error: { code, message: code } });
          if (message.method === "documents.updateMany") {
            if (supported) answer({ kind: "success", result: { changed: ["a"], skipped: ["b"] } });
            else fail("method-not-found");
          } else if (message.method === "documents.undeleteMany") {
            if (supported) answer({ kind: "success", result: { changed: ["a"], skipped: ["b"] } });
            else fail("method-not-found");
          } else if (message.method === "documents.undelete" && params.docId === "gone") fail("Document gone not found");
          else if (message.method === "documents.get") {
            if (mayRead) answer({ kind: "success", result: ["gone", "deleted"].includes(params.docId) ? null : { id: params.docId } });
            else fail("forbidden");
          } else if (message.method === "documents.update" && params.docId === "locked") fail("access-denied");
          else answer({ kind: "success", result: { id: params?.docId } });
        });
        port.start();
        port.postMessage({ protocol: "mindoodb-app-bridge", type: "mindoodb-app:connected" });
      },
    };
    Object.defineProperty(globalThis, "window", {
      value: { parent: host, opener: null, location: { search: "?mindoodbAppLaunchId=launch-many" }, setTimeout, clearTimeout },
      configurable: true,
    });
    const session = await createMindooDBAppBridge().connect();
    const { documents } = await session.openDatabase("main");
    const updates = ["a", "gone", "a", "c"].map((docId, n) => ({ docId, patch: { set: { n } } }));
    const methods = () => calls.splice(0).map((call) => call.method.replace("documents.", ""));
    calls.length = 0;

    expect(await documents.updateMany([])).toEqual({ changed: [], skipped: [] });
    expect(calls).toEqual([]);
    expect(await documents.updateMany(updates)).toEqual({ changed: ["a"], skipped: ["b"] });
    expect(calls.splice(0)).toEqual([{ method: "documents.updateMany", params: { databaseId: "main", updates } }]);

    supported = false;
    expect(await documents.updateMany(updates)).toEqual({ changed: ["a", "c"], skipped: ["gone"] });
    expect(methods()).toEqual(["updateMany", "get", "update", "get", "update", "get", "update"]);
    await expect(documents.updateMany([{ docId: "locked", patch: {} }, ...updates])).rejects.toThrow("access-denied");
    expect(methods()).toEqual(["updateMany", "get", "update"]);
    supported = true;
    expect(await documents.undeleteMany([])).toEqual({ changed: [], skipped: [] });
    expect(await documents.undeleteMany(["a", "b"])).toEqual({ changed: ["a"], skipped: ["b"] });
    expect(calls.splice(0)).toEqual([{ method: "documents.undeleteMany", params: { databaseId: "main", docIds: ["a", "b"] } }]);
    supported = false;
    expect(await documents.undeleteMany(["deleted", "a", "gone", "deleted"])).toEqual({ changed: ["deleted"], skipped: ["a", "gone"] });
    expect(methods()).toEqual(["undeleteMany", "get", "undelete", "get", "get", "undelete"]);
    mayRead = false;
    expect(await documents.updateMany(updates.slice(2))).toEqual({ changed: ["a", "c"], skipped: [] });
    await session.disconnect();
  });

  /** A host that answers `session.setEdgeToEdge` (or not) and can push viewport changes. */
  function connectTo(launchId: string, supportsEdgeToEdge: boolean) {
    const variables = new Map<string, string>();
    Object.defineProperty(globalThis, "document", {
      value: {
        documentElement: { style: { setProperty: (name: string, value: string) => variables.set(name, value) } },
        addEventListener() {},
        removeEventListener() {},
      },
      configurable: true,
    });
    let hostPort: MessagePort | null = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort;
        hostPort = port;
        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request" || message.method !== "session.setEdgeToEdge") return;
          port.postMessage(
            supportsEdgeToEdge
              ? {
                  protocol: "mindoodb-app-bridge",
                  kind: "success",
                  id: message.id,
                  result: {
                    enabled: true,
                    viewport: { width: 402, height: 874, safeAreaInsets: { top: 62, right: 0, bottom: 34, left: 0 } },
                  },
                }
              : {
                  protocol: "mindoodb-app-bridge",
                  kind: "error",
                  id: message.id,
                  error: { code: "method-not-found", message: "Unknown method." },
                },
          );
        });
        port.start();
        port.postMessage({ protocol: "mindoodb-app-bridge", type: "mindoodb-app:connected" });
      },
    };
    Object.defineProperty(globalThis, "window", {
      value: { parent: host, opener: null, location: { search: `?mindoodbAppLaunchId=${launchId}` }, setTimeout, clearTimeout },
      configurable: true,
    });
    return { variables, hostPort: () => hostPort as MessagePort | null };
  }

  it("starts the CSS variables at 0px, applies the host's insets and follows viewport changes", async () => {
    const { variables, hostPort } = connectTo("launch-safe-area", true);
    const session = await createMindooDBAppBridge().connect();
    expect(variables.get("--mindoodb-safe-area-top")).toBe("0px");
    expect(variables.get("--mindoodb-safe-area-bottom")).toBe("0px");

    await expect(session.setEdgeToEdge(true)).resolves.toBe(true);
    expect(variables.get("--mindoodb-safe-area-top")).toBe("62px");
    expect(variables.get("--mindoodb-safe-area-bottom")).toBe("34px");

    hostPort()!.postMessage({
      protocol: "mindoodb-app-bridge",
      kind: "viewport-changed",
      viewport: { width: 874, height: 402, safeAreaInsets: { top: 0, right: 62, bottom: 21, left: 62 } },
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(variables.get("--mindoodb-safe-area-top")).toBe("0px");
    expect(variables.get("--mindoodb-safe-area-left")).toBe("62px");
    expect(variables.get("--mindoodb-safe-area-bottom")).toBe("21px");
  });

  it("answers false on hosts without edge-to-edge and leaves the variables at 0px", async () => {
    const { variables } = connectTo("launch-safe-area-old", false);
    const session = await createMindooDBAppBridge().connect();
    await expect(session.setEdgeToEdge(true)).resolves.toBe(false);
    expect(variables.get("--mindoodb-safe-area-top")).toBe("0px");
  });
});

describe("createMindooDBAppBridge floating window", () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  /** A host that answers `session.setFloating` (or not) and can push floating changes. */
  function connectTo(launchId: string, supported: boolean) {
    const requests: unknown[] = [];
    let hostPort: MessagePort | null = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort;
        hostPort = port;
        port.addEventListener("message", (event: MessageEvent<MindooDBAppBridgePortMessage>) => {
          const message = event.data;
          if (message.kind !== "request" || message.method !== "session.setFloating") return;
          requests.push(message.params);
          port.postMessage(
            supported
              ? { protocol: "mindoodb-app-bridge", kind: "success", id: message.id, result: { supported: true } }
              : {
                  protocol: "mindoodb-app-bridge",
                  kind: "error",
                  id: message.id,
                  error: { code: "method-not-found", message: "Unknown method." },
                },
          );
        });
        port.start();
        port.postMessage({ protocol: "mindoodb-app-bridge", type: "mindoodb-app:connected" });
      },
    };
    Object.defineProperty(globalThis, "window", {
      value: { parent: host, opener: null, location: { search: `?mindoodbAppLaunchId=${launchId}` }, setTimeout, clearTimeout },
      configurable: true,
    });
    return { requests, hostPort: () => hostPort as MessagePort | null };
  }

  it("asks the host, drops a bad aspect ratio and reports floating changes", async () => {
    const { requests, hostPort } = connectTo("launch-float", true);
    const session = await createMindooDBAppBridge().connect();
    await expect(session.setFloating({ enabled: true, aspectRatio: 16 / 9 })).resolves.toBe(true);
    await expect(session.setFloating({ enabled: false, aspectRatio: -1 })).resolves.toBe(true);
    expect(requests).toEqual([{ enabled: true, aspectRatio: 16 / 9 }, { enabled: false }]);

    const seen: boolean[] = [];
    session.onFloatingChange((floating) => seen.push(floating));
    hostPort()?.postMessage({ protocol: "mindoodb-app-bridge", kind: "floating-changed", floating: true });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(seen).toEqual([true]);
  });

  it("resolves false on hosts that predate it", async () => {
    connectTo("launch-float-old", false);
    const session = await createMindooDBAppBridge().connect();
    await expect(session.setFloating({ enabled: true })).resolves.toBe(false);
  });
});

describe("documents the user took changes back from", () => {
  const event = { databaseId: "main", documents: [{ docId: "doc-1", outcome: "removed" as const }] };

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, "window");
  });

  function connectTo(launchId: string, known: boolean) {
    const requests: string[] = [];
    let hostPort: MessagePort | null = null;
    const host = {
      postMessage(_message: unknown, _targetOrigin?: string, transfer?: Transferable[]) {
        const port = transfer?.[0] as MessagePort;
        hostPort = port;
        port.addEventListener("message", ({ data }: MessageEvent<MindooDBAppBridgePortMessage>) => {
          if (data.kind !== "request") return;
          requests.push(data.method);
          port.postMessage({
            protocol: "mindoodb-app-bridge",
            id: data.id,
            ...(known
              ? { kind: "success", result: { ok: true } }
              : { kind: "error", error: { code: "method-not-found", message: "Unknown method." } }),
          });
        });
        port.start();
        port.postMessage({ protocol: "mindoodb-app-bridge", type: "mindoodb-app:connected" });
      },
    };
    Object.defineProperty(globalThis, "window", {
      value: { parent: host, opener: null, location: { search: `?mindoodbAppLaunchId=${launchId}` }, setTimeout, clearTimeout },
      configurable: true,
    });
    return { requests, push: () => hostPort?.postMessage({ protocol: "mindoodb-app-bridge", kind: "documents-reverted", ...event }) };
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  it("tells the host once that it listens, and passes the event on until unsubscribed", async () => {
    const { requests, push } = connectTo("launch-reverted", true);
    const session = await createMindooDBAppBridge().connect();
    const first: unknown[] = [];
    const second: unknown[] = [];
    const stop = session.onDocumentsReverted((seen) => first.push(seen));
    session.onDocumentsReverted((seen) => second.push(seen));
    push();
    await settle();
    expect(requests.filter((method) => method === "session.watchDocumentsReverted")).toHaveLength(1);
    stop();
    push();
    await settle();
    expect(first).toEqual([event]);
    expect(second).toEqual([event, event]);
  });

  it("is silent on hosts that predate it", async () => {
    connectTo("launch-reverted-old", false);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const session = await createMindooDBAppBridge().connect();
    session.onDocumentsReverted(() => undefined);
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });
});
