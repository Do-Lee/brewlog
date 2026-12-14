/**
 * Domain types mirroring docs/data-model.md.
 * Local mirror rule: `userId` is null for guest rows; `localOwnerId` owns them
 * locally until a migration assigns the account id.
 */
export type SyncFields = {
  id: string;
  userId: string | null;
  localOwnerId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  version: number;
};

export const BREW_METHODS = [
  "v60",
  "kalita",
  "chemex",
  "origami",
  "switch",
  "aeropress",
  "french_press",
  "other",
] as const;
export type BrewMethod = (typeof BREW_METHODS)[number];

export const ROAST_LEVELS = [
  "very_light",
  "light",
  "medium_light",
  "medium",
  "medium_dark",
  "dark",
  "very_dark",
] as const;
export type RoastLevel = (typeof ROAST_LEVELS)[number];

export const BEAN_STATUSES = ["active", "finished", "archived"] as const;
export type BeanStatus = (typeof BEAN_STATUSES)[number];

export const EQUIPMENT_TYPES = [
  "grinder",
  "dripper",
  "filter",
  "scale",
  "kettle",
  "server",
  "other",
] as const;
export type EquipmentType = (typeof EQUIPMENT_TYPES)[number];

export const GRIND_UNITS = ["clicks", "microns", "setting", "other"] as const;
export type GrindUnit = (typeof GRIND_UNITS)[number];

export const CHANGED_VARIABLES = [
  "none",
  "grind",
  "dose",
  "ratio",
  "temperature",
  "filter",
  "pouring",
  "water",
  "time",
  "other",
] as const;
export type ChangedVariable = (typeof CHANGED_VARIABLES)[number];

export type FlavorSource = "roaster" | "user";

export type PlannedSnapshot = {
  iceG?: number | null;
  bypassG?: number | null;
  seedKey?: string | null;
  recipeId: string | null;
  name: string;
  doseG: number | null;
  waterG: number | null;
  waterTempC: number | null;
  grinderId: string | null;
  grindSetting: string | null;
  waterBrandId: string | null;
  steps: Array<{
    order: number;
    pourPattern?: PourPattern | null;
    pourSeconds?: number | null;
    title: string | null;
    targetWaterG: number | null;
    durationS: number | null;
  }>;
};

export interface Bean extends SyncFields {
  name: string;
  roaster: string | null;
  origin: string | null;
  process: string | null;
  roastLevel: RoastLevel | null;
  roastDate: string | null;
  openedAt: string | null;
  bagSizeG: number | null;
  status: BeanStatus;
  isPrimary: boolean;
  notes: string | null;
}

export interface Equipment extends SyncFields {
  type: EquipmentType;
  name: string;
  brand: string | null;
  model: string | null;
  notes: string | null;
  isPrimary: boolean;
}

export interface WaterBrand extends SyncFields {
  name: string;
  tdsPpm: number | null;
  notes: string | null;
}

export interface Recipe extends SyncFields {
  name: string;
  brewMethod: BrewMethod;
  doseG: number | null;
  waterG: number | null;
  targetCupMl: number | null;
  isIced: boolean;
  iceG: number | null;
  waterTempC: number | null;
  grinderId: string | null;
  grindSetting: string | null;
  grindUnit: GrindUnit | null;
  waterBrandId: string | null;
  bypassG: number | null;
  attribution: string | null;
  sourceUrl: string | null;
  seedKey: string | null;
  parentRecipeId: string | null;
  notes: string | null;
}

export const POUR_PATTERNS = ["spiral","circle","center","off"] as const;
export type PourPattern = (typeof POUR_PATTERNS)[number];
export interface RecipeStep extends SyncFields {
  pourPattern?: PourPattern | null;
  pourSeconds?: number | null;
  recipeId: string;
  stepOrder: number;
  title: string | null;
  instruction: string | null;
  targetWaterG: number | null;
  durationS: number | null;
  temperatureC: number | null;
}

export interface BrewLog extends SyncFields {
  recipeId: string | null;
  beanId: string | null;
  brewedAt: string;
  brewMethod: BrewMethod;
  doseG: number | null;
  waterG: number | null;
  actualCupMl: number | null;
  beverageG?: number | null;
  waterTempC: number | null;
  grinderId: string | null;
  grindSetting: string | null;
  grindUnit: GrindUnit | null;
  waterBrandId: string | null;
  brewTimeS: number | null;
  tds: number | null;
  extractionYield: number | null;
  rating: number | null;
  notes: string | null;
  plannedSnapshot: PlannedSnapshot | null;
  snapshotVersion: number;
  parentLogId: string | null;
  changedVariable: ChangedVariable | null;
  changedValue: string | null;
  changeNote: string | null;
  isIced: boolean;
  iceG: number | null;
  plannedTargetCupMl: number | null;
  inheritSnapshot: Record<string, unknown> | null;
}

export interface BrewLogEvent extends SyncFields {
  logId: string;
  stepOrder: number;
  pouredAt: string;
  waterG: number;
  note: string | null;
}

export interface Tasting extends SyncFields {
  brewLogId: string;
  tastedAt: string;
  acidity: number | null;
  sweetness: number | null;
  bitterness: number | null;
  body: number | null;
  aroma: number | null;
  aftertaste: number | null;
  overall: number | null;
  notes: string | null;
}

export interface FlavorNote extends SyncFields {
  beanId: string | null;
  tastingId: string | null;
  categoryKey: string;
  detailKey: string;
  source: FlavorSource;
  position: number;
}

export type DomainStoreName =
  | "beans"
  | "equipment"
  | "water_brands"
  | "recipes"
  | "recipe_steps"
  | "brew_logs"
  | "brew_log_events"
  | "tastings"
  | "flavor_notes";

export type DomainEntity =
  | Bean
  | Equipment
  | WaterBrand
  | Recipe
  | RecipeStep
  | BrewLog
  | BrewLogEvent
  | Tasting
  | FlavorNote;
