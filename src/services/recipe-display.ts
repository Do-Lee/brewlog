import { hotWaterG } from "./parameter-service";
import { getLocale, t } from "../i18n";
import { onboardingRecipes, starterRecipes } from "../models/onboarding-recipes";
import type { PlannedSnapshot, Recipe, RecipeStep } from "../models/types";

const english = starterRecipes("en");

export function recipeDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  return [
    seconds >= 60 && t("recipe.minutes", Math.floor(seconds / 60)),
    seconds % 60 !== 0 && t("recipe.seconds", seconds % 60),
  ].filter(Boolean).join(" ");
}

// Only localize untouched seed fields. User edits and stored snapshots are immutable.
export function displayRecipe(recipe: Recipe): Recipe {
  if (!recipe.seedKey || getLocale() === "ko") return recipe;
  const index = onboardingRecipes.findIndex(seed => seed.seedKey === recipe.seedKey);
  const seed = onboardingRecipes[index];
  if (!seed) return recipe;
  const translated = english[index];
  return {
    ...recipe,
    name: recipe.name === seed.name ? translated.name : recipe.name,
    grindSetting: recipe.grindSetting === seed.grindSetting ? translated.grindSetting : recipe.grindSetting,
    attribution: recipe.attribution === seed.attribution ? translated.attribution : recipe.attribution,
  };
}

export function displayStep(recipe: Recipe | undefined, step: RecipeStep, sequence?: RecipeStep[]): RecipeStep {
  if (!recipe?.seedKey) return step;
  const index = onboardingRecipes.findIndex(seed => seed.seedKey === recipe.seedKey);
  const original = onboardingRecipes[index]?.steps[step.stepOrder];
  const seed = onboardingRecipes[index];
  // Keep authored text in storage. Seed instructions can quote previous pours as well as this target.
  const edited = sequence && seed && (sequence.length !== seed.steps.length ||
    sequence.some((item,i) => {
      const source = seed.steps[i];
      return !source || item.targetWaterG !== source.targetWaterG ||
        item.durationS !== source.durationS - (seed.steps[i-1]?.durationS ?? 0);
    }));
  if (seed && seed.steps.some(item => item.instruction === step.instruction) &&
      (edited || (step.pourPattern && step.pourPattern!=="off") || step.pourSeconds || !original || original.instruction !== step.instruction || original.targetWaterG !== step.targetWaterG ||
       recipe.iceG !== seed.iceG || recipe.waterG !== seed.waterG)) {
    const bloom = seed.seedKey==="hot-hoffmann-v60" && step.stepOrder===0 && step.instruction===seed.steps[0].instruction;
    step = {...step, instruction:bloom ? t("review.swirl") : null};
  }
  if (!original || getLocale() === "ko") return step;
  const translated = english[index].steps[step.stepOrder];
  return {
    ...step,
    title: step.title === original.title ? translated.title : step.title,
    instruction: step.instruction === original.instruction ? translated.instruction : step.instruction,
  };
}

export function displayPlan(plan: PlannedSnapshot | null) {
  if (!plan?.seedKey || getLocale() === "ko") return plan;
  const index = onboardingRecipes.findIndex(seed => seed.seedKey === plan.seedKey);
  const seed = onboardingRecipes[index];
  if (!seed) return plan;
  return {
    ...plan,
    name: plan.name === seed.name ? english[index].name : plan.name,
    grindSetting: plan.grindSetting === seed.grindSetting ? english[index].grindSetting : plan.grindSetting,
  };
}

export function icedPlan(plan?: PlannedSnapshot | Recipe | null) {
  if (!plan?.iceG || !plan.waterG || ("isIced" in plan && !plan.isIced)) return null;
  const hot = hotWaterG(plan.waterG, plan.iceG);
  return hot == null ? null : t("next.split", Number(hot.toFixed(4)), plan.iceG, plan.waterG);
}
