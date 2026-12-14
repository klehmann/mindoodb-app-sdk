/** @vitest-environment jsdom */
/** `session.clipboard`, menu items with `clipboard`, and bindShelfContextMenu, in both mocks. */
import { describe, expect, it, vi } from "vitest";

import { createMindooDBAppBridge } from "../client/createMindooDBAppBridge";
import { bindShelfContextMenu, type MindooDBAppPastedContent } from "../client/shelfContextMenu";
import { mindooDBAppEditMenuLabels } from "../types";
import { createFakeBridgeHost, createMockMindooDBAppSession } from "./index";

const VEGA = "application/x-mindoo-vega-nodes";

function rightClick(element: HTMLElement, init: MouseEventInit = {}) {
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 60, ...init });
  element.dispatchEvent(event);
  return event;
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("session.clipboard", () => {
  it("writes and reads through Haven, keeping the app's own formats (Level 1)", async () => {
    const mock = createMockMindooDBAppSession({ databases: [] });
    const session = await mock.bridge.connect();
    expect(await session.clipboard.status()).toEqual({ write: true, read: "granted" });
    expect(await session.clipboard.write({ text: "Idee", offers: [{ type: VEGA, data: '{"nodes":[1]}' }, { type: "bad type", data: "x" }] })).toEqual({
      status: "written",
    });
    expect(await session.clipboard.read()).toEqual({ text: "Idee", offers: [{ type: VEGA, data: '{"nodes":[1]}' }] });
    mock.clipboard.setStatus({ read: "denied" });
    expect(await session.clipboard.read()).toBeNull();
    await expect(session.clipboard.write({} as never)).rejects.toThrow(TypeError);
  });

  it("over the bridge (Level 2)", async () => {
    const host = createFakeBridgeHost({ databases: [] });
    host.install();
    try {
      const session = await createMindooDBAppBridge().connect();
      host.clipboard.setStatus({ read: "prompt" });
      expect(await session.clipboard.status()).toEqual({ write: true, read: "prompt" });
      await session.clipboard.write({ text: "a", html: "<b>a</b>" });
      expect(host.clipboard.contents()).toEqual({ text: "a", html: "<b>a</b>" });
      host.clipboard.setContents({ text: "from elsewhere" });
      expect(await session.clipboard.read()).toEqual({ text: "from elsewhere" });
    } finally {
      host.dispose();
    }
  });
});

