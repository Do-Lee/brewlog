import { describe, expect, test } from "vitest";

import { newSyncFields } from "../models/entity";
import type { Recipe, RecipeStep } from "../models/types";
import { createLogFromRecipe, repeatFromParent } from "./log-service";

const NOW = "2026-12-11T10:00:00.000Z";

function recipe(): Recipe {
  return {
    ...newSyncFields("recipe-1", "guest", NOW),
    name: "Hoffmann V60",
    brewMethod: "v60",
    doseG: 30,
    waterG: 500,
    targetCupMl: 450,
    isIced: false,
    iceG: null,
    waterTempC: 100,
    grinderId: "grinder-1",
    grindSetting: "22 clicks",
    grindUnit: "clicks",
    waterBrandId: "water-1",
    bypassG: null,
    attribution: null,
    sourceUrl: null,
    seedKey: null,
    parentRecipeId: null,
    notes: null,
  };
}

function steps(): RecipeStep[] {
  return [
    {
      ...newSyncFields("step-2", "guest", NOW),
      recipeId: "recipe-1",
      stepOrder: 2,
      title: "2차 푸어",
      instruction: null,
      targetWaterG: 500,
      durationS: 105,
      temperatureC: null,
    },
    {
      ...newSyncFields("step-1", "guest", NOW),
      recipeId: "recipe-1",
      stepOrder: 1,
      title: "1차 푸어",
      instruction: null,
      targetWaterG: 300,
      durationS: 75,
      temperatureC: null,
    },
  ];
}

describe("createLogFromRecipe", () => {
  test("keeps the planned snapshot and stores actual values separately", () => {
    const log = createLogFromRecipe({
      recipe: recipe(),
      steps: steps(),
      beanId: "bean-1",
      actual: { waterTempC: 98, actualCupMl: 420, tds: 1.38, rating: 4 },
      now: NOW,
    });

    expect(log.plannedSnapshot?.waterTempC).toBe(100);
    expect(log.waterTempC).toBe(98);
    expect(log.plannedTargetCupMl).toBe(450);
    expect(log.actualCupMl).toBe(420);
    expect(log.extractionYield).toBe(19.3);
    expect(log.plannedSnapshot?.steps.map((step) => step.order)).toEqual([1, 2]);
  });
});

describe("repeatFromParent", () => {
  test("copies every inherited value and records one changed variable", () => {
    const parent = createLogFromRecipe({
      recipe: recipe(),
      steps: steps(),
      beanId: "bean-1",
      actual: { rating: 4 },
      now: NOW,
    });
    parent.grindSetting = "22 clicks";
    parent.rating = 4;

    const child = repeatFromParent({
      parent,
      changedVariable: "grind",
      changedValue: "24 clicks",
      changeNote: "더 곱게",
      now: NOW,
      id: "log-child",
    });

    expect(child.parentLogId).toBe(parent.id);
    expect(child.changedVariable).toBe("grind");
    expect(child.grindSetting).toBe("24 clicks");
    expect(child.inheritSnapshot).toMatchObject({ grindSetting: "22 clicks" });
    expect(child.doseG).toBe(parent.doseG);
  });

  test("editing the parent later never rewrites the child", () => {
    const parent = createLogFromRecipe({
      recipe: recipe(),
      steps: steps(),
      beanId: null,
      now: NOW,
    });
    const child = repeatFromParent({
      parent,
      changedVariable: "none",
      now: NOW,
      id: "log-child",
    });

    parent.grindSetting = "99 clicks";
    parent.doseG = 1;
    parent.plannedSnapshot = null;

    expect(child.grindSetting).toBe("22 clicks");
    expect(child.doseG).toBe(30);
    expect(child.plannedSnapshot).not.toBeNull();
    expect(child.changedVariable).toBe("none");
  });
});
