/** @vitest-environment jsdom */
/** `session.apps` (sending to other apps) and incoming content from apps, in both mocks. */
import { describe, expect, it } from "vitest";

import { createMindooDBAppBridge } from "../client/createMindooDBAppBridge";
import { parseMindooDBAppDocumentReference, toSendPayload } from "../client/sendToApp";
import type { MindooDBAppIncomingContent, MindooDBAppSendTarget } from "../types";
import { createFakeBridgeHost, createMockMindooDBAppSession } from "./index";

const chat: MindooDBAppSendTarget = {
  targetId: "t1",
  appId: "mindoodb-app-chat",
  label: "Mindoo Chat",
  action: "Put in a chat message (draft)",
  acceptId: "draft",
  sameTenant: true,
  running: false,
  self: false,
};

describe("session.apps", () => {
  it("checks what is sent and reads the files", async () => {
    await expect(toSendPayload({})).rejects.toThrow(/Nothing to send/);
    await expect(toSendPayload({ offers: [{ type: "markdown", data: "x" }] })).rejects.toThrow(/not a MIME type/);
    await expect(
      toSendPayload({ offers: [{ type: "text/plain", data: "a" }, { type: "TEXT/PLAIN", data: "b" }] }),
    ).rejects.toThrow(/once/);
    await expect(toSendPayload({ files: [{ name: "a/b.pdf", type: "application/pdf", read: () => new Uint8Array() }] })).rejects.toThrow(
      /without/,
    );
    const payload = await toSendPayload({
      offers: [{ type: "Text/Markdown", data: "**Offer**" }],
      files: [{ name: "Offer.pdf", type: "application/pdf", read: async () => new Uint8Array([37, 80, 68, 70]) }],
      source: { databaseId: "docs", docId: "d1" },
      hints: { people: [{ email: " paul@example.com ", role: "from" }, { name: "" }], subject: "Offer", date: "" },
    });
    expect(payload.hints).toEqual({ people: [{ email: "paul@example.com", role: "from" }], subject: "Offer" });
    expect(payload.offers).toEqual([{ type: "text/markdown", data: "**Offer**" }]);
    expect(payload.files.map((file) => [file.name, file.type, file.data.byteLength])).toEqual([["Offer.pdf", "application/pdf", 4]]);
    expect(payload.source).toEqual({ databaseId: "docs", docId: "d1" });
    expect(payload.background).toBeUndefined();
    expect((await toSendPayload({ offers: [{ type: "text/plain", data: "a" }], targetId: "t1", background: true })).background).toBe(true);
  });

  it("lists targets and records sends in the mock session (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: [] });
    const session = await mock.bridge.connect();
    expect(await session.apps.targets({ types: ["text/markdown"] })).toEqual([]);
    mock.apps.setTargets([chat]);
    expect(await session.apps.targets({ types: ["text/markdown"] })).toEqual([chat]);
    mock.apps.answerSend({ status: "accepted", target: { appId: chat.appId, label: chat.label }, reply: [{ type: "text/uri-list", data: "https://x/y" }] });
    const result = await session.apps.send({ offers: [{ type: "text/plain", data: "Hello" }], targetId: "t1" });
    expect(result.reply).toEqual([{ type: "text/uri-list", data: "https://x/y" }]);
    expect(await session.apps.send({ offers: [{ type: "text/plain", data: "x" }], targetId: "gone" })).toMatchObject({ status: "unavailable" });
    expect(mock.apps.sent().map((entry) => entry.targetId)).toEqual(["t1", "gone"]);
  });

  it("opens another app, in the mock session and over the bridge", async () => {
    const mock = createMockMindooDBAppSession({ databases: [] });
    const session = await mock.bridge.connect();
    await expect(session.apps.open({ appId: " " })).rejects.toThrow(/appId/);
    expect(await session.apps.open({ appId: "mindoodb-app-cms", databaseId: "mindoocms_booking", installUrl: "https://app-cms.mindoodb.com/" })).toEqual({ status: "opened" });
    mock.apps.answerOpen((input) => ({ status: input.installUrl ? "installed" : "notInstalled" }));
    expect(await session.apps.open({ appId: "mindoodb-app-cms" })).toEqual({ status: "notInstalled" });
    expect(mock.apps.opened()).toEqual([
      { appId: "mindoodb-app-cms", databaseId: "mindoocms_booking", installUrl: "https://app-cms.mindoodb.com/" },
      { appId: "mindoodb-app-cms" },
    ]);

    const host = createFakeBridgeHost({ databases: [] });
    host.install();
    try {
      const bridged = await createMindooDBAppBridge().connect();
      host.apps.answerOpen({ status: "declined" });
      // A document goes only with its database.
      expect(await bridged.apps.open({ appId: "mindoodb-app-cms", docId: "lost" })).toEqual({ status: "declined" });
      expect(host.apps.opened()).toEqual([{ appId: "mindoodb-app-cms" }]);
    } finally {
      host.dispose();
    }
  });

  it("sends over the bridge and hands incoming content with offers, sender and reply (Level 2)", async () => {
    const host = createFakeBridgeHost({ databases: [] });
    host.install();
    try {
      const session = await createMindooDBAppBridge().connect();
      host.apps.setTargets([chat]);
      expect((await session.apps.targets({ files: [{ type: "application/pdf" }] }))[0]?.appId).toBe("mindoodb-app-chat");
      await session.apps.send({
        offers: [{ type: "text/uri-list", data: "https://haven.mindoodb.com/open/t/a/b/c" }],
        files: [{ name: "a.pdf", type: "application/pdf", read: () => new Blob(["%PDF"]) }],
      });
      expect(host.apps.sent()[0]).toMatchObject({ offers: [{ type: "text/uri-list" }], files: [{ name: "a.pdf", size: 4 }] });

      // Content waits until the app is ready to receive (it registered its handler).
      const answer = host.incoming.emit({
        acceptId: "draft",
        items: [{ text: "**Offer**", type: "text/markdown" }, { file: new Blob(["%PDF"], { type: "application/pdf" }), name: "Offer.pdf" }],
        offers: { "text/markdown": "**Offer**", "text/plain": "Offer" },
        from: { appId: "mindoodb-app-teamedit", label: "TeamEdit", databaseId: "docs", docId: "d1" },
      });
      expect(host.incoming.subscribed()).toBe(false);
      const seen: MindooDBAppIncomingContent[] = [];
      session.onIncomingContent(async (content) => {
        seen.push(content);
        const pdf = await content.items[1]!.read();
        return {
          status: "accepted",
          message: `${pdf.size} bytes`,
          reply: [{ type: "text/uri-list", data: "https://haven.mindoodb.com/open/t/chat/rooms/r1" }],
        };
      });
      expect(await answer).toEqual({
        status: "accepted",
        message: "4 bytes",
        reply: [{ type: "text/uri-list", data: "https://haven.mindoodb.com/open/t/chat/rooms/r1" }],
      });
      expect(seen[0]).toMatchObject({
        source: "app",
        offers: { "text/markdown": "**Offer**" },
        from: { appId: "mindoodb-app-teamedit", label: "TeamEdit" },
        items: [{ kind: "text", type: "text/markdown", text: "**Offer**" }, { kind: "file", path: "Offer.pdf" }],
      });
    } finally {
      host.dispose();
    }
  });

  it("reads document references", () => {
    const reference = { url: "https://haven.mindoodb.com/open/t/teamedit/docs/d1", appId: "mindoodb-app-teamedit", databaseId: "docs", docId: "d1", title: " Offer " };
    expect(parseMindooDBAppDocumentReference(JSON.stringify(reference))).toEqual({ ...reference, title: "Offer" });
    expect(parseMindooDBAppDocumentReference("{")).toBeNull();
    expect(parseMindooDBAppDocumentReference(JSON.stringify({ ...reference, url: "javascript:alert(1)" }))).toBeNull();
  });
});
