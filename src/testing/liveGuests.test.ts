/** @vitest-environment jsdom */
/** `session.live.openChannel` and `session.guests` in both mocks. */
import { describe, expect, it } from "vitest";

import { createMindooDBAppBridge } from "../client/createMindooDBAppBridge";
import type { MindooDBAppLiveSubMessage } from "../types";
import { createFakeBridgeHost, createMockMindooDBAppSession } from "./index";

const room = (capabilities: Array<"read" | "live">) => [{ info: { id: "room", title: "Room", capabilities }, documents: [] }];
const bytes = (text: string) => new TextEncoder().encode(text);
const text = (data: Uint8Array) => new TextDecoder().decode(data);

describe("live sub-channels and guests", () => {
  it("connects one channel name only, answers one stream, and records links and admissions (Level 1)", async () => {
    const anna = createMockMindooDBAppSession({ databases: room(["read", "live"]), launchContext: { tenantId: "t_sub1", user: { id: "a", username: "CN=Anna/O=Acme" } } });
    const ben = createMockMindooDBAppSession({ databases: room(["read", "live"]), launchContext: { tenantId: "t_sub1", user: { id: "b", username: "CN=Ben/O=Acme" } } });
    const annaSession = await anna.bridge.connect();
    const benSession = await ben.bridge.connect();
    const annaLobby = await annaSession.live.openChannel({ databaseId: "room", channel: "lobby" });
    const benLobby = await benSession.live.openChannel({ databaseId: "room", channel: "lobby" });
    const benCall = await benSession.live.openChannel({ databaseId: "room", channel: "call:c1" });
    const atBen: MindooDBAppLiveSubMessage[] = [];
    const atBenCall: MindooDBAppLiveSubMessage[] = [];
    benLobby.onMessage((m) => atBen.push(m));
    benCall.onMessage((m) => atBenCall.push(m));

    await annaLobby.send(bytes("hello lobby"));
    expect(atBen).toHaveLength(1);
    expect(atBen[0]).toMatchObject({ sender: { kind: "member", username: "CN=Anna/O=Acme" }, addressed: false, stream: annaLobby.streamId });
    expect(text(atBen[0]!.payload)).toBe("hello lobby");
    expect(atBenCall).toEqual([]);

    // A knock as a unit test injects it; the app answers that stream only.
    const atAnna: MindooDBAppLiveSubMessage[] = [];
    annaLobby.onMessage((m) => atAnna.push(m));
    anna.live.receiveOnChannel("room", "lobby", { sender: { kind: "knock", ticketId: "t1" }, stream: "guest00001", payload: bytes("knock") });
    expect(atAnna[0]).toMatchObject({ sender: { kind: "knock", ticketId: "t1" }, stream: "guest00001" });
    await annaLobby.send(bytes("only for the guest"), { to: "guest00001" });
    expect(atBen).toHaveLength(1);
    expect(anna.live.sentOnChannels().map((m) => m.to)).toEqual([undefined, "guest00001"]);
    await expect(annaSession.live.openChannel({ databaseId: "room", channel: "kitchen" })).rejects.toThrow(/lobby/);

    const link = await annaSession.guests.createCallLink({ databaseId: "room", title: "Planning", lobbyPublicKey: "-----BEGIN PUBLIC KEY-----x-----END PUBLIC KEY-----" });
    expect(link.url).toContain("/meet#");
    const admitted = await annaSession.guests.admit({ databaseId: "room", ticketId: link.ticketId, guestSigningKey: "k", guestEncryptionKey: "e" });
    await annaSession.guests.putOut("room", admitted.admissionId);
    expect(anna.guests.admissions()).toMatchObject([{ admissionId: admitted.admissionId, putOut: true }]);
    const chatGuest = await annaSession.guests.admit({
      databaseId: "room",
      ticketId: link.ticketId,
      guestSigningKey: "k2",
      guestEncryptionKey: "e2",
      chat: { groupDocId: "group", readPrefixes: ["m_", "mg_"], writePrefix: "mg_" },
    });
    expect(anna.guests.admissions()[1]).toMatchObject({ chat: { groupDocId: "group", writePrefix: `mg_${chatGuest.admissionId}_` } });
    await annaSession.guests.revokeCallLink("room", link.ticketId);
    expect(anna.guests.links()[0]!.revoked).toBe(true);

    // A chat invitation: PIN required, the chat page, renewed later.
    const lobbyPublicKey = "-----BEGIN PUBLIC KEY-----x-----END PUBLIC KEY-----";
    await expect(annaSession.guests.createCallLink({ databaseId: "room", title: "Projekt", lobbyPublicKey, purpose: "chat" })).rejects.toThrow(/PIN/);
    const invite = await annaSession.guests.createCallLink({ databaseId: "room", title: "Projekt", lobbyPublicKey, purpose: "chat", pin: "123456" });
    expect(invite.url).toContain("/chat#");
    const external = await annaSession.guests.admit({
      databaseId: "room",
      ticketId: invite.ticketId,
      guestSigningKey: "k3",
      guestEncryptionKey: "e3",
      chat: { groupDocId: "group", readPrefixes: ["m_", "mg_"], writePrefix: "mg_", readFrom: 0 },
    });
    const renewed = await annaSession.guests.extend("room", external.admissionId, Date.now() + 365 * 24 * 60 * 60 * 1000);
    expect(renewed.expiresAt).toBeLessThanOrEqual(Date.now() + 90 * 24 * 60 * 60 * 1000);
    expect(renewed.expiresAt).toBeGreaterThan(Date.now() + 89 * 24 * 60 * 60 * 1000);
  });

  it("works over the bridge port (Level 2)", async () => {
    const peer = createMockMindooDBAppSession({ databases: room(["read", "live"]), launchContext: { tenantId: "t_sub2", user: { id: "b", username: "CN=Ben/O=Acme" } } });
    const peerCall = await (await peer.bridge.connect()).live.openChannel({ databaseId: "room", channel: "call:c9" });
    const atPeer: MindooDBAppLiveSubMessage[] = [];
    peerCall.onMessage((m) => atPeer.push(m));

    const host = createFakeBridgeHost({ databases: room(["read", "live"]), launchContext: { tenantId: "t_sub2", user: { id: "a", username: "CN=Anna/O=Acme" } } });
    host.install();
    try {
      const session = await createMindooDBAppBridge().connect();
      const call = await session.live.openChannel({ databaseId: "room", channel: "call:c9" });
      expect(call.streamId).toBeTruthy();
      const received: MindooDBAppLiveSubMessage[] = [];
      call.onMessage((m) => received.push(m));
      await call.send(bytes("from anna"));
      expect(text(atPeer[0]!.payload)).toBe("from anna");
      await peerCall.send(bytes("from ben"), { to: call.streamId });
      await expect.poll(() => received.length).toBe(1);
      expect(received[0]).toMatchObject({ sender: { kind: "member", username: "CN=Ben/O=Acme" }, addressed: true });
      expect(text(received[0]!.payload)).toBe("from ben");

      const link = await session.guests.createCallLink({ databaseId: "room", title: "Call", lobbyPublicKey: "-----BEGIN PUBLIC KEY-----x-----END PUBLIC KEY-----" });
      expect(host.guests.links()).toMatchObject([{ ticketId: link.ticketId, title: "Call" }]);
      await call.close();
    } finally {
      host.dispose();
    }
  });
});
