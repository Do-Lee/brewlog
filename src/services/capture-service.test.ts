import { test, expect } from "vitest";
import { brewSeconds, pourDelta, reading, advance, newClock, legacySteps } from "./capture-service";
import { onboardingRecipes } from "../models/onboarding-recipes";
import type { Recipe, RecipeStep } from "../models/types";

test("the clock excludes paused and overdue time, even after restoration", () => {
  const c = newClock(
    {} as Recipe,
    [{ durationS: 10 }, { durationS: 20 }] as RecipeStep[],
  );
  c.since = 0;
  c.spent = reading(c, 4000).spent;
  c.since = 9000;
  const next = advance(c, 23000);
  expect(next.total).toBe(10000);
  next.since = 23000;
  expect(reading(JSON.parse(JSON.stringify(next)), 48000)).toMatchObject({
    done: true,
    elapsed: 30000,
    remaining: 0,
  });
  expect(reading(advance(next, 30000), 50000)).toMatchObject({
    done: true,
    elapsed: 17000,
  });
});
test("only exact legacy starter copies qualify", () => {
  const seed = onboardingRecipes[0];
  const rows = seed.steps.map((step, stepOrder) => ({
    ...step,
    stepOrder,
  })) as RecipeStep[];
  expect(legacySteps(seed as unknown as Recipe, rows)).toBeTruthy();
  rows[1].title = "edited";
  expect(legacySteps(seed as unknown as Recipe, rows)).toBeNull();
  expect(legacySteps({ seedKey: null } as Recipe, rows)).toBeNull();
});

test("total elapsed includes overruns across steps but excludes manual pauses", () => {
  const clock = newClock({} as Recipe, [{durationS: 10}, {durationS: 20}] as RecipeStep[]);
  clock.since = 0;
  const next = advance(clock, 13000);
  next.since = 20000;
  expect(reading(next, 42000)).toMatchObject({duration: 35000, elapsed: 30000, overtime: 5000});
  expect(pourDelta(40, 120)).toBe(80);
  expect(pourDelta(null, 120)).toBeNull();
  expect(brewSeconds("2:45")).toBe(165);
  expect(brewSeconds("165")).toBe(165);
  expect(brewSeconds("2:60")).toBeNull();
});
