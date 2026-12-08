// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { connectGuest, MindooDBGuestError, type MindooDBGuestContext } from "./index";

const context: MindooDBGuestContext = {
  appId: "mindoodb-app-events",
  entry: "speaker",
  displayName: "Mindoo Events: Dr. Lena Hoffmann",
  server: "sync.example.com",
  uses: ["read", "deposit"],
  locale: "de",
  theme: "light",
};

/** A page window whose parent is a fake host. */
function frame(pageOrigin: string) {
  const listeners = new Set<(event: MessageEvent) => void>();
  const sent: Array<{ data: unknown; target: string }> = [];
  const parent = { postMessage: (data: unknown, target: string) => sent.push({ data, target }) };
  const win = {
    parent,
    location: { origin: pageOrigin },
    addEventListener: (_: string, listener: (event: MessageEvent) => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: (event: MessageEvent) => void) => listeners.delete(listener),
  } as unknown as Window;
  const deliver = (data: unknown, origin: string, ports: MessagePort[] = [], source: unknown = parent) => {
    for (const listener of [...listeners]) listener({ data, origin, ports, source } as unknown as MessageEvent);
  };
  return { win, sent, deliver, parent };
}

/** A host that answers over a real MessageChannel. */
function host(handle: (method: string, params: any) => unknown) {
  const channel = new MessageChannel();
  channel.port1.onmessage = async (event) => {
    const { id, method, params } = event.data;
    try {
      channel.port1.postMessage({ id, result: await handle(method, params) });
    } catch (error) {
      channel.port1.postMessage({ id, error: { code: (error as { code?: string }).code ?? "failed", message: String(error) } });
    }
  };
  return channel;
}

