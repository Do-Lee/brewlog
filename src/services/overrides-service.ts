import { t } from "../i18n";
import type { BrewLog, PlannedSnapshot } from "../models/types";

export interface OverrideRow {
  key: "dose" | "water" | "temperature" | "grind";
  label: string;
  planned: string | null;
  actual: string | null;
  changed: boolean;
}

const LABELS = {
  get dose() { return t("common.beans"); },
  get water() { return t("tasting.water"); },
  get temperature() { return t("logs.temperature"); },
  get grind() { return t("logs.grind"); },
} as const;

function format(value: number | string | null, unit = ""): string | null {
  if (value === null || value === "") return null;
  return `${value}${unit}`;
}

/** Compares the immutable planned snapshot with the actual log values. */
export function diffPlannedActual(
  snapshot: PlannedSnapshot | null,
  log: Pick<BrewLog, "doseG" | "waterG" | "waterTempC" | "grindSetting">,
): OverrideRow[] {
  const planned = {
    dose: format(snapshot?.doseG ?? null, " g"),
    water: format(snapshot?.waterG ?? null, " g"),
    temperature: format(snapshot?.waterTempC ?? null, "°C"),
    grind: snapshot?.grindSetting ?? null,
  };
  const actual = {
    dose: format(log.doseG, " g"),
    water: format(log.waterG, " g"),
    temperature: format(log.waterTempC, "°C"),
    grind: log.grindSetting,
  };

  return (Object.keys(LABELS) as Array<keyof typeof LABELS>).map((key) => ({
    key,
    label: LABELS[key],
    planned: planned[key],
    actual: actual[key],
    changed: planned[key] != null && actual[key] != null && planned[key] !== actual[key],
  }));
}
