import { openDB } from "idb";
import type { DBSchema, IDBPDatabase } from "idb";

import type {
  Bean,
  BrewLog,
  BrewLogEvent,
  Equipment,
  FlavorNote,
  Recipe,
  RecipeStep,
  Tasting,
  WaterBrand,
} from "../models/types";

export const DB_NAME = "brewlog";
export const SCHEMA_VERSION = 1;

export interface OutboxEntry {
  seq?: number;
  table: string;
  recordId: string;
  op: "upsert" | "delete";
  queuedAt: string;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}

// A type alias (not an interface) so idb's index-key assignability check works.
type OwnerIndex = {
  "by-owner-updated": [string, string];
};

export interface BrewLogDB extends DBSchema {
  beans: { key: string; value: Bean; indexes: OwnerIndex };
  equipment: { key: string; value: Equipment; indexes: OwnerIndex };
  water_brands: { key: string; value: WaterBrand; indexes: OwnerIndex };
  recipes: { key: string; value: Recipe; indexes: OwnerIndex };
  recipe_steps: { key: string; value: RecipeStep; indexes: OwnerIndex };
  brew_logs: { key: string; value: BrewLog; indexes: OwnerIndex };
  brew_log_events: { key: string; value: BrewLogEvent; indexes: OwnerIndex };
  tastings: { key: string; value: Tasting; indexes: OwnerIndex };
  flavor_notes: { key: string; value: FlavorNote; indexes: OwnerIndex };
  outbox: {
    key: number;
    value: OutboxEntry;
    indexes: { "by-table": string };
  };
  meta: { key: string; value: MetaEntry };
}

export type DomainStore =
  | "beans"
  | "equipment"
  | "water_brands"
  | "recipes"
  | "recipe_steps"
  | "brew_logs"
  | "brew_log_events"
  | "tastings"
  | "flavor_notes";

/** v1 creates every domain store plus outbox and meta. */
export function upgrade(db: IDBPDatabase<BrewLogDB>, oldVersion: number): void {
  if (oldVersion >= 1) return;

  const beans = db.createObjectStore("beans", { keyPath: "id" });
  beans.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const equipment = db.createObjectStore("equipment", { keyPath: "id" });
  equipment.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const waterBrands = db.createObjectStore("water_brands", { keyPath: "id" });
  waterBrands.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const recipes = db.createObjectStore("recipes", { keyPath: "id" });
  recipes.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const recipeSteps = db.createObjectStore("recipe_steps", { keyPath: "id" });
  recipeSteps.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const brewLogs = db.createObjectStore("brew_logs", { keyPath: "id" });
  brewLogs.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const brewLogEvents = db.createObjectStore("brew_log_events", { keyPath: "id" });
  brewLogEvents.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const tastings = db.createObjectStore("tastings", { keyPath: "id" });
  tastings.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const flavorNotes = db.createObjectStore("flavor_notes", { keyPath: "id" });
  flavorNotes.createIndex("by-owner-updated", ["localOwnerId", "updatedAt"]);

  const outbox = db.createObjectStore("outbox", {
    keyPath: "seq",
    autoIncrement: true,
  });
  outbox.createIndex("by-table", "table");

  db.createObjectStore("meta", { keyPath: "key" });
}

export function openBrewLogDb(
  name: string = DB_NAME,
): Promise<IDBPDatabase<BrewLogDB>> {
  return openDB<BrewLogDB>(name, SCHEMA_VERSION, { upgrade });
}
