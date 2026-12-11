import { describe, expect, test } from "vitest";

import { newSyncFields } from "../models/entity";
import type { Bean, BrewLog, Recipe } from "../models/types";
import { suggestNextBrew } from "./next-brew-service";

const NOW = "2026-12-11T10:00:00.000Z";

function recipe(id: string): Recipe {
  return {
    ...newSyncFields(id, "guest", NOW),
    name: "Hoffmann V60",
    brewMethod: "v60",
    doseG: 30,
    waterG: 500,
    targetCupMl: null,
    isIced: false,
    iceG: null,
    waterTempC: 100,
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
}

function bean(isPrimary: boolean): Bean {
  return {
    ...newSyncFields("bean-1", "guest", NOW),
    name: "DAK White Honey",
    roaster: null,
    origin: null,
    process: null,
    roastLevel: null,
    roastDate: null,
    openedAt: null,
    bagSizeG: null,
    status: "active",
    isPrimary,
    notes: null,
  };
}

function log(overrides: Partial<BrewLog>): BrewLog {
  return {
    ...newSyncFields("log-1", "guest", NOW),
    recipeId: "recipe-1",
    beanId: "bean-1",
    brewedAt: NOW,
    brewMethod: "v60",
    doseG: 30,
    waterG: 500,
    actualCupMl: null,
    waterTempC: 100,
    grinderId: null,
    grindSetting: null,
    grindUnit: null,
    waterBrandId: null,
    brewTimeS: null,
    tds: null,
    extractionYield: null,
    rating: null,
    notes: null,
    plannedSnapshot: null,
    snapshotVersion: 1,
    parentLogId: null,
    changedVariable: null,
    changedValue: null,
    changeNote: null,
    isIced: false,
    iceG: null,
    plannedTargetCupMl: null,
    inheritSnapshot: null,
    ...overrides,
  };
}

describe("suggestNextBrew", () => {
  test("invites the first brew when there are no logs", () => {
    const suggestion = suggestNextBrew({
      logs: [],
      recipes: [recipe("recipe-1")],
      beans: [],
    });
    expect(suggestion.title).toContain("첫 브루");
    expect(suggestion.recipeId).toBe("recipe-1");
  });

  test("suggests repeating a well-rated brew", () => {
    const suggestion = suggestNextBrew({
      logs: [log({ rating: 5 })],
      recipes: [recipe("recipe-1")],
      beans: [bean(true)],
    });
    expect(suggestion.title).toBe("Hoffmann V60 한 번 더");
    expect(suggestion.reason).toContain("DAK White Honey");
  });

  test("suggests changing one variable after a poor rating", () => {
    const suggestion = suggestNextBrew({
      logs: [log({ rating: 1 })],
      recipes: [recipe("recipe-1")],
      beans: [],
    });
    expect(suggestion.title).toContain("변수 하나");
  });

  test("continues the last changed-variable experiment", () => {
    const suggestion = suggestNextBrew({
      logs: [log({ rating: 3, changedVariable: "grind" })],
      recipes: [recipe("recipe-1")],
      beans: [],
    });
    expect(suggestion.title).toBe("분쇄 실험 이어가기");
  });
});
