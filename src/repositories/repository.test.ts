import "fake-indexeddb/auto";

import { describe, expect, test } from "vitest";

import { newSyncFields } from "../models/entity";
import type { Bean } from "../models/types";
import { openBrewLogDb } from "./db";
import { createRepository } from "./repository";

const NOW = "2026-12-11T10:00:00.000Z";

function bean(id: string, owner = "guest"): Bean {
  return {
    ...newSyncFields(id, owner, NOW),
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

function setup() {
  const db = openBrewLogDb(`brewlog-test-${crypto.randomUUID()}`);
  const repo = createRepository(db, "beans", { now: () => NOW });
  return { db, repo };
}

describe("createRepository", () => {
  test("saves bump version and queue one outbox entry per write", async () => {
    const { repo } = setup();

    const first = await repo.save(bean("b1"));
    expect(first.version).toBe(1);
    expect(first.createdAt).toBe(NOW);

    const second = await repo.save({ ...first, name: "Renamed" });
    expect(second.version).toBe(2);
    expect(second.createdAt).toBe(NOW);

    const outbox = await repo.pendingOutbox();
    expect(outbox.map((entry) => entry.op)).toEqual(["upsert", "upsert"]);
    expect(outbox.map((entry) => entry.recordId)).toEqual(["b1", "b1"]);
  });

  test("remove writes a tombstone and a delete entry; list hides it", async () => {
    const { repo } = setup();
    await repo.save(bean("b1"));

    const removed = await repo.remove("b1");
    expect(removed?.deletedAt).toBe(NOW);

    expect(await repo.list()).toHaveLength(0);
    expect(await repo.list({ includeDeleted: true })).toHaveLength(1);

    const outbox = await repo.pendingOutbox();
    expect(outbox.map((entry) => entry.op)).toEqual(["upsert", "delete"]);
  });

  test("keeps owners apart", async () => {
    const { repo } = setup();
    await repo.save(bean("mine", "guest"));
    await repo.save(bean("theirs", "other-owner"));

    const rows = await repo.list();
    expect(rows.map((row) => row.id)).toEqual(["mine"]);
    expect(await repo.get("theirs")).toBeUndefined();
  });

  test("data survives closing and reopening the database", async () => {
    const name = `brewlog-test-${crypto.randomUUID()}`;
    const first = await openBrewLogDb(name);
    await createRepository(Promise.resolve(first), "beans").save(bean("persisted"));
    first.close();

    const second = await openBrewLogDb(name);
    const rows = await createRepository(Promise.resolve(second), "beans").list();
    expect(rows.map((row) => row.id)).toEqual(["persisted"]);
    second.close();
  });
});
