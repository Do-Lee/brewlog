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
  remove: (id: string) => Promise<EntityFor<K> | undefined>;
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
  const now = options.now ?? (() => new Date().toISOString());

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
      const db = await database;
      const tx = db.transaction([store, "outbox"], "readwrite");
      const entityStore = tx.objectStore(store);
      const existing = await entityStore.get(syncFields(entity).id);
      const timestamp = now();
      const existingFields = existing ? syncFields(existing) : undefined;

      const next = {
        ...entity,
        localOwnerId:
          existingFields?.localOwnerId ?? syncFields(entity).localOwnerId,
        createdAt: existingFields?.createdAt ?? timestamp,
        updatedAt: timestamp,
        deletedAt: existingFields?.deletedAt ?? null,
        version: (existingFields?.version ?? 0) + 1,
      } as EntityFor<K>;

      await entityStore.put(next);
      await tx.objectStore("outbox").add({
        table: store,
        recordId: syncFields(next).id,
        op: "upsert",
        queuedAt: timestamp,
      });
      await tx.done;
      return next;
    },

    async remove(id) {
      const db = await database;
      const tx = db.transaction([store, "outbox"], "readwrite");
      const entityStore = tx.objectStore(store);
      const existing = await entityStore.get(id);
      if (!existing) {
        await tx.done;
        return undefined;
      }
      const fields = syncFields(existing);
      if (fields.localOwnerId !== ownerId) {
        await tx.done;
        return undefined;
      }
      const timestamp = now();
      const next = {
        ...existing,
        updatedAt: timestamp,
        deletedAt: timestamp,
        version: fields.version + 1,
      } as EntityFor<K>;
      await entityStore.put(next);
      await tx.objectStore("outbox").add({
        table: store,
        recordId: id,
        op: "delete",
        queuedAt: timestamp,
      });
      await tx.done;
      return next;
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