describe("bindShelfContextMenu", () => {
  async function setup(status?: { write?: boolean; read?: "granted" | "prompt" | "denied" | "unsupported" }) {
    const mock = createMockMindooDBAppSession({ databases: [], launchContext: { locale: "de" } });
    if (status) mock.clipboard.setStatus(status);
    const session = await mock.bridge.connect();
    const element = document.createElement("div");
    document.body.append(element);
    let selection: { text: string; html?: string; markdown?: string; offers?: Array<{ type: string; data: string }> } | null = {
      text: "Knoten A",
      html: "<p>Knoten A</p>",
      offers: [{ type: VEGA, data: '{"id":"a"}' }],
    };
    const inserted: MindooDBAppPastedContent[] = [];
    const deleted = vi.fn();
    const onItem = vi.fn();
    const bound = await bindShelfContextMenu(session, element, {
      getSelection: () => selection,
      insert: (content) => {
        inserted.push(content);
      },
      deleteSelection: deleted,
      extraItems: () => [{ id: "vega.collapse", label: "Einklappen" }],
      onItem,
    });
    return { mock, session, element, bound, inserted, deleted, onItem, select: (next: typeof selection) => (selection = next) };
  }

  it("opens Haven's menu with the clipboard and shelf items, in Haven's language", async () => {
    const { mock, element, bound } = await setup();
    expect(bound.active).toBe(true);
    expect(rightClick(element).defaultPrevented).toBe(true);
    await flush();
    const menu = mock.menus.current()!;
    expect(menu.anchor).toEqual({ type: "point", x: 40, y: 60 });
    expect(menu.clipboard).toEqual({ text: "Knoten A", html: "<p>Knoten A</p>", offers: [{ type: VEGA, data: '{"id":"a"}' }] });
    expect(menu.items.map((item) => ("separator" in item ? "—" : `${item.label}${item.clipboard ? `:${item.clipboard}` : ""}`))).toEqual([
      "Ausschneiden:cut",
      "Kopieren:copy",
      "Einfügen:paste",
      "—",
      "In die Ablage legen",
      "Aus Ablage einfügen …",
      "—",
      "Einklappen",
    ]);
    mock.menus.dismiss();
  });

  it("copies and cuts through Haven, pastes what Haven read, and leaves Shift+right-click to the browser", async () => {
    const { mock, element, inserted, deleted } = await setup();
    rightClick(element);
    await flush();
    mock.menus.select("haven.clipboard.cut");
    await flush();
    expect(mock.clipboard.contents()).toMatchObject({ text: "Knoten A", offers: [{ type: VEGA }] });
    expect(deleted).toHaveBeenCalledOnce();

    rightClick(element);
    await flush();
    mock.menus.select("haven.clipboard.paste");
    await flush();
    expect(inserted).toEqual([
      { text: "Knoten A", html: "<p>Knoten A</p>", offers: [{ type: VEGA, data: '{"id":"a"}' }], source: "clipboard" },
    ]);

    expect(rightClick(element, { shiftKey: true }).defaultPrevented).toBe(false);
    await flush();
    expect(mock.menus.current()).toBeNull();
  });

  it("puts the selection on the shelf and pastes a snippet from it, and hands the app's items back", async () => {
    const { mock, element, inserted, onItem } = await setup();
    rightClick(element);
    await flush();
    mock.menus.select("haven.shelf.put");
    await flush();
    expect(mock.shelf.snippets()[0]).toMatchObject({ text: "Knoten A", offers: [{ type: VEGA, data: '{"id":"a"}' }] });

    rightClick(element);
    await flush();
    mock.menus.select("haven.shelf.paste");
    await flush();
    expect(inserted[0]).toMatchObject({ text: "Knoten A", source: "shelf", offers: [{ type: VEGA }] });

    rightClick(element);
    await flush();
    mock.menus.select("vega.collapse");
    await flush();
    expect(onItem).toHaveBeenCalledWith("vega.collapse");
  });

  it("disables what needs a selection, drops Paste where reading is denied, and stays out where Haven cannot write", async () => {
    const denied = await setup({ read: "denied" });
    denied.select(null);
    rightClick(denied.element);
    await flush();
    const items = denied.mock.menus.current()!.items.filter((item) => !("separator" in item));
    expect(items.map((item) => [(item as { id: string }).id, (item as { enabled?: boolean }).enabled])).toEqual([
      ["haven.clipboard.cut", false],
      ["haven.clipboard.copy", false],
      ["haven.shelf.put", false],
      ["haven.shelf.paste", true],
      ["vega.collapse", undefined],
    ]);
    denied.mock.menus.dismiss();

    const off = await setup({ write: false });
    expect(off.bound.active).toBe(false);
    expect(rightClick(off.element).defaultPrevented).toBe(false);
  });

  it("carries Markdown along with the clipboard and hands it back on paste", async () => {
    const { mock, element, inserted, select } = await setup();
    select({ text: "Hallo Welt", markdown: "Hallo **Welt**" });
    rightClick(element);
    await flush();
    mock.menus.select("haven.clipboard.copy");
    await flush();
    expect(mock.clipboard.contents()).toEqual({ text: "Hallo Welt", offers: [{ type: "text/markdown", data: "Hallo **Welt**" }] });
    rightClick(element);
    await flush();
    mock.menus.select("haven.clipboard.paste");
    await flush();
    expect(inserted[0]).toMatchObject({ text: "Hallo Welt", markdown: "Hallo **Welt**", source: "clipboard" });
  });

  it("names Cut, Copy and Paste in Haven's languages", () => {
    expect(mindooDBAppEditMenuLabels("fr")).toEqual({ cut: "Couper", copy: "Copier", paste: "Coller" });
    expect(mindooDBAppEditMenuLabels("no").copy).toBe("Kopier");
  });
});
