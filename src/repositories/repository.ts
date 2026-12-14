import type { IDBPDatabase } from "idb";

import type { SyncFields } from "../models/types";
import type { BrewLogDB, DomainStore, OutboxEntry } from "./db";

export const GUEST_OWNER = "guest";

type EntityFor<K extends DomainStore> = BrewLogDB[K]["value"];

export interface Repository<K extends DomainStore> {
  store: K;
  list: (options?: { includeDeleted?: boolean }) => Promise<EntityFor<K>[]>;
  get: (id: string) => Promise<EntityFor<K> | undefined>;
  save: (entity: EntityFor<K>) => Promise<EntityFor<K>>;
  remove: (id: string, expectedVersion?: number) => Promise<EntityFor<K> | undefined>;
  pendingOutbox: () => Promise<OutboxEntry[]>;
  /** Hard-deletes this owner's rows and their queued outbox entries. */
  purgeOwner: () => Promise<number>;
}

export interface RepositoryOptions {
  ownerId?: string;
  now?: () => string;
}

/**
 * idb cannot narrow a generic store key to its value type, so the boundary
 * reads the shared audit fields through this one documented cast. Every
 * domain value extends SyncFields by construction (docs/data-model.md).
 */
function syncFields<K extends DomainStore>(value: EntityFor<K>): SyncFields {
  return value as unknown as SyncFields;
}

export function createRepository<K extends DomainStore>(
  database: Promise<IDBPDatabase<BrewLogDB>>,
  store: K,
  options: RepositoryOptions = {},
): Repository<K> {
  const ownerId = options.ownerId ?? GUEST_OWNER;

  return {
    store,

    async list({ includeDeleted = false } = {}) {
      const db = await database;
      const rows = await db.getAll(store);
      return rows
        .filter((row) => {
          const fields = syncFields(row);
          return (
            fields.localOwnerId === ownerId &&
            (includeDeleted || fields.deletedAt === null)
          );
        })
        .sort((a, b) =>
          syncFields(b).updatedAt.localeCompare(syncFields(a).updatedAt),
        );
    },

    async get(id) {
      const db = await database;
      const row = await db.get(store, id);
      if (!row) return undefined;
      return syncFields(row).localOwnerId === ownerId ? row : undefined;
    },

    async save(entity) {
      const [saved] = await commitWrites(await database, [put(store, entity)], options);
      return saved as EntityFor<K>;
    },

    async remove(id, expectedVersion) {
      const [removed] = await commitWrites(await database, [remove(store, id, expectedVersion)], options);
      return removed as EntityFor<K> | undefined;
    },

    async pendingOutbox() {
      const db = await database;
      const entries = await db.getAllFromIndex("outbox", "by-table", store);
      return entries.sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
    },

    async purgeOwner() {
      const db = await database;
      const tx = db.transaction([store, "outbox"], "readwrite");
      const entityStore = tx.objectStore(store);
      const rows = await entityStore.getAll();
      const removedIds = new Set<string>();

      for (const row of rows) {
        const fields = syncFields(row);
        if (fields.localOwnerId !== ownerId) continue;
        removedIds.add(fields.id);
        await entityStore.delete(fields.id);
      }

      const outbox = tx.objectStore("outbox");
      const entries = await outbox.index("by-table").getAll(store);
      for (const entry of entries) {
        if (entry.seq !== undefined && removedIds.has(entry.recordId)) {
          await outbox.delete(entry.seq);
        }
      }

      await tx.done;
      return removedIds.size;
    },
  };
}

export type Write = {
  [K in DomainStore]: { store: K; entity: EntityFor<K> }
}[DomainStore] | { store: DomainStore; id: string; expectedVersion?: number };

export function put<K extends DomainStore>(store: K, entity: EntityFor<K>): Write {
  return { store, entity } as Write;
}

export function remove(store: DomainStore, id: string, expectedVersion?: number): Write {
  return { store, id, expectedVersion };
}

/** Collect the complete change before opening IndexedDB. Only await IDB requests inside. */
export async function commitWrites(
  db: IDBPDatabase<BrewLogDB>,
  writes: Write[],
  options: RepositoryOptions = {},
) {
  if (!writes.length) return [];
  const owner = options.ownerId ?? GUEST_OWNER;
  const timestamp = options.now?.() ?? new Date().toISOString();
  const stores = [...new Set(writes.map((write) => write.store))];
  const tx = db.transaction([...stores, "outbox"], "readwrite");
  const result: (EntityFor<DomainStore> | undefined)[] = [];
  try {
    for (const write of writes) {
      const store = tx.objectStore(write.store);
      const entity = "entity" in write ? write.entity : undefined;
      const id = "id" in write ? write.id : write.entity.id;
      const current = await store.get(id);
      if ("id" in write && write.expectedVersion !== undefined &&
          (current?.version !== write.expectedVersion || current.deletedAt)) {
        throw new Error("Record changed since it was loaded");
      }
      if (!entity && current?.localOwnerId !== owner) {
        if (writes.length > 1) throw new Error("Missing or inaccessible child");
        result.push(undefined);
        continue;
      }
      if ((current && current.localOwnerId !== owner) || (entity && entity.localOwnerId !== owner)) {
        throw new Error("Owner mismatch");
      }
      // A retry after a committed capture must not enqueue its rows again.
      const captureRow = write.store === "brew_logs" ||
        (stores.includes("brew_logs") && (write.store === "tastings" || write.store === "flavor_notes"));
      if (captureRow && entity?.version === 0 && current && !current.deletedAt) {
        const normalized={...entity,createdAt:current.createdAt,updatedAt:current.updatedAt,version:current.version}
        if(JSON.stringify(current)===JSON.stringify(normalized)){
          result.push(current)
          continue
        }
      }
      if (entity && current && (current.deletedAt || entity.version !== current.version)) {
        throw new Error("Record changed since it was loaded");
      }
      const source = entity ?? current;
      if (!source) throw new Error("Missing record");
      const next = {
        ...source,
        createdAt: current?.createdAt ?? timestamp,
        updatedAt: timestamp,
        version: (current?.version ?? 0) + 1,
        deletedAt: entity ? current?.deletedAt ?? null : timestamp,
      };
      // Demote peers under the same write lock, including concurrent tab saves.
      if (write.store === "equipment" && "isPrimary" in next && "type" in next && next.isPrimary && !next.deletedAt) {
        const equipment = tx.objectStore("equipment");
        for (const peer of await equipment.getAll()) {
          if (peer.localOwnerId !== owner || peer.deletedAt || !peer.isPrimary ||
              peer.id === id || peer.type !== next.type) continue;
          await equipment.put({ ...peer, isPrimary: false, version: peer.version + 1, updatedAt: timestamp });
          await tx.objectStore("outbox").add({
            table: "equipment", recordId: peer.id, queuedAt: timestamp, op: "upsert",
          });
        }
      }
      await store.put(next);
      await tx.objectStore("outbox").add({
        table: write.store, recordId: id, queuedAt: timestamp,
        op: next.deletedAt ? "delete" : "upsert",
      });
      result.push(next);
    }
    await tx.done;
    return result;
  } catch (error) {
    try { tx.abort(); } catch { /* Already aborted by IndexedDB. */ }
    await tx.done.catch(() => undefined);
    throw error;
  }
}