describe("connectGuest", () => {
  it("says hello, takes the port from a trusted host and calls over it", async () => {
    const { win, sent, deliver } = frame("https://app-events.mindoodb.com");
    const calls: Array<[string, unknown]> = [];
    const channel = host((method, params) => {
      calls.push([method, params]);
      if (method === "read.document") return { data: { name: "Lena" }, attachments: [{ name: "Vertrag.pdf", type: "application/pdf", size: 4 }] };
      if (method === "read.attachment") return new Uint8Array([1, 2, 3]).buffer;
      if (method === "deposit.send") return { id: "gtd_x_1" };
      if (method === "deposit.quota") throw Object.assign(new Error("full"), { code: "quota" });
      return null;
    });
    const pending = connectGuest({ window: win });
    expect(sent).toEqual([{ data: { mindoodbGuest: 1, kind: "hello" }, target: "*" }]);
    // Another site's frame and a wrong source are ignored.
    deliver({ mindoodbGuest: 1, kind: "connect", context }, "https://evil.example.com", [new MessageChannel().port1]);
    deliver({ mindoodbGuest: 1, kind: "connect", context }, "https://haven-ext.mindoodb.com", [new MessageChannel().port1], {});
    deliver({ mindoodbGuest: 1, kind: "connect", context }, "https://haven-ext.mindoodb.com", [channel.port2]);
    const guest = await pending;
    expect(guest.initialContext.displayName).toBe(context.displayName);
    expect((await guest.read.document()).data).toEqual({ name: "Lena" });
    expect([...(await guest.read.attachment("Vertrag.pdf"))]).toEqual([1, 2, 3]);
    const file = new Uint8Array([9, 9]);
    expect(await guest.deposit.send({ type: "speaker.slides", fields: { session: "s1" }, attachments: [{ name: "a.pdf", type: "application/pdf", data: file }] })).toEqual({ id: "gtd_x_1" });
    // The page keeps its own buffer.
    expect([...file]).toEqual([9, 9]);
    const sentDeposit = calls.find(([method]) => method === "deposit.send")![1] as { attachments: Array<{ data: ArrayBuffer }> };
    expect(new Uint8Array(sentDeposit.attachments[0].data)).toEqual(new Uint8Array([9, 9]));
    await expect(guest.deposit.quota()).rejects.toMatchObject({ code: "quota" });
    guest.close();
    channel.port1.close();
  });

  it("follows theme and locale events and ends pending calls", async () => {
    const { win, deliver } = frame("https://app-events.mindoodb.com");
    const channel = new MessageChannel();
    const pending = connectGuest({ window: win });
    deliver({ mindoodbGuest: 1, kind: "connect", context }, "https://haven-ext.mindoodb.com", [channel.port2]);
    const guest = await pending;
    const themes: string[] = [];
    guest.onThemeChange((theme) => themes.push(theme));
    const ended = new Promise<string>((resolve) => guest.onEnded(resolve));
    const hanging = guest.read.document();
    channel.port1.postMessage({ event: "theme", data: "dark" });
    channel.port1.postMessage({ event: "ended", data: "revoked" });
    expect(await ended).toBe("revoked");
    await expect(hanging).rejects.toBeInstanceOf(MindooDBGuestError);
    expect(themes).toEqual(["dark"]);
    await expect(guest.read.document()).rejects.toMatchObject({ code: "ended" });
    guest.close();
    channel.port1.close();
  });

  it("trusts loopback hosts only while the page runs on loopback, and extra origins on request", async () => {
    const local = frame("http://localhost:4840");
    const channel = new MessageChannel();
    const pending = connectGuest({ window: local.win });
    local.deliver({ mindoodbGuest: 1, kind: "connect", context }, "http://localhost:4880", [channel.port2]);
    (await pending).close();

    const prod = frame("https://app-events.mindoodb.com");
    const refused = connectGuest({ window: prod.win, timeoutMs: 30 });
    prod.deliver({ mindoodbGuest: 1, kind: "connect", context }, "http://localhost:4880", [new MessageChannel().port2]);
    await expect(refused).rejects.toMatchObject({ code: "no-host" });

    const own = frame("https://app-events.mindoodb.com");
    const second = new MessageChannel();
    const accepted = connectGuest({ window: own.win, hostOrigins: ["https://guests.example.org"] });
    own.deliver({ mindoodbGuest: 1, kind: "connect", context }, "https://guests.example.org", [second.port2]);
    (await accepted).close();
    channel.port1.close();
    second.port1.close();
  });

  it("rejects at once when the page is not framed", async () => {
    const win = { location: { origin: "https://a.example.com" } } as unknown as Window;
    (win as unknown as { parent: Window }).parent = win;
    await expect(connectGuest({ window: win })).rejects.toMatchObject({ code: "no-host" });
  });

  it("reports the page height to the host while it changes, unless turned off", async () => {
    const { win, deliver } = frame("https://app-events.mindoodb.com");
    let height = 800;
    const observers: Array<() => void> = [];
    Object.assign(win, {
      // The root is never shorter than the frame (900); the body's content decides.
      document: { documentElement: { get scrollHeight() { return Math.max(height, 900); } }, body: { get scrollHeight() { return height; } } },
      ResizeObserver: class {
        constructor(private callback: () => void) { observers.push(() => this.callback()); }
        observe() {}
        disconnect() { observers.length = 0; }
      },
      requestAnimationFrame: (callback: () => void) => { callback(); return 1; },
    });
    const channel = new MessageChannel();
    const notices: unknown[] = [];
    channel.port1.onmessage = (event) => notices.push(event.data);
    const pending = connectGuest({ window: win });
    deliver({ mindoodbGuest: 1, kind: "connect", context }, "https://haven-ext.mindoodb.com", [channel.port2]);
    const guest = await pending;
    height = 1400;
    observers.forEach((notify) => notify());
    height = 1400.4;
    observers.forEach((notify) => notify());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(notices).toEqual([{ notify: "resize", data: { height: 800 } }, { notify: "resize", data: { height: 1400 } }]);
    guest.close();
    expect(observers).toHaveLength(0);
    channel.port1.close();

    const quiet = frame("https://app-events.mindoodb.com");
    Object.assign(quiet.win, { document: (win as unknown as { document: unknown }).document, ResizeObserver: (win as unknown as { ResizeObserver: unknown }).ResizeObserver });
    const second = new MessageChannel();
    const none: unknown[] = [];
    second.port1.onmessage = (event) => none.push(event.data);
    const off = connectGuest({ window: quiet.win, autoResize: false });
    quiet.deliver({ mindoodbGuest: 1, kind: "connect", context }, "https://haven-ext.mindoodb.com", [second.port2]);
    (await off).close();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(none).toEqual([]);
    second.port1.close();
  });

  it("live: knocks, opens the chat, joins the call and follows its events", async () => {
    const { win, deliver } = frame("https://app-chat.mindoodb.com");
    const calls: Array<[string, unknown]> = [];
    const channel = host((method, params) => {
      calls.push([method, params]);
      if (method === "knock.start") return { admitted: true, by: "Anna", call: true, chat: true };
      if (method === "chat.open") return { messages: [{ id: "m1", author: "Anna", member: true, mine: false, text: "Willkommen", files: [], at: 1 }] };
      if (method === "chat.file") return new Uint8Array([7]).buffer;
      if (method === "call.join") return { url: "wss://media.example.com", token: "T", mediaKey: "K", callId: "c1" };
      return null;
    });
    const pending = connectGuest({ window: win, autoResize: false });
    deliver({ mindoodbGuest: 1, kind: "connect", context: { ...context, uses: ["live"], invite: { kind: "call", title: "Planung" } } }, "https://haven-ext.mindoodb.com", [channel.port2]);
    const guest = await pending;
    expect(guest.initialContext.invite?.kind).toBe("call");
    expect(await guest.live.knock({ name: "  Lena  " })).toMatchObject({ admitted: true, call: true });
    expect(calls[0]).toEqual(["knock.start", { name: "Lena" }]);
    await guest.live.knock({ name: "Lena", for: "call" });
    expect(calls[1]).toEqual(["knock.start", { name: "Lena", want: "call" }]);
    calls.splice(1, 1);
    expect((await guest.live.chat.open()).messages[0].text).toBe("Willkommen");
    await guest.live.chat.send({ text: "Hallo", files: [{ name: "a.txt", type: "text/plain", data: new Uint8Array([1, 2]) }] });
    expect(calls.find(([method]) => method === "chat.send")![1]).toMatchObject({ text: "Hallo", files: [{ name: "a.txt", type: "text/plain" }] });
    expect([...(await guest.live.chat.file("m1", "f1"))]).toEqual([7]);
    expect(await guest.live.call.join()).toEqual({ url: "wss://media.example.com", token: "T", mediaKey: "K", callId: "c1" });
    await guest.live.call.here("identity-1");
    expect(calls.find(([method]) => method === "call.here")![1]).toEqual({ identity: "identity-1" });

    const people: unknown[] = [];
    const keys: string[] = [];
    const ends: string[] = [];
    const messages: unknown[] = [];
    guest.live.call.onPeople((list) => people.push(list));
    guest.live.call.onRekey((key) => keys.push(key));
    guest.live.call.onEnded((reason) => ends.push(reason));
    guest.live.chat.onMessages((list) => messages.push(list));
    channel.port1.postMessage({ event: "call.people", data: [{ identity: "i2", name: "Anna", kind: "member", confirmed: true }] });
    channel.port1.postMessage({ event: "call.rekey", data: "K2" });
    channel.port1.postMessage({ event: "chat.messages", data: [] });
    channel.port1.postMessage({ event: "call.ended", data: "removed" });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(people).toEqual([[{ identity: "i2", name: "Anna", kind: "member", confirmed: true }]]);
    expect(keys).toEqual(["K2"]);
    expect(messages).toEqual([[]]);
    expect(ends).toEqual(["removed"]);
    guest.close();
    channel.port1.close();
  });
});

