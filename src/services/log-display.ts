import { brewSeconds } from "./capture-service";
import { t, localeTag } from "../i18n";
import type { BrewLog, ChangedVariable, Bean } from "../models/types";
import { displayPlan } from "./recipe-display";
import { ratio } from "./parameter-service";
export function logSummary(log: BrewLog, beans: Bean[]) {
  return [
    new Date(log.brewedAt).toLocaleString(localeTag()),
    beans.find((b) => b.id === log.beanId)?.name,
    displayPlan(log.plannedSnapshot)?.name,
    log.changedVariable ? t(`change.${log.changedVariable}`) : "",
    log.changedValue,

  ]
    .filter(Boolean)
    .join(" · ");
}
export function changeSummary(
  source: Record<string, unknown> | BrewLog | null,
  variable: ChangedVariable,
  value: string,
) {
  const label = t(`change.${variable}`);
  const values: Partial<Record<ChangedVariable, [unknown, string]>> = {
    temperature: [source?.waterTempC, "°C"],
    time: [source?.brewTimeS, "s"],
    grind: [source?.grindSetting, ""],
    water: [source?.waterG, "g"],
    dose: [source?.doseG, "g"],
    ratio: [
      source
        ? ratio(source.doseG as number | null, source.waterG as number | null)
        : null,
      "",
    ],
  };
  const pair = values[variable];
  if (!pair) return [label, value].filter(Boolean).join(" · ");
  const [old, unit] = pair;
  return (
    label +
    " · " +
    (old == null ? t("v2.unknown") : old + unit) +
    " → " +
    (value ? variable === "time" ? (brewSeconds(value) ?? "—") + unit : value + unit : "—")
  );
}

export function comparisonBase(parent: BrewLog | undefined, child: BrewLog) {
  const snap = child.inheritSnapshot;
  const number = (key: string) =>
    typeof snap?.[key] === "number" ? (snap[key] as number) : null;
  return {
    ...child,
    id: child.parentLogId!,
    changedValue: null,
    changedVariable: null,
    doseG: number("doseG"),
    waterG: number("waterG"),
    waterTempC: number("waterTempC"),
    brewTimeS: number("brewTimeS"),
    grindSetting:
      typeof snap?.grindSetting === "string" ? snap.grindSetting : null,
    beverageG: parent?.beverageG ?? null,
    notes: parent?.notes ?? null,
    actualCupMl: parent?.actualCupMl ?? null,
    rating: parent?.rating ?? null,
    tds: parent?.tds ?? null,
  };
}
