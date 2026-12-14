import {
  mindooDBAppEditMenuLabels,
  mindooDBAppShelfMenuLabels,
  type MindooDBAppClipboardContent,
  type MindooDBAppContentOffer,
  type MindooDBAppMenuItem,
  type MindooDBAppSession,
} from "../types";

/** The selection when the menu opens: what Copy, Cut and "Put on shelf" take. */
export interface MindooDBAppSelectionContent {
  text: string;
  html?: string;
  markdown?: string;
  /** The app's own formats, for apps that read them back (see {@link MindooDBAppClipboardContent.offers}). */
  offers?: MindooDBAppContentOffer[];
}

/** What Paste and "Paste from shelf…" hand to {@link BindShelfContextMenuOptions.insert}. */
export interface MindooDBAppPastedContent {
  text: string;
  html?: string;
  markdown?: string;
  offers?: MindooDBAppContentOffer[];
  /** Where it came from: the clipboard or a snippet from the shelf. */
  source: "clipboard" | "shelf";
}

export interface BindShelfContextMenuOptions {
  /** The selection in the element, or `null` when nothing is selected. Read when the menu opens. */
  getSelection(): MindooDBAppSelectionContent | null;
  /** Inserts pasted content where the selection or caret is (it replaces a selection). */
  insert(content: MindooDBAppPastedContent): void | Promise<void>;
  /** Deletes the selection (Cut). Without it there is no Cut. */
  deleteSelection?(): void | Promise<void>;
  /** Whether the element takes input now (read-only views: only Copy and "Put on shelf"). Default true. */
  editable?(): boolean;
  /** Haven's locale for the labels; default the launch context's. */
  locale?(): string | null | undefined;
  /** Items of the app, shown after the clipboard and shelf items; their ids go to {@link onItem}. */
  extraItems?(): MindooDBAppMenuItem[];
  onItem?(itemId: string): void | Promise<void>;
  /** A failure the user should hear about (e.g. the clipboard was denied); default `console.warn`. */
  onError?(message: string): void;
}

export interface BoundShelfContextMenu {
  /**
   * Whether the right-click is taken over: Haven can write the clipboard. When
   * false the browser's menu stays, and the app shows "Put on shelf" and
   * "Paste from shelf…" elsewhere (toolbar, menu).
   */
  readonly active: boolean;
  dispose(): void;
}

const MARKDOWN = "text/markdown";

const ITEM = {
  cut: "haven.clipboard.cut",
  copy: "haven.clipboard.copy",
  paste: "haven.clipboard.paste",
  put: "haven.shelf.put",
  pasteFromShelf: "haven.shelf.paste",
} as const;

/**
 * Right-click in `element` opens Haven's menu with Cut, Copy, Paste, "Put on
 * shelf" and "Paste from shelf…" (plus the app's `extraItems`). Haven does the
 * clipboard part in the click on its menu. Shift + right-click keeps the
 * browser's menu (spelling suggestions). The right-click is only taken over
 * where Haven can write the clipboard ({@link BoundShelfContextMenu.active}).
 */
export async function bindShelfContextMenu(
  session: Pick<MindooDBAppSession, "clipboard" | "menus" | "shelf"> & Partial<Pick<MindooDBAppSession, "getLaunchContext">>,
  element: HTMLElement,
  options: BindShelfContextMenuOptions,
): Promise<BoundShelfContextMenu> {
  const status = await session.clipboard.status().catch(() => ({ write: false, read: "unsupported" as const }));
  if (!status.write) {
    return { active: false, dispose() {} };
  }
  const canRead = status.read === "granted" || status.read === "prompt";
  const launchLocale = (await session.getLaunchContext?.().catch(() => null))?.locale ?? null;
  const report = options.onError ?? ((message: string) => console.warn(`[bindShelfContextMenu] ${message}`));

  async function onContextMenu(event: MouseEvent) {
    if (event.shiftKey) return;
    event.preventDefault();
    const selection = options.getSelection();
    const hasSelection = Boolean(selection && selection.text);
    const editable = options.editable ? options.editable() : true;
    const locale = options.locale?.() ?? launchLocale;
    const edit = mindooDBAppEditMenuLabels(locale);
    const shelf = mindooDBAppShelfMenuLabels(locale);
    const extra = options.extraItems?.() ?? [];
    const items: MindooDBAppMenuItem[] = [
      ...(options.deleteSelection ? [{ id: ITEM.cut, label: edit.cut, enabled: hasSelection && editable, clipboard: "cut" as const }] : []),
      { id: ITEM.copy, label: edit.copy, enabled: hasSelection, clipboard: "copy" },
      ...(canRead ? [{ id: ITEM.paste, label: edit.paste, enabled: editable, clipboard: "paste" as const }] : []),
      { separator: true },
      { id: ITEM.put, label: shelf.put, enabled: hasSelection },
      { id: ITEM.pasteFromShelf, label: shelf.paste, enabled: editable },
      ...(extra.length ? [{ separator: true } as const, ...extra] : []),
    ];
    // Markdown travels as an offer: the system clipboard has no place for it.
    const offers = hasSelection
      ? [...(selection!.markdown ? [{ type: MARKDOWN, data: selection!.markdown }] : []), ...(selection!.offers ?? [])]
      : [];
    const clipboard: MindooDBAppClipboardContent | undefined = hasSelection
      ? {
          text: selection!.text,
          ...(selection!.html ? { html: selection!.html } : {}),
          ...(offers.length ? { offers } : {}),
        }
      : undefined;
    const result = await session.menus.show({
      anchor: { type: "point", x: event.clientX, y: event.clientY },
      kind: "context",
      items,
      ...(clipboard ? { clipboard } : {}),
    });
    if (result.action !== "selected") return;
    try {
      switch (result.itemId) {
        case ITEM.copy:
        case ITEM.cut: {
          if (!clipboard) return;
          if (result.clipboard?.status !== "written") {
            const written = await session.clipboard.write(clipboard);
            if (written.status !== "written") {
              report(written.message ?? "The clipboard could not be written.");
              return;
            }
          }
          if (result.itemId === ITEM.cut) await options.deleteSelection?.();
          return;
        }
        case ITEM.paste: {
          const content =
            result.clipboard?.status === "read" ? result.clipboard.content : await session.clipboard.read();
          if (content?.text || content?.html) {
            const markdown = content.offers?.find((offer) => offer.type === MARKDOWN)?.data;
            await options.insert({ ...content, ...(markdown ? { markdown } : {}), source: "clipboard" });
          } else if (result.clipboard?.status === "failed") {
            report(result.clipboard.message ?? "The clipboard could not be read.");
          }
          return;
        }
        case ITEM.put: {
          if (!selection) return;
          const put = await session.shelf.put(selection);
          if (put.status === "rejected" && put.message) report(put.message);
          return;
        }
        case ITEM.pasteFromShelf: {
          for (const snippet of await session.shelf.pickText()) {
            await options.insert({
              text: snippet.text,
              ...(snippet.html ? { html: snippet.html } : {}),
              ...(snippet.markdown ? { markdown: snippet.markdown } : {}),
              ...(snippet.offers ? { offers: snippet.offers } : {}),
              source: "shelf",
            });
          }
          return;
        }
        default:
          await options.onItem?.(result.itemId);
      }
    } catch (error) {
      report(error instanceof Error ? error.message : String(error));
    }
  }

  const listener = (event: MouseEvent) => void onContextMenu(event);
  element.addEventListener("contextmenu", listener);
  return {
    active: true,
    dispose() {
      element.removeEventListener("contextmenu", listener);
    },
  };
}
