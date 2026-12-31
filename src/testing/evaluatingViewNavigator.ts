/**
 * Evaluating mock VirtualView navigator for `mindoodb-app-sdk/testing`.
 *
 * Mirrors Haven's `viewNavigatorRuntime` path: build a core `VirtualView` from
 * an SDK view definition + materialised documents, then wrap the sync
 * `VirtualViewNavigator` as the async `MindooDBAppViewNavigator` apps call.
 *
 * Requires the optional `mindoodb` peer (same engine Haven uses). When it is
 * unavailable, callers should fall back to the empty stub navigator.
 */
import { evaluateExpression, getFieldValue } from "mindoodb-view-language";
import { substituteFilingOperations } from "./mockFiling";
import type {
  MindooDBAppCreateViewNavigatorInput,
  MindooDBAppScopedDocId,
  MindooDBAppViewDefinition,
  MindooDBAppViewEntry,
  MindooDBAppViewNavigator,
  MindooDBAppViewNavigatorExpansionState,
  MindooDBAppViewNavigatorOpenOptions,
  MindooDBAppViewNavigatorPageOptions,
  MindooDBAppViewNavigatorPageResult,
  MindooDBAppViewNavigatorRangeQuery,
  MindooDBAppViewNavigatorSelectionState,
  MindooDBAppViewUpdateStats,
} from "../types.js";

export type EvaluatingViewDocument = {
  origin: string;
  docId: string;
  data: Record<string, unknown>;
  createdAt?: string | null;
  lastModifiedAt?: string | null;
  witnessed?: boolean;
  awaitingWitness?: boolean;
  /** Folder ids of the document per joined filing store (`filingStores`). */
  foldersOf?: (store: string) => string[];
};

type MindoodbVirtualViews = typeof import("mindoodb");

let mindoodbModulePromise: Promise<MindoodbVirtualViews | null> | null = null;

export async function loadMindoodbForTesting(): Promise<MindoodbVirtualViews | null> {
  if (!mindoodbModulePromise) {
    // Browser bundles may alias "mindoodb" to its expressions-only barrel
    // (no VirtualView engine); treat that like a missing peer.
    mindoodbModulePromise = import("mindoodb")
      .then((mod) => (typeof mod.VirtualViewFactory === "function" ? mod : null))
      .catch(() => null);
  }
  return mindoodbModulePromise;
}

function toFormulaBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized !== "" && normalized !== "false" && normalized !== "0" && normalized !== "no";
  }
  return Boolean(value);
}

function matchesFilter(
  mindoodb: MindoodbVirtualViews,
  definition: MindooDBAppViewDefinition,
  document: EvaluatingViewDocument,
): boolean {
  void mindoodb;
  if (!definition.filter) return true;
  const { data: doc, origin, docId, createdAt, lastModifiedAt, witnessed, awaitingWitness } = document;
  const filter = document.foldersOf
    ? substituteFilingOperations(definition.filter.expression, document.foldersOf)
    : definition.filter.expression;
  return toFormulaBoolean(
    evaluateExpression(filter, {
      doc,
      values: doc,
      origin,
      docId,
      createdAt,
      lastModifiedAt,
      witnessed,
      awaitingWitness,
      variables: {},
    }),
  );
}

function computeColumnValues(
  definition: MindooDBAppViewDefinition,
  document: EvaluatingViewDocument,
): Record<string, unknown> {
  const { data: doc, origin, docId, createdAt, lastModifiedAt, witnessed, awaitingWitness } = document;
  const values: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(doc)) {
    if (!key.startsWith("_")) values[key] = value;
  }
  for (const column of definition.columns) {
    const expression = document.foldersOf
      ? substituteFilingOperations(column.expression, document.foldersOf)
      : column.expression;
    const value =
      expression.kind === "field"
        ? (getFieldValue(doc, expression.path) ?? getFieldValue(values, expression.path))
        : evaluateExpression(expression, {
            doc,
            values,
            origin,
            docId,
            createdAt,
            lastModifiedAt,
            witnessed,
            awaitingWitness,
            variables: {},
          });
    values[column.name] = value;
  }
  return values;
}

