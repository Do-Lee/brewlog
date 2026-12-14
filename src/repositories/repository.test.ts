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
    const { db, repo } = setup();
    const other = createRepository(db, "beans", { ownerId: "other-owner" });
    await repo.save(bean("mine"));
    await other.save(bean("theirs", "other-owner"));
    await expect(repo.save(bean("theirs"))).rejects.toThrow("Owner mismatch");
    await expect(repo.save(bean("new", "other-owner"))).rejects.toThrow("Owner mismatch");
    expect((await other.get("theirs"))?.version).toBe(1);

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

describe("atomic backup restore", () => {
  test("a later conflict rolls back prior rows and their outbox entries", async () => {
    const { restoreBackup } = await import("./restore");
    const { db, repo } = setup();
    await repo.save(bean("local"));
    await expect(restoreBackup(await db, {
      schemaVersion: 1, exportedAt: NOW,
      tables: { beans: [
        { ...bean("new") },
        { ...bean("local"), updatedAt: "2020-01-01T00:00:00Z" },
      ] },
    })).rejects.toThrow("Backup conflict");
    expect(await repo.get("new")).toBeUndefined();
    expect(await repo.pendingOutbox()).toHaveLength(1);
    expect((await repo.get("local"))?.version).toBe(1);
  });

  test("restored tombstones stay hidden and enqueue deletes", async () => {
    const { restoreBackup } = await import("./restore");
    const { db, repo } = setup();
    await restoreBackup(await db, {
      schemaVersion: 1, exportedAt: NOW,
      tables: { beans: [{ ...bean("removed"), deletedAt: NOW }] },
    });
    expect(await repo.list()).toEqual([]);
    expect((await repo.pendingOutbox())[0].op).toBe("delete");
  });
});

test("restoring a reordered step cannot invalidate the next export",async()=>{
  const {restoreBackup}=await import("./restore");
  const {db,repo}=setup();
  const steps=createRepository(db,"recipe_steps",{now:()=>NOW});
  const a=await steps.save({...newSyncFields("a","guest",NOW),recipeId:"r",title:"A",
    instruction:null,stepOrder:0,targetWaterG:50,durationS:30,temperatureC:null});
  const b=await steps.save({...a,id:"b",title:"B",stepOrder:1,version:0});
  const before=await steps.pendingOutbox();
  await expect(restoreBackup(await db,{schemaVersion:1,exportedAt:NOW,tables:{
    beans:[{...bean("uncommitted")}],recipe_steps:[{...b,stepOrder:0}],
  }})).rejects.toThrow("Backup conflict");
  expect(await steps.get("b")).toEqual(b);
  expect(await steps.pendingOutbox()).toEqual(before);
  expect(await repo.get("uncommitted")).toBeUndefined();
  expect(await repo.pendingOutbox()).toHaveLength(0);
});

test("stale delete keeps the newer edit and creates no outbox entry",async()=>{
  const {repo}=setup();
  const old=await repo.save(bean("b1"));
  const fresh=await repo.save({...old,name:"Latest"});
  const before=await repo.pendingOutbox();
  await expect(repo.remove(old.id,old.version)).rejects.toThrow("Record changed");
  expect(await repo.get(old.id)).toEqual(fresh);
  expect(await repo.pendingOutbox()).toEqual(before);
  expect((await repo.remove(old.id,fresh.version))?.deletedAt).toBe(NOW);
});
