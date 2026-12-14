import { validBackupRow } from "./backup-validation";
import { buildPlannedSnapshot } from "./recipe-service";
import { expect, it } from "vitest";
import { bedPoint, catchUp, pourFrame, pourPlan } from "./pour-guide";
import { intervals, newClock, reading } from "./capture-service";
import { onboardingRecipes } from "../models/onboarding-recipes";
import { seedOnboardingRecipes } from "./recipe-service";

const seed = onboardingRecipes[0];
const steps = intervals(seed.steps);
it("separates pour, swirl and drawdown from the step clock", () => {
  const plan = pourPlan(seed.seedKey, steps, 0)!;
  expect(pourFrame(plan, 6)).toMatchObject({ target: 30, phase: "spiral" });
  expect(pourFrame(plan, 12)).toMatchObject({ target: 60, phase: "swirl" });
  expect(pourFrame(plan, 6).actionLeft).toBe(6000);
  expect(pourFrame(plan, 12).actionLeft).toBe(3000);
  expect(pourFrame(plan, 15).actionLeft).toBe(30000);
  expect(pourFrame({ ...plan, limit: 13 }, 12).actionLeft).toBe(1000);
  expect(pourFrame(plan, 35).phase).toBe("drain");
  const first = pourPlan(seed.seedKey, steps, 1)!;
  expect(first.rate).toBe(8);
  expect(pourFrame(first, 15).target).toBe(180);
  expect(pourPlan(seed.seedKey, steps, 3)?.rate).toBe(0);
});
it("only draws valid targets within the coffee bed", () => {
  for (const pattern of ["center", "circle", "spiral"] as const) {
    for (let i = 0; i <= 100; i++)
      expect(Math.hypot(...bedPoint(pattern, i / 100))).toBeLessThan(0.8);
  }
  expect(pourPlan(null, [{ durationS: 20, targetWaterG: null }], 0)).toBeNull();
  expect(
    pourPlan(
      null,
      [{ durationS: 20, targetWaterG: 60, pourPattern: "off" }],
      0,
    ),
  ).toBeNull();
  expect(
    pourPlan(null, [{ durationS: 20, targetWaterG: 60, pourSeconds: 10 }], 0)
      ?.rate,
  ).toBe(6);
});
it("catches up from the deadline exactly once, respecting pause and finish", async () => {
  await seedOnboardingRecipes({
    hasSeed: async (key) => key !== seed.seedKey,
    saveRecipe: async (recipe, steps) => {
      const c = { ...newClock(recipe, steps), since: 1000 };
      const next = catchUp(c, 91000);
      expect(next.index).toBe(2);
      expect(reading(next, 91000).spent).toBe(15000);
      expect(catchUp({ ...c, since: null }, 300000).index).toBe(0);
      const end = catchUp(c, 300000);
      expect(end.done).toBe(true);
      expect(reading(end, 400000).duration).toBe(210000);
    },
  });
});
it("keeps legacy steps readable and rejects impossible guide times on restore", async () => {
  await seedOnboardingRecipes({
    hasSeed: async (key) => key !== seed.seedKey,
    saveRecipe: async (recipe, steps) => {
      const first = steps[0];
      expect(validBackupRow("recipe_steps", { ...first })).toBe(true);
      const changed = {
        ...first,
        pourPattern: "center" as const,
        pourSeconds: 10,
      };
      expect(validBackupRow("recipe_steps", changed)).toBe(true);
      expect(
        validBackupRow("recipe_steps", { ...changed, pourSeconds: 46 }),
      ).toBe(false);
      expect(
        validBackupRow("recipe_steps", { ...changed, pourPattern: "other" }),
      ).toBe(false);
      const snapshot = buildPlannedSnapshot(recipe, [
        changed,
        ...steps.slice(1),
      ]);
      changed.pourSeconds = 7;
      expect(snapshot.steps[0]).toMatchObject({
        pourPattern: "center",
        pourSeconds: 10,
      });
      expect(snapshot.steps[1]).toMatchObject({
        pourPattern: "spiral",
        pourSeconds: 30,
      });
    },
  });
});