function mapSorting(
  mindoodb: MindoodbVirtualViews,
  direction: "none" | "ascending" | "descending" | undefined,
) {
  switch (direction) {
    case "ascending":
      return mindoodb.ColumnSorting.ASCENDING;
    case "descending":
      return mindoodb.ColumnSorting.DESCENDING;
    default:
      return mindoodb.ColumnSorting.NONE;
  }
}

function mapTotalMode(
  mindoodb: MindoodbVirtualViews,
  mode: "none" | "sum" | "average" | undefined,
) {
  switch (mode) {
    case "sum":
      return mindoodb.TotalMode.SUM;
    case "average":
      return mindoodb.TotalMode.AVERAGE;
    default:
      return mindoodb.TotalMode.NONE;
  }
}

function serializeEntry(
  navigator: import("mindoodb").VirtualViewNavigator,
  entry: import("mindoodb").ViewEntry,
): MindooDBAppViewEntry {
  return {
    key: entry.getPositionStr(),
    kind: entry.isCategory() ? "category" : "document",
    origin: entry.origin,
    docId: entry.docId,
    level: entry.getLevel(),
    parentKey: entry.getParentPositionStr(),
    categoryPath: entry.getCategoryPath(),
    categoryValue: entry.isCategory() ? entry.getCategoryValue() : null,
    // Category entries carry the totals of total columns, as in Haven.
    columnValues: entry.isCategory() ? { ...entry.getColumnValues(), ...entry.getTotalValues() } : entry.getColumnValues(),
    childCount: entry.getChildCount(),
    descendantDocumentCount: entry.getDescendantDocumentCount(),
    descendantCount: entry.getDescendantCount(),
    descendantCategoryCount: entry.getDescendantCategoryCount(),
    siblingCount: entry.getSiblingCount(),
    childCategoryCount: entry.getChildCategoryCount(),
    childDocumentCount: entry.getChildDocumentCount(),
    position: entry.getPositionStr(),
    expanded: entry.isCategory() ? navigator.isExpanded(entry) : false,
    selected: navigator.isSelected(entry.origin, entry.docId),
    isVisible: true,
  };
}

async function buildVirtualView(
  mindoodb: MindoodbVirtualViews,
  definition: MindooDBAppViewDefinition,
  documents: EvaluatingViewDocument[],
  categorizationStyle?: MindooDBAppCreateViewNavigatorInput["categorizationStyle"],
): Promise<import("mindoodb").VirtualView> {
  const builder = mindoodb.VirtualViewFactory.createView().withCategorizationStyle(
    categorizationStyle === "category_then_document"
      ? mindoodb.CategorizationStyle.CATEGORY_THEN_DOCUMENT
      : mindoodb.CategorizationStyle.DOCUMENT_THEN_CATEGORY,
  );

  for (const column of definition.columns) {
    const commonOptions = {
      title: column.title,
      isHidden: column.hidden,
      // The mock computes the values itself (computeColumnValues); folder
      // operations are resolved per document there, so the engine gets
      // them as literals (it has no filing join here).
      expression: substituteFilingOperations(column.expression, () => []),
    };
    switch (column.role) {
      case "category":
        builder.addCategoryColumn(column.name, {
          ...commonOptions,
          sorting: mapSorting(
            mindoodb,
            column.sorting === "none" ? "ascending" : column.sorting,
          ),
        });
        break;
      case "sort":
        builder.addSortedColumn(
          column.name,
          mapSorting(
            mindoodb,
            !column.sorting || column.sorting === "none" ? "ascending" : column.sorting,
          ),
          commonOptions,
        );
        break;
      case "display":
        if (column.sorting && column.sorting !== "none") {
          builder.addSortedColumn(column.name, mapSorting(mindoodb, column.sorting), commonOptions);
        } else {
          builder.addDisplayColumn(column.name, commonOptions);
        }
        break;
      case "total":
        builder.addTotalColumn(
          column.name,
          mapTotalMode(mindoodb, column.totalMode === "none" ? "sum" : column.totalMode),
          commonOptions,
        );
        break;
    }
  }

  const view = await builder.build();
  const changes = new Map<string, import("mindoodb").VirtualViewDataChange>();
  for (const document of documents) {
    if (!matchesFilter(mindoodb, definition, document)) {
      continue;
    }
    const change =
      changes.get(document.origin) ?? new mindoodb.VirtualViewDataChange(document.origin);
    change.addEntry(document.docId, computeColumnValues(definition, document));
    changes.set(document.origin, change);
  }
  for (const change of changes.values()) {
    if (change.hasChanges()) view.applyChanges(change);
  }
  view.getRoot();
  return view;
}

