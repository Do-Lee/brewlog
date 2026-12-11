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


/** Brew measurements are positive finite numbers or absent — never NaN/negative. */
function positiveOrNull(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) && value > 0 ? value : null;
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

  const doseG = positiveOrNull(actual.doseG) ?? positiveOrNull(recipe.doseG);
  const cup = positiveOrNull(actual.actualCupMl);
  const tds = positiveOrNull(actual.tds);

  return {
    ...newSyncFields(id, ownerId, now),
    recipeId: recipe.id,
    beanId,
    brewedAt: actual.brewedAt ?? now,
    brewMethod: recipe.brewMethod,
    doseG,
    waterG: positiveOrNull(actual.waterG) ?? positiveOrNull(recipe.waterG),
    actualCupMl: cup,
    waterTempC: positiveOrNull(actual.waterTempC) ?? positiveOrNull(recipe.waterTempC),
    grinderId: actual.grinderId ?? recipe.grinderId,
    grindSetting: actual.grindSetting ?? recipe.grindSetting,
    grindUnit: recipe.grindUnit,
    waterBrandId: actual.waterBrandId ?? recipe.waterBrandId,
    brewTimeS: positiveOrNull(actual.brewTimeS),
    tds,
    extractionYield: extractionYield({ tds, beverageG: cup, doseG }),
    rating: positiveOrNull(actual.rating),
    notes: actual.notes ?? null,
    plannedSnapshot: buildPlannedSnapshot(recipe, steps),
    snapshotVersion: 1,
    parentLogId: null,
    changedVariable: null,
    changedValue: null,
    changeNote: null,
    isIced: actual.isIced ?? recipe.isIced,
    iceG: positiveOrNull(actual.iceG) ?? positiveOrNull(recipe.iceG),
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

  // Inherited values pass the same numeric gate (a corrupted parent must
  // not propagate NaN/negative measurements into the new log).
  next.doseG = positiveOrNull(next.doseG);
  next.waterG = positiveOrNull(next.waterG);
  next.waterTempC = positiveOrNull(next.waterTempC);
  next.iceG = positiveOrNull(next.iceG);

  if (changedValue !== null && changedVariable !== "none") {
    if (changedVariable === "grind") next.grindSetting = changedValue;
    else if (changedVariable === "dose") next.doseG = positiveOrNull(Number(changedValue));
    else if (changedVariable === "temperature")
      next.waterTempC = positiveOrNull(Number(changedValue));
    else if (changedVariable === "time") next.brewTimeS = positiveOrNull(Number(changedValue));
  }

  return next;
}
