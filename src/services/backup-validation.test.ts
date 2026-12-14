import { expect, test } from "vitest";
import { newSyncFields } from "../models/entity";
import type { Recipe, RecipeStep } from "../models/types";
import { createLogFromRecipe, repeatFromParent } from "./log-service";
import { seedOnboardingRecipes } from "./recipe-service";
import { parseBackup, type BackupTable } from "./backup-service";

const now = "2026-12-14T00:00:00.000Z";
const sync = (id: string) => newSyncFields(id, "guest", now);

test("all nine tables round-trip and corrupt fields fail before import", async () => {
  const recipes: Recipe[] = [];
  const steps: RecipeStep[] = [];
  await seedOnboardingRecipes({
    hasSeed: async () => false,
    async saveRecipe(recipe, children) {
      recipes.push(recipe);
      steps.push(...children);
    },
  });
  const log = createLogFromRecipe({
    recipe: recipes[0], steps: steps.filter(s => s.recipeId === recipes[0].id),
    beanId: "bean", id: "log", actual: { doseG: 20, waterG: 300 },
  });
  const child = repeatFromParent({ parent: log, changedVariable: "dose", changedValue: "22" });
  const tables: Record<BackupTable, unknown[]> = {
    beans: [{ ...sync("bean"), name: "A", roaster: null, origin: null, process: null,
      roastLevel: null, roastDate: null, openedAt: null, bagSizeG: null, status: "active", isPrimary: false, notes: null }],
    recipes, recipe_steps: steps, brew_logs: [log, child],
    brew_log_events: [{ ...sync("event"), logId: "log", stepOrder: 0, pouredAt: now, waterG: 30, note: null }],
    tastings: [{ ...sync("taste"), brewLogId: "log", tastedAt: now, acidity: 1, sweetness: 2,
      bitterness: 3, body: 4, aroma: 5, aftertaste: null, overall: 4, notes: null }],
    flavor_notes: [{ ...sync("note"), tastingId: "taste", beanId: null, categoryKey: "fruity",
      detailKey: "lemon", source: "user", position: 0 }],
    equipment: [{ ...sync("gear"), name: "G", type: "grinder", isPrimary: false, brand: null, model: null, notes: null }],
    water_brands: [{ ...sync("water"), name: "W", tdsPpm: 0, notes: null }],
  };
  const parse = (data: typeof tables) => parseBackup(JSON.stringify({ schemaVersion: 1, exportedAt: now, tables: data }));
  expect(parse(tables).ok).toBe(true);
  for (const beverageG of [undefined, null, 235.6, -3, "240"]) {
    const valid = beverageG == null || beverageG === 235.6;
    expect(parse({ ...tables, brew_logs: [{ ...log, beverageG }, child] }).ok).toBe(valid);
  }
  const bad: Record<BackupTable, object> = {
    beans: { bagSizeG: -1 }, equipment: { type: "unknown" }, water_brands: { tdsPpm: "12" },
    recipes: { isIced: true, iceG: 1000 }, recipe_steps: { stepOrder: 1.5 },
    brew_logs: { plannedSnapshot: { ...log.plannedSnapshot, steps: [{}] } },
    brew_log_events: { logId: "missing" }, tastings: { overall: 6 }, flavor_notes: { tastingId: "missing" },
  };
  for (const [table, patch] of Object.entries(bad)) {
    const copy = structuredClone(tables);
    Object.assign(copy[table as BackupTable][0] as object, patch);
    expect(parse(copy).ok, table).toBe(false);
  }
  expect(parse({ ...tables, brew_logs: [{ ...log, parentLogId: child.id }, child] }).ok).toBe(false);
  expect(parse({ ...tables, recipe_steps: [...steps, { ...steps[0], id: "duplicate" }] }).ok).toBe(false);
});