async function createCoreNavigator(
  mindoodb: MindoodbVirtualViews,
  view: import("mindoodb").VirtualView,
  options?: MindooDBAppViewNavigatorOpenOptions,
): Promise<import("mindoodb").VirtualViewNavigator> {
  const builder = mindoodb.VirtualViewFactory.createNavigator(view);
  const includeCategories = options?.includeCategories ?? true;
  const includeDocuments = options?.includeDocuments ?? true;

  if (!includeCategories && includeDocuments) builder.documentsOnly();
  else if (includeCategories && !includeDocuments) builder.categoriesOnly();
  if (options?.hideEmptyCategories) builder.hideEmptyCategories();

  if (Array.isArray(options?.rootCategoryPaths) && options.rootCategoryPaths.length > 0) {
    return await createMergedListNavigator(mindoodb, view, options.rootCategoryPaths);
  }
  if (Array.isArray(options?.rootCategoryPath) && options.rootCategoryPath.length > 0) {
    builder.fromCategory(options.rootCategoryPath.map((part) => String(part)).join("\\"));
  } else if (options?.rootEntryKey) {
    const temp = mindoodb.VirtualViewFactory.createSimpleNavigator(view);
    // A view in memory hands out its tree nodes, which fromEntry needs.
    const rootEntry = (await temp.getPos(options.rootEntryKey)) as import("mindoodb").VirtualViewEntryData | null;
    if (rootEntry) builder.fromEntry(rootEntry);
  }

  return builder.build();
}

/**
 * `rootCategoryPaths`: the documents of several categories as one list,
 * merged by the document sort columns, each document once — as Haven
 * builds it. A navigator subclass that walks that list; selection and the
 * other navigator state work as usual, tree positions stay valid tokens.
 */
