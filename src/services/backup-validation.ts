import { validDate } from "./date-service";
import { findFlavorDetail } from "../models/flavor-catalog";
import {
  POUR_PATTERNS, BEAN_STATUSES, BREW_METHODS, CHANGED_VARIABLES, EQUIPMENT_TYPES, GRIND_UNITS, ROAST_LEVELS,
} from "../models/types";
import type { BackupPayload, BackupTable } from "./backup-service";

type Row = Record<string, unknown>;
type Check = (value: unknown) => boolean;
type Shape = Record<string, Check>;
const record = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string";
const name = (v: unknown) => text(v) && !!v.trim();
const id = (v: unknown) => text(v) && /^[\w.-]+$/.test(v) && v !== "." && v !== "..";
const bool: Check = v => typeof v === "boolean";
const number = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const index: Check = v => number(v) && Number.isSafeInteger(v) && v >= 0;
const positive: Check = v => number(v) && v > 0;
const zeroOrMore: Check = v => number(v) && v >= 0;
const oneOf = (options: readonly string[]): Check => v => text(v) && options.includes(v);
const nullable = (check: Check): Check => v => v === null || check(v);
const notes = nullable(text);
const measurement = nullable(positive);
const ref = nullable(id);
const rating = nullable(v => number(v) && Number.isInteger(v) && v >= 1 && v <= 5);
export const timestamp: Check = v => text(v) && validDate(v.slice(0, 10)) &&
  /^.{10}T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) && Number.isFinite(Date.parse(v));
const matches = (shape: Shape): Check => v => record(v) &&
  Object.keys(v).every(k => Object.hasOwn(shape, k)) &&
  Object.entries(shape).every(([key, check]) => check(v[key]));

const sync = {
  id, localOwnerId: id, userId: ref, version: index, createdAt: timestamp,
  updatedAt: timestamp, deletedAt: nullable(timestamp),
};
const parameters = {
  doseG: measurement, waterG: measurement, waterTempC: measurement,
  grinderId: ref, grindSetting: notes, waterBrandId: ref,
};
const brew = {
  ...parameters, brewMethod: oneOf(BREW_METHODS), isIced: bool,
  iceG: nullable(zeroOrMore), grindUnit: nullable(oneOf(GRIND_UNITS)),
};
const step: Shape = {
  pourPattern: v => v == null || oneOf(POUR_PATTERNS)(v),
  pourSeconds: v => v == null || (number(v) && Number.isSafeInteger(v) && v > 0),
  title: notes, targetWaterG: nullable(zeroOrMore), durationS: nullable(index),
};
const validPourTime = (row:Row) => row.pourSeconds == null ||
  (number(row.durationS) && number(row.pourSeconds) && row.pourSeconds <= row.durationS);
