import { lazy } from "react";

// Keep capture, recipe, tasting and timer available when a loaded tab goes offline.
export { HomeScreen } from "./home/HomeScreen";
export { BeanDetailScreen, BeanFormScreen, BeansListScreen } from "./beans/BeansScreens";
export { RecipeDetailScreen, RecipeFormScreen, RecipesListScreen } from "./recipes/RecipesScreens";
export { LogsListScreen, QuickLogScreen } from "./logs/LogsScreens";
export { LogDetailScreen, TastingFormScreen } from "./logs/LogDetailScreens";
export { TimerScreen } from "./timer/TimerScreen";
export const ComparisonScreen = lazy(() =>
  import("./stats/StatsScreens").then(module => ({ default: module.ComparisonScreen })),
);
export const StatsScreen = lazy(() =>
  import("./stats/StatsScreens").then(module => ({ default: module.StatsScreen })),
);
export const EquipmentFormScreen = lazy(() =>
  import("./equipment/EquipmentScreens").then(module => ({ default: module.EquipmentFormScreen })),
);
export const EquipmentListScreen = lazy(() =>
  import("./equipment/EquipmentScreens").then(module => ({ default: module.EquipmentListScreen })),
);
export const DataManagementScreen = lazy(() =>
  import("./settings/SettingsScreens").then(module => ({ default: module.DataManagementScreen })),
);
export const MyScreen = lazy(() =>
  import("./settings/SettingsScreens").then(module => ({ default: module.MyScreen })),
);
export const SettingsScreen = lazy(() =>
  import("./settings/SettingsScreens").then(module => ({ default: module.SettingsScreen })),
);
export const DeleteAccountScreen = lazy(() =>
  import("./sync/SyncScreens").then(module => ({ default: module.DeleteAccountScreen })),
);
export const PasswordResetScreen = lazy(() =>
  import("./account/AccountScreens").then(module => ({ default: module.PasswordResetScreen })),
);
export const SignInScreen = lazy(() =>
  import("./account/AccountScreens").then(module => ({ default: module.SignInScreen })),
);
export const SignUpScreen = lazy(() =>
  import("./account/AccountScreens").then(module => ({ default: module.SignUpScreen })),
);
export const GuestMigrationScreen = lazy(() =>
  import("./sync/SyncScreens").then(module => ({ default: module.GuestMigrationScreen })),
);
export const SyncConflictScreen = lazy(() =>
  import("./sync/SyncScreens").then(module => ({ default: module.SyncConflictScreen })),
);
export const WaterBrandsScreen = lazy(() =>
  import("./settings/SettingsScreens").then(module => ({ default: module.WaterBrandsScreen })),
);
