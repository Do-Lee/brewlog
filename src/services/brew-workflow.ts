import type { Bean, BrewLog, Recipe, RecipeStep } from "../models/types";
import { newClock } from "./capture-service";
import { localToday, validDate } from "./date-service";

export const portions = [0.5, 1, 1.5, 2] as const;

export function prepareBrew(recipe: Recipe, steps: RecipeStep[], beanId = "", factor = 1) {
  if (factor === 1 || !portions.some(n => n === factor) || !recipe.doseG || !recipe.waterG)
    return newClock(recipe, steps, beanId);
  const scale = (value: number | null) => value == null ? null : Number((value * factor).toFixed(4));
  return newClock({
    ...recipe,
    doseG: scale(recipe.doseG),
    waterG: scale(recipe.waterG),
    iceG: scale(recipe.iceG),
    bypassG: scale(recipe.bypassG),
    targetCupMl: scale(recipe.targetCupMl),
  }, steps.map(step => ({...step, targetWaterG: scale(step.targetWaterG), instruction: null})), beanId, factor);
}

export function orderedRecipes(recipes: Recipe[], logs: BrewLog[], pins: string[]) {
  const recent = new Map<string,string>();
  for (const log of logs) {
    if (log.recipeId && log.brewedAt > (recent.get(log.recipeId) ?? ""))
      recent.set(log.recipeId, log.brewedAt);
  }
  const pinned = new Set(pins);
  return [...recipes].sort((a,b) =>
    Number(pinned.has(b.id)) - Number(pinned.has(a.id)) ||
    (recent.get(b.id) ?? "").localeCompare(recent.get(a.id) ?? "") ||
    Number(b.seedKey === "hot-hoffmann-v60") - Number(a.seedKey === "hot-hoffmann-v60")
  );
}

export function daysSince(date: string | null, today = localToday()) {
  return validDate(date) && date <= today ? (Date.parse(today) - Date.parse(date)) / 86400000 : null;
}

export function beanBalance(bean: Bean, logs: BrewLog[]) {
  const uses = logs.filter(log => log.beanId === bean.id);
  if (!bean.bagSizeG || !uses.length || uses.some(log => !log.doseG)) return null;
  const left = bean.bagSizeG - uses.reduce((sum, log) => sum + Number(log.doseG), 0);
  return left < 0 ? null : Number(left.toFixed(2));
}

export function brewLink(recipeId: string, beanId?: string | null) {
  const params = new URLSearchParams({recipe: recipeId});
  if (beanId) params.set("bean", beanId);
  return "/timer?" + params;
}
