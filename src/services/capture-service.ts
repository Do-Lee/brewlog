import type { TasteDraft } from "./taste-service";
import { uuidv7 } from "../models/entity";
import type { Recipe, RecipeStep, ChangedVariable } from "../models/types";
import { onboardingRecipes } from "../models/onboarding-recipes";

export function intervals<T extends { durationS: number }>(steps: T[]) {
  return steps.map((step, i) => ({
    ...step,
    durationS: step.durationS - (steps[i - 1]?.durationS ?? 0),
  }));
}
export function legacySteps(recipe: Recipe, steps: RecipeStep[]) {
  const seed = onboardingRecipes.find((v) => v.seedKey === recipe.seedKey);
  return seed &&
    steps.length === seed.steps.length &&
    steps.every((step, i) => {
      const original = seed.steps[i];
      return (
        step.stepOrder === i &&
        step.durationS === original.durationS &&
        step.title === original.title &&
        step.targetWaterG === original.targetWaterG &&
        step.instruction === original.instruction
      );
    })
    ? seed.steps
    : null;
}
export function newClock(recipe: Recipe, steps: RecipeStep[], beanId = "", factor = 1) {
  return {
    id: uuidv7(),
    recipe,
    steps,
    beanId,
    factor,
    index: 0,
    spent: 0,
    total: 0,
    overtime: 0,
    since: null as number | null,
    done: false,
  };
}
export type Clock = ReturnType<typeof newClock>;
export function reading(c: Clock, now: number) {
  const limit = (c.steps[c.index]?.durationS ?? 0) * 1000;
  const run = c.spent + (c.since === null ? 0 : Math.max(0, now - c.since));
  const spent = limit ? Math.min(limit, run) : run;
  const expired = limit > 0 && spent >= limit;
  const overtime = (c.overtime ?? 0) + (run - spent);
  return {
    overtime,
    duration: c.total + spent + overtime,
    spent,
    limit,
    remaining: limit ? limit - spent : spent,
    elapsed: c.total + spent,
    expired,
    done: c.done || (expired && c.index + 1 >= c.steps.length),
  };
}
export function advance(c: Clock, now: number): Clock {
  const { elapsed, spent, overtime } = reading(c, now);
  return c.index + 1 >= c.steps.length
    ? { ...c, overtime, spent, since: null, done: true }
    : { ...c, overtime, total: elapsed, index: c.index + 1, spent: 0, since: null };
}
export function createCapture(recipeId = "", parentId = "", timer?: Clock) {
  return {
    id: timer?.id ?? uuidv7(),
    recipeId,
    parentId,
    beanId: "",
    timer,
    changedVariable: null as ChangedVariable | null,
    changedValue: "",
    changeNote: "",
    dose: "",
    water: "",
    temp: "",
    brewTime: "",
    cup: "",
    beverage: "",
    grind: "",
    grinderId: "",
    customGrinder: null as string|null,
    customWater: null as string|null,
    notes: "",
    rating: "",
    tds: "",
    waterBrandId: "",
    savedAt: "",
  };
}
export type Capture = ReturnType<typeof createCapture> & TasteDraft;

export function pourDelta(current?: number | null, next?: number | null) {
  if (current == null || next == null || next <= current) return null;
  return Number((next - current).toFixed(3));
}

export function brewSeconds(raw: string) {
  if (!raw.trim()) return null;
  const clock = /^(\d+):([0-5]\d)$/.exec(raw.trim());
  const seconds = clock ? Number(clock[1]) * 60 + Number(clock[2])
    : /^\d+(\.\d+)?$/.test(raw.trim()) ? Number(raw) : 0;
  return seconds > 0 && Number.isFinite(seconds) ? seconds : null;
}
