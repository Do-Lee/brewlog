import { restoreBackup } from "../repositories/restore";
import type { BackupPayload } from "../services/backup-service";
import { openBrewLogDb } from "../repositories/db";
import { createRepository, commitWrites, put, type Write } from "../repositories/repository";
import { seedOnboardingRecipes } from "../services/recipe-service";

/**
 * One IndexedDB connection for the app. Views never touch it directly: they go
 * through hooks -> repositories, and rules live in services.
 */
const database = openBrewLogDb();

export const beansRepo = createRepository(database, "beans");
export const equipmentRepo = createRepository(database, "equipment");
export const waterBrandsRepo = createRepository(database, "water_brands");
export const recipesRepo = createRepository(database, "recipes");
export const recipeStepsRepo = createRepository(database, "recipe_steps");
export const logsRepo = createRepository(database, "brew_logs");
export const logEventsRepo = createRepository(database, "brew_log_events");
export const tastingsRepo = createRepository(database, "tastings");
export const flavorNotesRepo = createRepository(database, "flavor_notes");

let seedPromise: Promise<number> | null = null;

/** Inserts the six onboarding recipes once per browser profile. */
export function ensureOnboardingRecipes(): Promise<number> {
  seedPromise ??= seedOnboardingRecipes({
    async hasSeed(seedKey) {
      const recipes = await recipesRepo.list();
      return recipes.some((recipe) => recipe.seedKey === seedKey);
    },
    saveRecipe: (recipe, steps) => saveTogether([
      put("recipes", recipe), ...steps.map((step) => put("recipe_steps", step)),
    ]),
  }).catch((error) => {
    seedPromise = null;
    throw error;
  });
  return seedPromise;
}

export async function importBackup(payload: BackupPayload) {
  return restoreBackup(await database, payload);
}

export async function saveTogether(writes: Write[]) {
  return commitWrites(await database, writes);
}
