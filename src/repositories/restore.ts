import type { IDBPDatabase } from "idb";
import type { BrewLogDB, DomainStore } from "./db";
import { GUEST_OWNER } from "./repository";
import {
  applyImport, BACKUP_TABLES, type BackupPayload, type RestoreTargets,
} from "../services/backup-service";

// Keep the conflict recheck, all nine tables and the outbox in one commit.
export async function restoreBackup(db: IDBPDatabase<BrewLogDB>, payload: BackupPayload) {
  const tx = db.transaction([...BACKUP_TABLES, "outbox"], "readwrite");
  const targets = {} as RestoreTargets;
  for (const table of BACKUP_TABLES) {
    const store = tx.objectStore(table);
    targets[table] = {
      async get(id) {
        const row = await store.get(id);
        if (row && row.localOwnerId !== GUEST_OWNER) throw new Error("Owner mismatch");
        return row;
      },
      async save(row) {
        const now = new Date().toISOString();
        const next = { ...row, updatedAt: now, version: row.version + 1 };
        await store.put(next as BrewLogDB[DomainStore]["value"]);
        await tx.objectStore("outbox").add({
          table, recordId: row.id, queuedAt: now, op: row.deletedAt ? "delete" : "upsert",
        });
      },
    };
  }
  try {
    const result = await applyImport(payload, targets);
    const keys = new Set<string>();
    function checkUnique(key: unknown[]) {
      const value = JSON.stringify(key);
      if (keys.has(value)) throw new Error("Backup conflict");
      keys.add(value);
    }
    if (payload.tables.recipe_steps?.length) {
      for (const step of await tx.objectStore("recipe_steps").getAll()) {
        if (step.localOwnerId === GUEST_OWNER && !step.deletedAt)
          checkUnique(["step",step.recipeId,step.stepOrder]);
      }
    }
    if (payload.tables.flavor_notes?.length) {
      for (const note of await tx.objectStore("flavor_notes").getAll()) {
        if (note.localOwnerId === GUEST_OWNER && !note.deletedAt)
          checkUnique(["flavor",note.source,note.beanId,note.tastingId,note.categoryKey,note.detailKey]);
      }
    }
    if (payload.tables.equipment?.length) {
      for (const item of await tx.objectStore("equipment").getAll()) {
        if (item.localOwnerId === GUEST_OWNER && !item.deletedAt && item.isPrimary)
          checkUnique(["primary",item.type]);
      }
    }
    await tx.done;
    return result;
  } catch (error) {
    try { tx.abort(); } catch { /* IndexedDB already aborted. */ }
    await tx.done.catch(() => undefined);
    throw error;
  }
}
