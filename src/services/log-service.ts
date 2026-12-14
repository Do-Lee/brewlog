import { brewSeconds } from "./capture-service";
import { newSyncFields, uuidv7 } from "../models/entity";
import type {
  BrewLog,
  ChangedVariable,
  Recipe,
  RecipeStep,
} from "../models/types";
import { extractionYield, ratio } from "./parameter-service";
import { buildPlannedSnapshot } from "./recipe-service";

export interface ActualBrew {
  brewedAt?: string;
  doseG?: number | null;
  waterG?: number | null;
  beverageG?: number | null;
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
export function brewRating(value?:number|null){
 if(value==null)return null
 if(!Number.isInteger(value)||value<1||value>5)throw new Error("Invalid rating")
 return value
}
export const validRating=(value:string)=>value===""||/^[1-5]$/.test(value)
function positiveOrNull(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) && value > 0 ? value : null;
}

/** Captures the recipe as an immutable planned snapshot and stores actual results. */
export function createLogFromRecipe(input: {
  recipe: Recipe | null;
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

  const doseG = positiveOrNull(actual.doseG);
  const beverageG = positiveOrNull(actual.beverageG);
  const cup = positiveOrNull(actual.actualCupMl);
  const tds = positiveOrNull(actual.tds);

  return {
    ...newSyncFields(id, ownerId, now),
    recipeId: recipe?.id ?? null,
    beanId,
    brewedAt: actual.brewedAt ?? now,
    brewMethod: recipe?.brewMethod ?? "other",
    doseG,
    waterG: positiveOrNull(actual.waterG),
    actualCupMl: cup,
    beverageG,
    waterTempC: positiveOrNull(actual.waterTempC),
    grinderId: actual.grinderId ?? null,
    grindSetting: actual.grindSetting ?? null,
    grindUnit: actual.grindSetting ? recipe?.grindUnit ?? null : null,
    waterBrandId: actual.waterBrandId ?? null,
    brewTimeS: positiveOrNull(actual.brewTimeS),
    tds,
    extractionYield: extractionYield({ tds, beverageG, doseG }),
    rating: brewRating(actual.rating),
    notes: actual.notes ?? null,
    plannedSnapshot: recipe ? buildPlannedSnapshot(recipe, steps) : null,
    snapshotVersion: 1,
    parentLogId: null,
    changedVariable: null,
    changedValue: null,
    changeNote: null,
    isIced: actual.isIced ?? recipe?.isIced ?? false,
    iceG: positiveOrNull(actual.iceG),
    plannedTargetCupMl: recipe?.targetCupMl ?? null,
    inheritSnapshot: null,
  };
}

export function validChange(parent: BrewLog, variable: ChangedVariable, raw: string) {
  if (variable === "none") return true;
  const value = raw.trim();
  if (!value) return false;
  if (variable === "grind") return value !== parent.grindSetting?.trim();
  const numeric = positiveOrNull(Number(value));
  switch (variable) {
    case "dose": return numeric !== null && numeric !== parent.doseG;
    case "temperature": return numeric !== null && numeric !== parent.waterTempC;
    case "time": return !!brewSeconds(value) && brewSeconds(value) !== parent.brewTimeS;
    case "water": return numeric !== null && numeric !== parent.waterG && numeric > (parent.iceG ?? 0);
    case "ratio": {
      if (!parent.doseG || !numeric) return false;
      const water = numeric * parent.doseG;
      return Number.isFinite(water) && water > (parent.iceG ?? 0) &&
        ratio(parent.doseG, water) !== ratio(parent.doseG, parent.waterG);
    }
    default: return true;
  }
}

/**
 * Repeats a brew with exactly one changed variable. Every other value is
 * copied into the new row, so editing the parent later never rewrites it.
 */
export function repeatFromParent(input: {
  parent: BrewLog;
  actual?: Pick<ActualBrew, "actualCupMl" | "beverageG" | "brewTimeS" | "notes" | "rating">;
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
    actual = {},
    changeNote = null,
    ownerId = "guest",
    now = new Date().toISOString(),
    id = uuidv7(),
  } = input;

  const changedValue = changedVariable === "none" ? null : input.changedValue?.trim() ?? "";
  if (!validChange(parent, changedVariable, changedValue ?? "")) {
    throw new Error("Invalid repeat change");
  }
  const inherited = {
    brewTimeS: parent.brewTimeS,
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
    actualCupMl: positiveOrNull(actual.actualCupMl),
    beverageG: positiveOrNull(actual.beverageG),
    waterTempC: parent.waterTempC,
    grinderId: parent.grinderId,
    grindSetting: parent.grindSetting,
    grindUnit: parent.grindUnit,
    waterBrandId: parent.waterBrandId,
    brewTimeS: positiveOrNull(actual.brewTimeS),
    tds: null,
    extractionYield: null,
    rating: brewRating(actual.rating),
    notes: actual.notes ?? null,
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
    else if (changedVariable === "ratio") next.waterG = Number(changedValue) * Number(next.doseG);
    else if (changedVariable === "temperature")
      next.waterTempC = positiveOrNull(Number(changedValue));
    else if (changedVariable === "water") next.waterG = Number(changedValue);
    else if (changedVariable === "time") {
      next.brewTimeS = brewSeconds(changedValue);
      next.changedValue = String(next.brewTimeS);
    }
  }

  return next;
}
