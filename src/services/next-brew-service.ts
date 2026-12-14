import { displayPlan } from "./recipe-display";
import { localeTag, t } from "../i18n";
import type { Bean, BrewLog, Recipe } from "../models/types";

export interface NextBrewSuggestion {
  title: string;
  reason: string;
  recipeId: string | null;
}

const CHANGED_LABELS: Record<string, string> = {
  get none() { return t("suggest.no-change"); },
  get grind() { return t("logs.grind"); },
  get dose() { return t("tasting.dose"); },
  get ratio() { return t("logs.ratio"); },
  get temperature() { return t("logs.temperature"); },
  get filter() { return t("equipment.filter"); },
  get pouring() { return t("suggest.pouring"); },
  get water() { return t("tasting.water"); },
  get time() { return t("tasting.time"); },
  get other() { return t("equipment.other"); },
};

/**
 * Deterministic next-brew guidance from the latest log.
 * One takeaway, one action - never a dashboard.
 */
export function suggestNextBrew(input: {
  logs: BrewLog[];
  recipes: Recipe[];
  beans: Bean[];
}): NextBrewSuggestion {
  const { logs, recipes, beans } = input;
  const latest = [...logs].sort((a, b) => b.brewedAt.localeCompare(a.brewedAt))[0];

  if (!latest) {
    return {
      title: t("suggest.record-your-first-brew"),
      reason: t("suggest.try-one-of-six-built-in-v60"),
      recipeId: recipes[0]?.id ?? null,
    };
  }

  const recipe = latest.recipeId
    ? recipes.find((entry) => entry.id === latest.recipeId)
    : undefined;
  const name = displayPlan(latest.plannedSnapshot)?.name ?? recipe?.name ?? t("suggest.previous-brew");
  const bean = beans.find((entry) => entry.id === latest.beanId);
  const beanText = bean ? ` · ${bean.name}` : "";

  if (latest.rating !== null && latest.rating >= 4) {
    return {
      title: t("suggest.brew-0-again", name),
      reason: t("suggest.last-rating-0-1-try-the-same", latest.rating, beanText),
      recipeId: recipe?.id ?? null,
    };
  }

  if (latest.rating !== null && latest.rating <= 2) {
    return {
      title: t("suggest.change-one-variable-at-a-time"),
      reason: t("suggest.last-rating-0-1-try-adjusting-the", latest.rating, beanText),
      recipeId: recipe?.id ?? null,
    };
  }

  if (latest.changedVariable && latest.changedVariable !== "none") {
    const label = CHANGED_LABELS[latest.changedVariable] ?? latest.changedVariable;
    return {
      title: t("suggest.continue-your-0-experiment", label),
      reason: t("suggest.last-time-you-changed-0-1-compare", label, beanText),
      recipeId: recipe?.id ?? null,
    };
  }

  return {
    title: t("suggest.continue-from-your-last-brew"),
    reason: `${name}${beanText} · ${new Date(latest.brewedAt).toLocaleDateString(localeTag())}`,
    recipeId: recipe?.id ?? null,
  };
}