async function createMergedListNavigator(
  mindoodb: MindoodbVirtualViews,
  view: import("mindoodb").VirtualView,
  paths: unknown[][],
): Promise<import("mindoodb").VirtualViewNavigator> {
  type Entry = import("mindoodb").VirtualViewEntryData;
  const lookup = mindoodb.VirtualViewFactory.createSimpleNavigator(view);
  const roots: Entry[] = [];
  for (const path of paths) {
    if (!Array.isArray(path) || path.length === 0) continue;
    const root = (await lookup.findCategoryEntryByParts(path)) as Entry | null;
    if (root && !roots.includes(root)) roots.push(root);
  }
  const seen = new Set<string>();
  const list: Entry[] = [];
  const stack = [...roots];
  while (stack.length > 0) {
    const entry = stack.pop()!;
    for (const child of entry.getChildEntries()) {
      if (child.isCategory()) {
        stack.push(child);
      } else if (!seen.has(`${child.origin}:${child.docId}`)) {
        seen.add(`${child.origin}:${child.docId}`);
        list.push(child);
      }
    }
  }
  if (roots.length > 0) {
    const comparator = roots[0]!.getChildrenComparator();
    list.sort((a, b) => comparator.compare(a.getSortKey(), b.getSortKey()));
  }
  const indexOfPosition = new Map(list.map((entry, index) => [entry.getPositionStr(), index]));

  class MergedListNavigator extends mindoodb.VirtualViewNavigator {
    private index = -1;
    override async getCurrentEntry() {
      return this.index >= 0 ? list[this.index] ?? null : null;
    }
    override async gotoFirst() {
      this.index = list.length > 0 ? 0 : -1;
      return this.index >= 0;
    }
    override async gotoLast() {
      this.index = list.length - 1;
      return this.index >= 0;
    }
    override async gotoNext() {
      if (this.index + 1 >= list.length) return false;
      this.index++;
      return true;
    }
    override async gotoPrev() {
      if (this.index <= 0) return false;
      this.index--;
      return true;
    }
    override gotoNextSibling() {
      return this.gotoNext();
    }
    override gotoPrevSibling() {
      return this.gotoPrev();
    }
    override async gotoParent() {
      return false;
    }
    override async gotoFirstChild() {
      return false;
    }
    override async gotoLastChild() {
      return false;
    }
    override async getPos(position: string) {
      const index = indexOfPosition.get(position);
      return index === undefined ? null : list[index]!;
    }
    override async gotoPos(position: string) {
      const index = indexOfPosition.get(position);
      if (index === undefined) return false;
      this.index = index;
      return true;
    }
    override async gotoNextSelected() {
      while (await this.gotoNext()) {
        const entry = list[this.index]!;
        if (this.isSelected(entry.origin, entry.docId)) return true;
      }
      return false;
    }
    override async gotoPrevSelected() {
      while (await this.gotoPrev()) {
        const entry = list[this.index]!;
        if (this.isSelected(entry.origin, entry.docId)) return true;
      }
      return false;
    }
    /** The base class reads its own tree cursor: read the merged list instead. */
    override async readEntries(options: import("mindoodb").ReadEntriesOptions) {
      const out: import("mindoodb").ViewEntry[] = [];
      if (options.count <= 0) return out;
      const take = () => {
        const entry = this.index >= 0 ? list[this.index] : undefined;
        if (entry && (!options.selectedOnly || this.isSelected(entry.origin, entry.docId))) out.push(entry);
      };
      const step = options.backwards
        ? options.selectedOnly ? () => this.gotoPrevSelected() : () => this.gotoPrev()
        : options.selectedOnly ? () => this.gotoNextSelected() : () => this.gotoNext();
      if (options.includeCurrent) take();
      while (out.length < options.count && (await step())) take();
      return out;
    }
  }
  return new MergedListNavigator(
    view,
    view.getRoot(),
    mindoodb.WithCategories.NO,
    mindoodb.WithDocuments.YES,
    null,
    false,
  );
}

function normalizePageLimit(limit?: number): number {
  return Math.max(1, Math.min(1000, Math.trunc(limit ?? 100)));
}

async function pageEntries(
  navigator: import("mindoodb").VirtualViewNavigator,
  direction: "forward" | "backward",
  options: MindooDBAppViewNavigatorPageOptions = {},
): Promise<MindooDBAppViewNavigatorPageResult> {
  const startOk = options.startPosition
    ? await navigator.gotoPos(options.startPosition)
    : direction === "forward"
      ? await navigator.gotoFirst()
      : await navigator.gotoLast();
  if (!startOk) {
    return { entries: [], nextPosition: null, hasMore: false };
  }
  // The page plus the entry after it (the next page's start), as Haven reads it.
  const limit = normalizePageLimit(options.limit);
  const read = await navigator.readEntries({
    count: limit + 1,
    backwards: direction === "backward",
    selectedOnly: options.selectedOnly,
    includeCurrent: true,
  });
  const hasMore = read.length > limit;
  return {
    entries: read.slice(0, limit).map((entry) => serializeEntry(navigator, entry)),
    nextPosition: hasMore ? read[limit]!.getPositionStr() : null,
    hasMore,
  };
}

async function resolveEntry(
  navigator: import("mindoodb").VirtualViewNavigator,
  entryKey: string,
): Promise<import("mindoodb").ViewEntry> {
  const entry = await navigator.getPos(entryKey);
  if (!entry) {
    throw new Error(`Unknown view entry: ${entryKey}`);
  }
  return entry;
}

