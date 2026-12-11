import { newSyncFields, uuidv7 } from "../models/entity";
import type {
  BrewLog,
  ChangedVariable,
  Recipe,
  RecipeStep,
} from "../models/types";
import { extractionYield } from "./parameter-service";
import { buildPlannedSnapshot } from "./recipe-service";

export interface ActualBrew {
  brewedAt?: string;
  doseG?: number | null;
  waterG?: number | null;
  actualCupMl?: number | null;
  waterTempC?: number | null;
  grinderId?: string | null;
  grindSetting?: string | null;
  waterBrandId?: string | null;
  brewTimeS?: number | null;
  tds?: number | null;
  rating?: number | null;
  notes?: string | null;
  isIced?: boolean;
  iceG?: number | null;
}

/** Captures the recipe as an immutable planned snapshot and stores actual results. */
export function createLogFromRecipe(input: {
  recipe: Recipe;
  steps: RecipeStep[];
  beanId: string | null;
  actual?: ActualBrew;
  ownerId?: string;
  now?: string;
  id?: string;
}): BrewLog {
  const {
    recipe,
    steps,
    beanId,
    actual = {},
    ownerId = "guest",
    now = new Date().toISOString(),
    id = uuidv7(),
  } = input;

  const doseG = actual.doseG ?? recipe.doseG;
  const cup = actual.actualCupMl ?? null;
  const tds = actual.tds ?? null;

  return {
    ...newSyncFields(id, ownerId, now),
    recipeId: recipe.id,
    beanId,
    brewedAt: actual.brewedAt ?? now,
    brewMethod: recipe.brewMethod,
    doseG,
    waterG: actual.waterG ?? recipe.waterG,
    actualCupMl: cup,
    waterTempC: actual.waterTempC ?? recipe.waterTempC,
    grinderId: actual.grinderId ?? recipe.grinderId,
    grindSetting: actual.grindSetting ?? recipe.grindSetting,
    grindUnit: recipe.grindUnit,
    waterBrandId: actual.waterBrandId ?? recipe.waterBrandId,
    brewTimeS: actual.brewTimeS ?? null,
    tds,
    extractionYield: extractionYield({ tds, beverageG: cup, doseG }),
    rating: actual.rating ?? null,
    notes: actual.notes ?? null,
    plannedSnapshot: buildPlannedSnapshot(recipe, steps),
    snapshotVersion: 1,
    parentLogId: null,
    changedVariable: null,
    changedValue: null,
    changeNote: null,
    isIced: actual.isIced ?? recipe.isIced,
    iceG: actual.iceG ?? recipe.iceG,
    plannedTargetCupMl: recipe.targetCupMl,
    inheritSnapshot: null,
  };
}

/**
 * Repeats a brew with exactly one changed variable. Every other value is
 * copied into the new row, so editing the parent later never rewrites it.
 */
export function repeatFromParent(input: {
  parent: BrewLog;
  changedVariable: ChangedVariable;
  changedValue?: string | null;
  changeNote?: string | null;
  ownerId?: string;
  now?: string;
  id?: string;
}): BrewLog {
  const {
    parent,
    changedVariable,
    changedValue = null,
    changeNote = null,
    ownerId = "guest",
    now = new Date().toISOString(),
    id = uuidv7(),
  } = input;

  const inherited = {
    brewMethod: parent.brewMethod,
    doseG: parent.doseG,
    waterG: parent.waterG,
    waterTempC: parent.waterTempC,
    grinderId: parent.grinderId,
    grindSetting: parent.grindSetting,
    grindUnit: parent.grindUnit,
    waterBrandId: parent.waterBrandId,
    isIced: parent.isIced,
    iceG: parent.iceG,
  };

  const next: BrewLog = {
    ...newSyncFields(id, ownerId, now),
    recipeId: parent.recipeId,
    beanId: parent.beanId,
    brewedAt: now,
    brewMethod: parent.brewMethod,
    doseG: parent.doseG,
    waterG: parent.waterG,
    actualCupMl: null,
    waterTempC: parent.waterTempC,
    grinderId: parent.grinderId,
    grindSetting: parent.grindSetting,
    grindUnit: parent.grindUnit,
    waterBrandId: parent.waterBrandId,
    brewTimeS: null,
    tds: null,
    extractionYield: null,
    rating: null,
    notes: null,
    plannedSnapshot: parent.plannedSnapshot
      ? structuredClone(parent.plannedSnapshot)
      : null,
    snapshotVersion: parent.snapshotVersion,
    parentLogId: parent.id,
    changedVariable,
    changedValue,
    changeNote,
    isIced: parent.isIced,
    iceG: parent.iceG,
    plannedTargetCupMl: parent.plannedTargetCupMl,
    inheritSnapshot: inherited,
  };

  if (changedValue !== null && changedVariable !== "none") {
    if (changedVariable === "grind") next.grindSetting = changedValue;
    else if (changedVariable === "dose") next.doseG = Number(changedValue);
    else if (changedVariable === "temperature")
      next.waterTempC = Number(changedValue);
    else if (changedVariable === "time") next.brewTimeS = Number(changedValue);
  }

  return next;
}
