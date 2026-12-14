import { describe, expect, test } from "vitest";

import type { SyncFields } from "../models/types";
import {
  applyImport,
  BACKUP_TABLES,
  parseBackup,
  previewImport,
  type RestoreTargets,
} from "./backup-service";

const NOW = "2026-12-11T10:00:00.000Z";

function memoryTargets(): RestoreTargets & {
  rows: Map<string, Map<string, SyncFields>>;
} {
  const rows = new Map<string, Map<string, SyncFields>>();
  const targets = {} as RestoreTargets;
  for (const table of BACKUP_TABLES) {
    rows.set(table, new Map());
    targets[table] = {
      async get(id) {
        return rows.get(table)?.get(id);
      },
      async save(row) {
        rows.get(table)?.set(String(row.id), row);
        return row;
      },
    };
  }
  return Object.assign(targets, { rows });
}

function backupText(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    schemaVersion: 1,
    exportedAt: NOW,
    tables: {
      beans: [
        {
          id: "bean-1",
          name: "가져온 원두",
          status: "active", isPrimary: false, bagSizeG: null, notes: null,
          roaster: null, origin: null, process: null, roastLevel: null,
          roastDate: null, openedAt: null,
          userId: "other-user",
          localOwnerId: "other-owner",
          createdAt: NOW,
          updatedAt: NOW,
          deletedAt: null,
          version: 7,
        },
      ],
    },
    ...overrides,
  });
}

describe("parseBackup", () => {
  test("accepts a v1 payload and keeps known tables", () => {
    const result = parseBackup(backupText());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.tables.beans).toHaveLength(1);
      expect(result.payload.tables.recipes).toBeUndefined();
    }
  });

  test("rejects bad JSON, missing ids and unsupported versions", () => {
    expect(parseBackup("{")).toEqual({ ok: false, error: "JSON을 읽을 수 없어요." });
    expect(parseBackup(JSON.stringify({ schemaVersion: 1, tables: { beans: [{ name: "x" }] } }))).toEqual({
      ok: false,
      error: "beans에 id가 없는 행이 있어요.",
    });
    expect(
      parseBackup(JSON.stringify({ schemaVersion: 99, tables: {} })),
    ).toEqual({ ok: false, error: "지원하지 않는 버전이에요 (v99)." });
  });
});

describe("import", () => {
  test("previews added rows on an empty store", async () => {
    const parsed = parseBackup(backupText());
    if (!parsed.ok) throw new Error(parsed.error);
    const counts = await previewImport(parsed.payload, memoryTargets());
    expect(counts.beans).toEqual({ added: 1, updated: 0, conflicts: 0 });
  });

  test("previews a conflict when the local row is newer", async () => {
    const parsed = parseBackup(backupText());
    if (!parsed.ok) throw new Error(parsed.error);
    const targets = memoryTargets();
    targets.rows.get("beans")?.set("bean-1", {
      id: "bean-1",
      userId: null,
      localOwnerId: "guest",
      createdAt: NOW,
      updatedAt: "2026-12-12T00:00:00.000Z",
      deletedAt: null,
      version: 2,
    });
    const counts = await previewImport(parsed.payload, targets);
    expect(counts.beans).toEqual({ added: 0, updated: 0, conflicts: 1 });
  });

  test("applies rows with normalized ownership and tombstones", async () => {
    const parsed = parseBackup(backupText());
    if (!parsed.ok) throw new Error(parsed.error);
    const targets = memoryTargets();

    const result = await applyImport(parsed.payload, targets);

    expect(result.applied).toBe(1);
    const saved = targets.rows.get("beans")?.get("bean-1");
    expect(saved?.userId).toBeNull();
    expect(saved?.localOwnerId).toBe("guest");
    expect(saved?.deletedAt).toBeNull();
    expect(saved?.version).toBe(0);
  });
});

describe("v1 field and relationship validation", () => {
  test.each([
    { status: "unknown" }, { isPrimary: "yes" }, { bagSizeG: -1 },
    { roastDate: "2026-02-30" }, { id: "../x" }, { notes: {} },
    { updatedAt: "2020" }, { version: 1.5 }, { unexpected: true },
  ])("rejects malformed bean %o", (change) => {
    const backup = JSON.parse(backupText());
    Object.assign(backup.tables.beans[0], change);
    expect(parseBackup(JSON.stringify(backup)).ok).toBe(false);
  });

  test("rejects duplicate ids and mismatched or orphan flavor sources", () => {
    const backup = JSON.parse(backupText());
    const bean = backup.tables.beans[0];
    const { id, userId, localOwnerId, version, createdAt, updatedAt, deletedAt } = bean;
    const note = {
      id: "note", userId, localOwnerId, version, createdAt, updatedAt, deletedAt,
      source: "roaster", categoryKey: "fruity", detailKey: "lemon",
      position: 0, beanId: id, tastingId: null,
    };
    backup.tables.flavor_notes = [note];
    expect(parseBackup(JSON.stringify(backup)).ok).toBe(true);
    for (const change of [{ detailKey: "bad" }, { source: "user" }, { beanId: "missing" }]) {
      backup.tables.flavor_notes = [{ ...note, ...change }];
      expect(parseBackup(JSON.stringify(backup)).ok).toBe(false);
    }
    expect(parseBackup(backupText({ tables: { beans: [bean, bean] } })).ok).toBe(false);
  });
});
