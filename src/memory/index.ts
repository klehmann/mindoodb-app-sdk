/**
 * A database that lives in the app's memory only: nothing reaches MindooDB or
 * Haven, and it is gone when the app closes or reloads. Apps use it for drafts,
 * content the user opens or an agent builds without storing it ("open without
 * saving"): the app's editor runs on it as on any database, and saving copies
 * the result into a real one.
 *
 * It has the API of a Haven database (`documents`, Automerge-backed `update` with
 * text and rich-text patches, `attachments`, `listHistory`, queries), built on
 * the same implementation as the test host's databases. Import it lazily
 * (`await import("mindoodb-app-sdk/memory")`): it is not small, and apps without
 * drafts should not load it.
 *
 * @module memory
 */
import type { MindooDBAppCapability, MindooDBAppDatabase, MindooDBAppDatabaseInfo } from "../types";
import { createStandaloneMemoryDatabase } from "../testing/index";

export interface CreateMemoryDatabaseOptions {
  /** The database's id (`database.info()`); default `memory-<n>`. Never the id of a real database. */
  id?: string;
  /** Its title; default "Draft". */
  title?: string;
}

const CAPABILITIES: MindooDBAppCapability[] = ["read", "create", "update", "delete", "history", "attachments"];

let created = 0;

/** A new, empty database in memory; see the module documentation. */
export function createMemoryDatabase(options: CreateMemoryDatabaseOptions = {}): MindooDBAppDatabase {
  created += 1;
  const info: MindooDBAppDatabaseInfo = {
    id: options.id ?? `memory-${created}`,
    title: options.title ?? "Draft",
    capabilities: [...CAPABILITIES],
    attachmentStorage: "local",
  };
  return createStandaloneMemoryDatabase(info);
}
