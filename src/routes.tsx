import type { ReactNode } from "react";
import type { MessageKey } from "./i18n";
import {
  BeanDetailScreen,
  BeanFormScreen,
  BeansListScreen,
  ComparisonScreen,
  DataManagementScreen,
  DeleteAccountScreen,
  EquipmentFormScreen,
  EquipmentListScreen,
  GuestMigrationScreen,
  HomeScreen,
  LogDetailScreen,
  LogsListScreen,
  PasswordResetScreen,
  QuickLogScreen,
  RecipeDetailScreen,
  RecipeFormScreen,
  RecipesListScreen,
  SettingsScreen,
  SignInScreen,
  SignUpScreen,
  StatsScreen,
  SyncConflictScreen,
  TastingFormScreen,
  TimerScreen,
  WaterBrandsScreen,
} from "./views/screens";

export interface AppRoute {
  path: string;
  element: ReactNode;
}

/** 25 screens across 28 routes. Order is for readability, React Router ranks paths. */
export const appRoutes: AppRoute[] = [
  { path: "/", element: <HomeScreen /> },
  { path: "/beans", element: <BeansListScreen /> },
  { path: "/beans/new", element: <BeanFormScreen /> },
  { path: "/beans/:id", element: <BeanDetailScreen /> },
  { path: "/beans/:id/edit", element: <BeanFormScreen /> },
  { path: "/recipes", element: <RecipesListScreen /> },
  { path: "/recipes/new", element: <RecipeFormScreen /> },
  { path: "/recipes/:id", element: <RecipeDetailScreen /> },
  { path: "/recipes/:id/edit", element: <RecipeFormScreen /> },
  { path: "/logs", element: <LogsListScreen /> },
  { path: "/logs/new", element: <QuickLogScreen /> },
  { path: "/logs/:id", element: <LogDetailScreen /> },
  { path: "/logs/:id/tasting", element: <TastingFormScreen /> },
  { path: "/timer", element: <TimerScreen /> },
  { path: "/stats", element: <StatsScreen /> },
  { path: "/compare", element: <ComparisonScreen /> },
  { path: "/equipment", element: <EquipmentListScreen /> },
  { path: "/equipment/new", element: <EquipmentFormScreen /> },
  { path: "/equipment/:id/edit", element: <EquipmentFormScreen /> },
  { path: "/settings", element: <SettingsScreen /> },
  { path: "/settings/data", element: <DataManagementScreen /> },
  { path: "/settings/water-brands", element: <WaterBrandsScreen /> },
  { path: "/settings/account/delete", element: <DeleteAccountScreen /> },
  { path: "/auth/sign-in", element: <SignInScreen /> },
  { path: "/auth/sign-up", element: <SignUpScreen /> },
  { path: "/auth/reset", element: <PasswordResetScreen /> },
  { path: "/auth/migrate", element: <GuestMigrationScreen /> },
  { path: "/sync/conflict", element: <SyncConflictScreen /> },
];

export interface NavItem {
  path: string;
  label: MessageKey;
}

export interface NavSection {
  title: MessageKey;
  items: NavItem[];
}

export const navSections: NavSection[] = [
  {
    title: "nav.brew",
    items: [
      { path: "/", label: "nav.home" },
      { path: "/logs", label: "nav.logs" },
      { path: "/timer", label: "nav.timer" },
    ],
  },
  {
    title: "nav.library",
    items: [
      { path: "/beans", label: "nav.beans" },
      { path: "/recipes", label: "nav.recipes" },
      { path: "/equipment", label: "nav.equipment" },
    ],
  },
  {
    title: "nav.more",
    items: [
      { path: "/stats", label: "nav.stats" },
      { path: "/settings", label: "nav.settings" },
    ],
  },
];
