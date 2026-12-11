import { newSyncFields, uuidv7 } from "../models/entity";
import { onboardingRecipes } from "../models/onboarding-recipes";
import type { PlannedSnapshot, Recipe, RecipeStep } from "../models/types";

export function buildPlannedSnapshot(
  recipe: Recipe,
  steps: RecipeStep[],
): PlannedSnapshot {
  return {
    recipeId: recipe.id,
    name: recipe.name,
    doseG: recipe.doseG,
    waterG: recipe.waterG,
    waterTempC: recipe.waterTempC,
    grinderId: recipe.grinderId,
    grindSetting: recipe.grindSetting,
    waterBrandId: recipe.waterBrandId,
    steps: [...steps]
      .sort((a, b) => a.stepOrder - b.stepOrder)
      .map((step) => ({
        order: step.stepOrder,
        title: step.title,
        targetWaterG: step.targetWaterG,
        durationS: step.durationS,
      })),
  };
}

export interface SeedRepository {
  hasSeed: (seedKey: string) => Promise<boolean>;
  saveRecipe: (recipe: Recipe) => Promise<unknown>;
  saveStep: (step: RecipeStep) => Promise<unknown>;
}

/**
 * Inserts the six onboarding recipes once per owner. Idempotent by `seedKey`,
 * so running it on every visit creates nothing after the first success.
 */
export async function seedOnboardingRecipes(
  repo: SeedRepository,
  options: { ownerId?: string; now?: string } = {},
): Promise<number> {
  const ownerId = options.ownerId ?? "guest";
  const now = options.now ?? new Date().toISOString();
  let created = 0;

  for (const seed of onboardingRecipes) {
    if (await repo.hasSeed(seed.seedKey)) continue;

    const recipe: Recipe = {
      ...newSyncFields(uuidv7(), ownerId, now),
      name: seed.name,
      brewMethod: seed.brewMethod,
      doseG: seed.doseG,
      waterG: seed.waterG,
      targetCupMl: seed.targetCupMl,
      isIced: seed.isIced,
      iceG: seed.iceG,
      waterTempC: seed.waterTempC,
      grinderId: null,
      grindSetting: seed.grindSetting,
      grindUnit: null,
      waterBrandId: null,
      bypassG: null,
      attribution: seed.attribution,
      sourceUrl: seed.sourceUrl,
      seedKey: seed.seedKey,
      parentRecipeId: null,
      notes: null,
    };
    await repo.saveRecipe(recipe);

    for (const [index, step] of seed.steps.entries()) {
      await repo.saveStep({
        ...newSyncFields(uuidv7(), ownerId, now),
        recipeId: recipe.id,
        stepOrder: index,
        title: step.title,
        instruction: step.instruction,
        targetWaterG: step.targetWaterG,
        durationS: step.durationS,
        temperatureC: null,
      });
    }
    created += 1;
  }

  return created;
}
