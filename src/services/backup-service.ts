import type { Bean, BrewLog, BrewLogEvent, Equipment, FlavorNote, Recipe, RecipeStep, Tasting, WaterBrand } from "../models/types";
import { t } from "../i18n";
import { validBackupRow, validRelations, timestamp } from "./backup-validation";
import type { SyncFields } from "../models/types";

export const BACKUP_SCHEMA_VERSION = 1;

export const BACKUP_TABLES = [
  "beans",
  "equipment",
  "water_brands",
  "recipes",
  "recipe_steps",
  "brew_logs",
  "brew_log_events",
  "tastings",
  "flavor_notes",
] as const;

export type BackupTable = (typeof BACKUP_TABLES)[number];

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  tables: Partial<Record<BackupTable, Array<Record<string, unknown>>>>;
}

export type ParseBackupResult =
  | { ok: true; payload: BackupPayload }
  | { ok: false; error: string };

function isRow(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseBackup(text: string): ParseBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: t("backup.could-not-read-the-json") };
  }
  if (!isRow(raw)) return { ok: false, error: t("backup.invalid-backup-format") };

  const version = raw.schemaVersion;
  if (typeof version !== "number") {
    return { ok: false, error: t("backup.missing-schemaversion") };
  }
  if (version > BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: t("backup.unsupported-version-v-0", version) };
  }
  if (version !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: t("backup.migration-required-v-0", version) };
  }

  const tables = raw.tables;
  if (!isRow(tables)) return { ok: false, error: t("backup.missing-tables") };

  const clean: BackupPayload["tables"] = {};
  for (const table of BACKUP_TABLES) {
    const rows = tables[table];
    if (rows === undefined) continue;
    if (!Array.isArray(rows)) {
      return { ok: false, error: t("backup.0-must-be-an-array", table) };
    }
    const ids = new Set<string>();
    for (const row of rows) {
      if (!isRow(row) || typeof row.id !== "string") {
        return { ok: false, error: t("backup.a-row-in-0-has-no-id", table) };
      }
      if (ids.has(row.id) || !validBackupRow(table, row)) {
        return { ok: false, error: "invalidRow" };
      }
      ids.add(row.id);
    }
    clean[table] = rows as Array<Record<string, unknown>>;
  }

  if (!timestamp(raw.exportedAt) || !Object.keys(tables).length ||
      Object.keys(tables).some(key => !Object.hasOwn(clean, key)) || !validRelations(clean)) {
    return { ok: false, error: "invalidRow" };
  }
  return {
    ok: true,
    payload: {
      schemaVersion: version,
      exportedAt: String(raw.exportedAt ?? ""),
      tables: clean,
    },
  };
}

export interface RestoreTarget {
  get: (id: string) => Promise<SyncFields | undefined>;
  save: (row: SyncFields & Record<string, unknown>) => Promise<unknown>;
}

export type RestoreTargets = Record<BackupTable, RestoreTarget>;

export function restoreTarget<T extends SyncFields>(repo: {
  get: (id: string) => Promise<T | undefined>;
  save: (entity: T) => Promise<T>;
}): RestoreTarget {
  return {
    get: (id) => repo.get(id),
    // Rows come from a validated backup of this same schema.
    save: (row) => repo.save(row as T),
  };
}

export interface ImportCounts {
  added: number;
  updated: number;
  conflicts: number;
}

function conflicts(row: Record<string, unknown>, existing: SyncFields) {
  return existing.deletedAt !== null || row.deletedAt !== null ||
    typeof row.updatedAt !== "string" || !(Date.parse(row.updatedAt) >= Date.parse(existing.updatedAt));
}

export async function previewImport(
  payload: BackupPayload,
  targets: RestoreTargets,
): Promise<Record<string, ImportCounts>> {
  const result: Record<string, ImportCounts> = {};
  for (const table of BACKUP_TABLES) {
    const rows = payload.tables[table];
    if (!rows) continue;
    const counts: ImportCounts = { added: 0, updated: 0, conflicts: 0 };
    for (const row of rows) {
      const existing = await targets[table].get(String(row.id));
      if (!existing) {
        counts.added += 1;
      } else if (conflicts(row, existing)) {
        counts.conflicts += 1;
      } else {
        counts.updated += 1;
      }
    }
    result[table] = counts;
  }
  return result;
}

/**
 * Writes a validated backup back through the repositories, so every imported
 * row also enters the outbox and will sync.
 * Normalization: user_id is cleared (server default on push), version is left
 * to the repository's optimistic counter, tombstones are preserved, and rows
 * from another owner become the current local owner.
 */
export async function applyImport(
  payload: BackupPayload,
  targets: RestoreTargets,
  options: { ownerId?: string } = {},
): Promise<{ applied: number }> {
  const ownerId = options.ownerId ?? "guest";
  let applied = 0;

  for (const table of BACKUP_TABLES) {
    const rows = payload.tables[table];
    if (!rows) continue;
    for (const row of rows) {
      const existing = await targets[table].get(String(row.id));
      if (existing && conflicts(row, existing)) throw new Error("Backup conflict");
      const normalized = {
        ...row,
        createdAt: existing?.createdAt ?? row.createdAt,
        userId: null,
        localOwnerId: existing?.localOwnerId ?? ownerId,
        deletedAt: typeof row.deletedAt === "string" ? row.deletedAt : null,
        version: existing?.version ?? 0,
      } as SyncFields & Record<string, unknown>;
      await targets[table].save(normalized);
      applied += 1;
    }
  }

  return { applied };
}

export function buildBackup(data: {
  beans: Bean[]; equipment: Equipment[]; water: WaterBrand[];
  recipes: Recipe[]; recipeSteps: RecipeStep[]; logs: BrewLog[];
  events: BrewLogEvent[]; tastings: Tasting[]; flavors: FlavorNote[];
}) {
  const beans = new Set(data.beans.map(row => row.id));
  const recipes = new Set(data.recipes.map(row => row.id));
  const logs = new Set(data.logs.map(row => row.id));
  const tastings = data.tastings.filter(row => logs.has(row.brewLogId));
  const tastingIds = new Set(tastings.map(row => row.id));
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    tables: {
      beans: data.beans,
      recipes: data.recipes,
      recipe_steps: data.recipeSteps.filter(row => recipes.has(row.recipeId)),
      brew_logs: data.logs,
      brew_log_events: data.events.filter(row => logs.has(row.logId)),
      tastings,
      flavor_notes: data.flavors.filter(row => row.source === "user"
        ? row.tastingId && tastingIds.has(row.tastingId)
        : row.beanId && beans.has(row.beanId)),
      equipment: data.equipment,
      water_brands: data.water,
    },
  };
}
