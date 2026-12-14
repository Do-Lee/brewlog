import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { newSyncFields } from "../models/entity";
import type { Recipe, RecipeStep, Tasting, FlavorNote } from "../models/types";
import { prepareTaste, tasteWrites } from "../services/taste-service";
import { createLogFromRecipe } from "../services/log-service";
import { resolveSupply } from "../services/supply-options";
import { openBrewLogDb } from "./db";
import { commitWrites, put, remove, type Write } from "./repository";

const fields = (id: string, owner = "guest") =>
  newSyncFields(id, owner, new Date().toISOString());

test("a failed recipe edit rolls back the title, removed step and outbox", async () => {
  const db = await openBrewLogDb(crypto.randomUUID());
  const recipe = { ...fields("r"), name: "before" } as Recipe;
  const step = { ...fields("s"), recipeId: "r" } as RecipeStep;
  await commitWrites(db, [put("recipes", recipe), put("recipe_steps", step)]);
  await expect(
    commitWrites(db, [
      put("recipes", { ...recipe, version: 1, name: "after" }),
      remove("recipe_steps", "s"),
      put("recipe_steps", { ...step, ...fields("bad", "other") }),
    ]),
  ).rejects.toThrow("Owner mismatch");
  expect(await db.get("recipes", "r")).toMatchObject({
    name: "before",
    version: 1,
  });
  expect(await db.get("recipe_steps", "s")).toMatchObject({ deletedAt: null });
  expect(await db.count("outbox")).toBe(2);
  db.close();
});

test("failed flavor write leaves no tasting, note or outbox and can be retried", async () => {
  const db = await openBrewLogDb(crypto.randomUUID());
  const tasting = { ...fields("t"), brewLogId: "log" } as Tasting;
  const note = { ...fields("n"), tastingId: "t" } as FlavorNote;
  const writes = [put("tastings", tasting), put("flavor_notes", note)];
  await expect(
    commitWrites(db, [
      ...writes,
      put("flavor_notes", {
        ...note,
        ...fields("bad", "other"),
      }),
    ]),
  ).rejects.toThrow("Owner mismatch");
  for (const store of ["tastings", "flavor_notes", "outbox"] as const) {
    expect(await db.count(store)).toBe(0);
  }
  await commitWrites(db, writes);
  expect(await db.count("tastings")).toBe(1);
  expect(await db.count("flavor_notes")).toBe(1);
  expect(await db.count("outbox")).toBe(2);
  db.close();
});

test("two stale editors cannot silently overwrite the committed recipe", async () => {
  const db = await openBrewLogDb(crypto.randomUUID());
  const recipe = { ...fields("r"), name: "first" } as Recipe;
  await commitWrites(db, [put("recipes", recipe)]);
  await commitWrites(db, [
    put("recipes", { ...recipe, version: 1, name: "newer" }),
  ]);
  await expect(
    commitWrites(db, [
      put("recipes", { ...recipe, version: 1, name: "stale" }),
    ]),
  ).rejects.toThrow("Record changed");
  expect((await db.get("recipes", "r"))?.name).toBe("newer");
  expect(await db.count("outbox")).toBe(2);
  db.close();
});

test("replaying a committed capture does not duplicate its outbox entry", async () => {
  const db = await openBrewLogDb(crypto.randomUUID());
  const row = {
    ...fields("attempt"),
    notes: "ok",
  } as import("../models/types").BrewLog;
  await commitWrites(db, [put("brew_logs", row)]);
  await commitWrites(db, [put("brew_logs", row)]);
  await expect(
    commitWrites(db, [put("brew_logs", { ...row, notes: "conflict" })]),
  ).rejects.toThrow();
  expect(await db.count("outbox")).toBe(1);
  expect(await db.get("brew_logs", row.id)).toMatchObject({
    version: 1,
    notes: "ok",
  });
  db.close();
});

test("interrupted quick capture rolls back all stores and retries without duplicate taste or queue rows", async () => {
  const db = await openBrewLogDb(crypto.randomUUID());
  const supplies: Write[] = [];
  const grinderId = resolveSupply("grinder", [], "", "new grinder", supplies);
  const waterBrandId = resolveSupply("water", [], "", "new water", supplies);
  const log = createLogFromRecipe({ recipe: null, steps: [], beanId: "bean", actual: { grinderId, waterBrandId, rating: 5 } });
  const draft = prepareTaste({ intensities: { acidity: "4" }, flavors: { fruity: ["apple"] } });
  const capture = [put("brew_logs", log), ...tasteWrites(log, draft)];
  const stores = ["equipment", "water_brands", "brew_logs", "tastings", "flavor_notes"] as const;
  const invalid = put("flavor_notes", { ...fields("bad", "another-owner") } as FlavorNote);
  await expect(commitWrites(db, [...supplies, ...capture, invalid])).rejects.toThrow("Owner mismatch");
  for (const store of [...stores, "outbox"] as const) expect(await db.count(store)).toBe(0);

  await commitWrites(db, [...supplies, ...capture]);
  for (let i = 0; i < 2; i++) await commitWrites(db, capture);
  const changed = { ...draft, intensities: { acidity: "3" } };
  await expect(commitWrites(db, [put("brew_logs", log), ...tasteWrites(log, changed)])).rejects.toThrow("Record changed");
  for (const store of stores) expect(await db.count(store)).toBe(1);
  expect(await db.count("outbox")).toBe(5);
  expect((await db.getAll("tastings"))[0]).toMatchObject({ acidity: 4, overall: null, version: 1 });
  db.close();
});
