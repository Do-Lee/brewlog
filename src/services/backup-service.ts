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
    return { ok: false, error: "JSON을 읽을 수 없어요." };
  }
  if (!isRow(raw)) return { ok: false, error: "백업 형식이 아니에요." };

  const version = raw.schemaVersion;
  if (typeof version !== "number") {
    return { ok: false, error: "schemaVersion이 없어요." };
  }
  if (version > BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: `지원하지 않는 버전이에요 (v${version}).` };
  }
  if (version !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: `마이그레이션이 필요한 버전이에요 (v${version}).` };
  }

  const tables = raw.tables;
  if (!isRow(tables)) return { ok: false, error: "tables가 없어요." };

  const clean: BackupPayload["tables"] = {};
  for (const table of BACKUP_TABLES) {
    const rows = tables[table];
    if (rows === undefined) continue;
    if (!Array.isArray(rows)) {
      return { ok: false, error: `${table}이 배열이 아니에요.` };
    }
    for (const row of rows) {
      if (!isRow(row) || typeof row.id !== "string") {
        return { ok: false, error: `${table}에 id가 없는 행이 있어요.` };
      }
    }
    clean[table] = rows as Array<Record<string, unknown>>;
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
      } else if (
        typeof row.updatedAt === "string" &&
        row.updatedAt < existing.updatedAt
      ) {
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
      const normalized = {
        ...row,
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
