import { prepareBrew, daysSince } from "./brew-workflow";
import { describe, expect, test } from "vitest";

import { newSyncFields } from "../models/entity";
import type { Recipe, RecipeStep } from "../models/types";
import {
  buildPlannedSnapshot,
  seedOnboardingRecipes,
  type SeedRepository,
} from "./recipe-service";

const NOW = "2026-12-11T10:00:00.000Z";

function memorySeedRepository(): SeedRepository & {
  recipes: Recipe[];
  steps: RecipeStep[];
} {
  const seeds = new Set<string>();
  const recipes: Recipe[] = [];
  const steps: RecipeStep[] = [];
  return {
    recipes,
    steps,
    async hasSeed(seedKey) {
      return seeds.has(seedKey);
    },
    async saveRecipe(recipe, children) {
      if (recipe.seedKey) seeds.add(recipe.seedKey);
      recipes.push(recipe);
      steps.push(...children);
    },
  };
}

describe("seedOnboardingRecipes", () => {
  test("inserts the six V60 seeds once per owner", async () => {
    const repo = memorySeedRepository();

    expect(await seedOnboardingRecipes(repo, { now: NOW })).toBe(6);
    expect(await seedOnboardingRecipes(repo, { now: NOW })).toBe(0);

    expect(repo.recipes).toHaveLength(6);
    expect(repo.steps.length).toBeGreaterThan(6);
    expect(repo.recipes.map((recipe) => recipe.seedKey)).toContain(
      "hot-hoffmann-v60",
    );
    expect(repo.recipes.filter((recipe) => recipe.isIced)).toHaveLength(3);
    expect(repo.recipes.every((recipe) => recipe.attribution !== null)).toBe(
      true,
    );
  });
});

describe("buildPlannedSnapshot", () => {
  test("orders steps by stepOrder and copies only planned values", () => {
    const recipe: Recipe = {
      ...newSyncFields("recipe-1", "guest", NOW),
      name: "Test",
      brewMethod: "v60",
      doseG: 15,
      waterG: 250,
      targetCupMl: null,
      isIced: false,
      iceG: null,
      waterTempC: 93,
      grinderId: null,
      grindSetting: null,
      grindUnit: null,
      waterBrandId: null,
      bypassG: null,
      attribution: null,
      sourceUrl: null,
      seedKey: null,
      parentRecipeId: null,
      notes: null,
    };
    const step = (order: number): RecipeStep => ({
      ...newSyncFields(`step-${order}`, "guest", NOW),
      recipeId: recipe.id,
      stepOrder: order,
      title: `Step ${order}`,
      instruction: null,
      targetWaterG: order * 100,
      durationS: order * 30,
      temperatureC: null,
    });

    const snapshot = buildPlannedSnapshot(recipe, [step(2), step(1)]);

    expect(snapshot.name).toBe("Test");
    expect(snapshot.steps.map((entry) => entry.order)).toEqual([1, 2]);
    expect(snapshot.steps[0].targetWaterG).toBe(100);
  });
});

test("all six starters use durations, not cumulative timestamps", async () => {
  const repo = memorySeedRepository();
  await seedOnboardingRecipes(repo);
  expect(
    repo.recipes.map((recipe) =>
      repo.steps
        .filter((s) => s.recipeId === recipe.id)
        .map((s) => s.durationS),
    ),
  ).toEqual([
    [45, 30, 30, 105],
    [45, 45, 40, 30, 50],
    [30, 30, 90],
    [45, 20, 100],
    [30, 30, 30, 90],
    [35, 25, 30],
  ]);
});

test("portion changes scale only the new plan, including ice and cumulative targets", async () => {
  const repo = memorySeedRepository();
  await seedOnboardingRecipes(repo, {now: NOW});
  const recipe = repo.recipes.find(r=>r.isIced)!;
  const steps = repo.steps.filter(s=>s.recipeId===recipe.id);
  const before = structuredClone({recipe,steps});
  const batch = prepareBrew(recipe,steps,"bean",2);
  expect(batch.recipe.iceG).toBe(Number(recipe.iceG)*2);
  expect(batch.recipe.waterG).toBe(Number(recipe.waterG)*2);
  expect(batch.recipe.doseG).toBe(Number(recipe.doseG)*2);
  expect(batch.beanId).toBe("bean");
  expect(batch.steps.map(s=>s.durationS)).toEqual(steps.map(s=>s.durationS));
  expect(batch.steps.map(s=>s.targetWaterG)).toEqual(steps.map(s=>s.targetWaterG == null ? null : s.targetWaterG*2));
  expect({recipe,steps}).toEqual(before);
  expect(prepareBrew(recipe,steps,"",-1).factor).toBe(1);
  expect(daysSince("2026-02-28","2026-03-01")).toBe(1);
  expect(daysSince("2026-03-02","2026-03-01")).toBeNull();
});
