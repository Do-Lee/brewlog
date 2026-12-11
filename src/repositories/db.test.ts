import "fake-indexeddb/auto";

import { openDB } from "idb";
import type { IDBPDatabase } from "idb";
import { describe, expect, test } from "vitest";

import { newSyncFields } from "../models/entity";
import type { Bean } from "../models/types";
import { openBrewLogDb, upgrade, type BrewLogDB } from "./db";

const NOW = "2026-12-11T10:00:00.000Z";

function bean(id: string): Bean {
  return {
    ...newSyncFields(id, "guest", NOW),
    name: `Bean ${id}`,
    roaster: null,
    origin: null,
    process: null,
    roastLevel: null,
    roastDate: null,
    openedAt: null,
    bagSizeG: null,
    status: "active",
    isPrimary: false,
    notes: null,
  };
}

describe("IndexedDB schema", () => {
  test("v1 creates every domain store plus outbox and meta", async () => {
    const db = await openBrewLogDb(`brewlog-test-${crypto.randomUUID()}`);
    expect([...db.objectStoreNames]).toEqual(
      expect.arrayContaining([
        "beans",
        "equipment",
        "water_brands",
        "recipes",
        "recipe_steps",
        "brew_logs",
        "brew_log_events",
        "tastings",
        "flavor_notes",
        "outbox",
        "meta",
      ]),
    );
    db.close();
  });

  test("a synthetic v2 upgrade keeps v1 rows", async () => {
    const name = `brewlog-test-${crypto.randomUUID()}`;
    const v1 = await openBrewLogDb(name);
    await v1.put("beans", bean("bean-1"));
    v1.close();

    type V2 = BrewLogDB & { synthetic_v2: { key: string; value: unknown } };
    const v2 = await openDB<V2>(name, 2, {
      upgrade(db, oldVersion) {
        // Exercise the real v1 migration function; it is a no-op at 1+.
        upgrade(db as unknown as IDBPDatabase<BrewLogDB>, oldVersion);
        db.createObjectStore("synthetic_v2");
      },
    });

    expect(await v2.get("beans", "bean-1")).toEqual(bean("bean-1"));
    expect([...v2.objectStoreNames]).toContain("synthetic_v2");
    v2.close();
  });
});