function wrapNavigator(
  definition: MindooDBAppViewDefinition,
  navigator: import("mindoodb").VirtualViewNavigator,
): MindooDBAppViewNavigator {
  const updateListeners = new Set<(stats: MindooDBAppViewUpdateStats) => void>();
  let viewCursor: string | null = null;

  return {
    async getDefinition() {
      return definition;
    },
    async getViewCursor() {
      return viewCursor;
    },
    async refresh() {
      return viewCursor;
    },
    // createLiveMockViewNavigator answers for views that fill in steps.
    async updateView() {
      return { phase: "view", source: "", processed: 0, total: 0, done: true };
    },
    isComplete: () => true,
    onDidUpdate(listener) {
      updateListeners.add(listener);
      return () => updateListeners.delete(listener);
    },
    async getCurrentEntry() {
      const entry = await navigator.getCurrentEntry();
      return entry ? serializeEntry(navigator, entry) : null;
    },
    async gotoFirst() {
      return navigator.gotoFirst();
    },
    async gotoLast() {
      return navigator.gotoLast();
    },
    async gotoNext() {
      return navigator.gotoNext();
    },
    async gotoPrev() {
      return navigator.gotoPrev();
    },
    async gotoNextSibling() {
      return navigator.gotoNextSibling();
    },
    async gotoPrevSibling() {
      return navigator.gotoPrevSibling();
    },
    async gotoParent() {
      return navigator.gotoParent();
    },
    async gotoFirstChild() {
      return navigator.gotoFirstChild();
    },
    async gotoLastChild() {
      return navigator.gotoLastChild();
    },
    async gotoPos(position) {
      return navigator.gotoPos(position);
    },
    async getPos(position) {
      const entry = await navigator.getPos(position);
      return entry ? serializeEntry(navigator, entry) : null;
    },
    async findCategoryEntryByParts(parts) {
      const entry = await navigator.findCategoryEntryByParts(parts);
      return entry ? serializeEntry(navigator, entry) : null;
    },
    async entriesForward(options) {
      return pageEntries(navigator, "forward", options);
    },
    async entriesBackward(options) {
      return pageEntries(navigator, "backward", options);
    },
    async gotoNextSelected() {
      return navigator.gotoNextSelected();
    },
    async gotoPrevSelected() {
      return navigator.gotoPrevSelected();
    },
    async select(origin, docId, selectParentCategories = false) {
      navigator.select(origin, docId, selectParentCategories);
    },
    async deselect(origin, docId) {
      navigator.deselect(origin, docId);
    },
    async selectAllEntries() {
      navigator.selectAllEntries();
    },
    async deselectAllEntries() {
      navigator.deselectAllEntries();
    },
    async isSelected(origin, docId) {
      return navigator.isSelected(origin, docId);
    },
    async getSelectionState() {
      return {
        selectAllByDefault: navigator.isSelectAllByDefault(),
        entryKeys: Array.from(navigator.getSelectedOrDeselectedEntries()),
      };
    },
    async setSelectionState(state: MindooDBAppViewNavigatorSelectionState) {
      if (state.selectAllByDefault) navigator.selectAllEntries();
      else navigator.deselectAllEntries();
      navigator.setSelectedOrDeselectedEntries(new Set(state.entryKeys));
    },
    async expand(origin, docId) {
      navigator.expand(origin, docId);
    },
    async collapse(origin, docId) {
      navigator.collapse(origin, docId);
    },
    async expandAll() {
      navigator.expandAll();
    },
    async collapseAll() {
      navigator.collapseAll();
    },
    async expandToLevel(level) {
      navigator.expandToLevel(level);
    },
    async isExpanded(entryKey) {
      const entry = await navigator.getPos(entryKey);
      return entry ? navigator.isExpanded(entry) : false;
    },
    async getExpansionState() {
      return {
        expandAllByDefault: navigator.isExpandAllByDefault(),
        expandLevel: navigator.getExpandLevel(),
        entryKeys: Array.from(navigator.getExpandedOrCollapsedEntries()),
      };
    },
    async setExpansionState(state: MindooDBAppViewNavigatorExpansionState) {
      if (state.expandAllByDefault) navigator.expandAll();
      else navigator.collapseAll();
      navigator.expandToLevel(state.expandLevel);
      navigator.setExpandedOrCollapsedEntries(new Set(state.entryKeys));
    },
    async childEntries(entryKey, descending) {
      return (await navigator.childEntries(await resolveEntry(navigator, entryKey), descending)).map((entry) => serializeEntry(navigator, entry));
    },
    async childCategories(entryKey, descending) {
      return (await navigator.childCategories(await resolveEntry(navigator, entryKey), descending)).map((entry) => serializeEntry(navigator, entry));
    },
    async childDocuments(entryKey, descending) {
      return (await navigator.childDocuments(await resolveEntry(navigator, entryKey), descending)).map((entry) => serializeEntry(navigator, entry));
    },
    async childCategoriesByKey(entryKey, key, exact, descending) {
      return (
        await navigator.childCategoriesByKey(
          await resolveEntry(navigator, entryKey),
          String(key ?? ""),
          Boolean(exact),
          descending,
        )
      ).map((entry) => serializeEntry(navigator, entry));
    },
    async childDocumentsByKey(entryKey, key, exact, descending) {
      return (
        await navigator.childDocumentsByKey(
          await resolveEntry(navigator, entryKey),
          String(key ?? ""),
          Boolean(exact),
          descending,
        )
      ).map((entry) => serializeEntry(navigator, entry));
    },
    async childCategoriesBetween(entryKey, range: MindooDBAppViewNavigatorRangeQuery) {
      return (
        await navigator.childCategoriesBetween(
          await resolveEntry(navigator, entryKey),
          range.startKey,
          range.endKey,
          range.descending,
        )
      ).map((entry) => serializeEntry(navigator, entry));
    },
    async childDocumentsBetween(entryKey, range: MindooDBAppViewNavigatorRangeQuery) {
      return (
        await navigator.childDocumentsBetween(
          await resolveEntry(navigator, entryKey),
          range.startKey,
          range.endKey,
          range.descending,
        )
      ).map((entry) => serializeEntry(navigator, entry));
    },
    async getSortedDocIds(descending): Promise<MindooDBAppScopedDocId[]> {
      const page = await pageEntries(navigator, descending ? "backward" : "forward", { limit: 1000 });
      return collectSortedDocIds(page.entries);
    },
    async getSortedDocIdsScoped(entryKey, descending): Promise<MindooDBAppScopedDocId[]> {
      const docs = await navigator.childDocuments(await resolveEntry(navigator, entryKey), descending);
      return docs.map((entry) => ({ origin: entry.origin, docId: entry.docId }));
    },
    async dispose() {
      updateListeners.clear();
    },
  };
}

function collectSortedDocIds(entries: MindooDBAppViewEntry[]): MindooDBAppScopedDocId[] {
  const results: MindooDBAppScopedDocId[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (entry.kind !== "document" || !entry.docId) continue;
    const key = `${entry.origin}:${entry.docId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ origin: entry.origin, docId: entry.docId });
  }
  return results;
}

/**
 * Build an async SDK navigator that evaluates `input.definition` against the
 * provided materialised documents (same engine Haven uses for bridge views).
 *
 * Returns `null` when the optional `mindoodb` peer is not installed.
 */
export async function createEvaluatingViewNavigator(
  input: MindooDBAppCreateViewNavigatorInput,
  documents: EvaluatingViewDocument[],
): Promise<MindooDBAppViewNavigator | null> {
  const mindoodb = await loadMindoodbForTesting();
  if (!mindoodb) return null;

  const view = await buildVirtualView(
    mindoodb,
    input.definition,
    documents,
    input.categorizationStyle,
  );
  const navigator = await createCoreNavigator(mindoodb, view, input.options);
  return wrapNavigator(input.definition, navigator);
}