const snapshotShape = matches({ ...step, order: index });
const snapshotStep = (row:unknown) => record(row) && snapshotShape(row) && validPourTime(row);
const snapshot = matches({
  iceG: v => v == null || zeroOrMore(v), bypassG: v => v == null || zeroOrMore(v),
  ...parameters, name, recipeId: ref, seedKey: v => v === undefined || notes(v),
  steps: v => Array.isArray(v) && v.every(snapshotStep) &&
    v.every((item, i) => i === 0 || item.order > v[i - 1].order),
});
const inherited = matches({ ...brew, brewTimeS: v => v === undefined || measurement(v) });
const shapes: Record<BackupTable, Shape> = {
  beans: {
    name, roaster: notes, origin: notes, process: notes, roastLevel: nullable(oneOf(ROAST_LEVELS)),
    roastDate: nullable(validDate), openedAt: nullable(validDate), bagSizeG: measurement,
    status: oneOf(BEAN_STATUSES), isPrimary: bool, notes,
  },
  equipment: { name, type: oneOf(EQUIPMENT_TYPES), brand: notes, model: notes, notes, isPrimary: bool },
  water_brands: { name, tdsPpm: nullable(zeroOrMore), notes },
  recipes: {
    ...brew, name, targetCupMl: measurement, bypassG: nullable(zeroOrMore),
    attribution: notes, sourceUrl: nullable(v => text(v) && /^https?:\/\//i.test(v) && URL.canParse(v)),
    seedKey: notes, parentRecipeId: ref, notes,
  },
  recipe_steps: { ...step, recipeId: id, stepOrder: index, instruction: notes, temperatureC: measurement },
  brew_logs: {
    ...brew, recipeId: ref, beanId: ref, brewedAt: timestamp, actualCupMl: measurement,
    beverageG: v => v === undefined || measurement(v),
    brewTimeS: measurement, tds: measurement, extractionYield: nullable(zeroOrMore), rating, notes,
    plannedSnapshot: nullable(snapshot), snapshotVersion: v => v === 1, parentLogId: ref,
    changedVariable: nullable(oneOf(CHANGED_VARIABLES)), changedValue: notes, changeNote: notes,
    plannedTargetCupMl: measurement, inheritSnapshot: nullable(inherited),
  },
  brew_log_events: { logId: id, stepOrder: index, pouredAt: timestamp, waterG: zeroOrMore, note: notes },
  tastings: {
    brewLogId: id, tastedAt: timestamp, acidity: rating, sweetness: rating, bitterness: rating,
    body: rating, aroma: rating, aftertaste: rating, overall: rating, notes,
  },
  flavor_notes: {
    beanId: ref, tastingId: ref, categoryKey: name, detailKey: name,
    source: oneOf(["roaster", "user"]), position: index,
  },
};

export function validBackupRow(table: BackupTable, row: Row) {
  if (!matches({ ...sync, ...shapes[table] })(row)) return false;
  if (table === "recipe_steps" && !validPourTime(row)) return false;
  if (table === "flavor_notes") {
    return !!findFlavorDetail(String(row.categoryKey), String(row.detailKey)) &&
      (row.source === "user" ? !!row.tastingId && row.beanId === null :
        !!row.beanId && row.tastingId === null);
  }
  if (table === "brew_logs" || table === "recipes") {
    if (number(row.iceG) && (!row.isIced || !number(row.waterG) || row.iceG >= row.waterG)) return false;
    if (row.parentLogId === row.id || row.parentRecipeId === row.id) return false;
    if (record(row.plannedSnapshot) && row.plannedSnapshot.recipeId !== row.recipeId) return false;
  }
  return true;
}

// Logs retain historical references even after their recipe, bean or parent is deleted.
// Dependent rows, in contrast, require a live parent in the exported dataset.
export function validRelations(tables: BackupPayload["tables"]) {
  const ids = (table: BackupTable) => new Set(tables[table]?.filter(r => !r.deletedAt).map(r => r.id));
  const recipes = ids("recipes"), logs = ids("brew_logs"), beans = ids("beans"), tastings = ids("tastings");
  const seen = new Set<string>();
  for (const [rows, parentKey] of [
    [tables.recipes, "parentRecipeId"], [tables.brew_logs, "parentLogId"],
  ] as const) {
    const parents = new Map(rows?.map(r => [r.id, r[parentKey]]));
    const checked = new Set<unknown>();
    for (const child of parents.keys()) {
      const path = new Set<unknown>();
      let node = child;
      while (parents.has(node) && !checked.has(node)) {
        if (path.has(node)) return false;
        path.add(node);
        node = parents.get(node);
      }
      for (const key of path) checked.add(key);
    }
  }
  for (const row of tables.recipe_steps ?? []) {
    if (row.deletedAt) continue;
    const key = JSON.stringify([row.recipeId, row.stepOrder]);
    if (!recipes.has(row.recipeId) || seen.has(key)) return false;
    seen.add(key);
  }
  for (const row of tables.flavor_notes ?? []) {
    if (row.deletedAt) continue;
    if (row.source === "user" ? !tastings.has(row.tastingId) : !beans.has(row.beanId)) return false;
    const key = JSON.stringify([row.source, row.beanId, row.tastingId, row.categoryKey, row.detailKey]);
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return !(tables.tastings ?? []).some(r => !r.deletedAt && !logs.has(r.brewLogId)) &&
    !(tables.brew_log_events ?? []).some(r => !r.deletedAt && !logs.has(r.logId));
}
