import type { BrewLog } from "../models/types";
import { ratio } from "./parameter-service";

export const LOW_SAMPLE_THRESHOLD = 5;

export interface StatsSummary {
  samples:{rating:number;ratio:number;cup:number};
  count: number;
  lowSample: boolean;
  averageRating: number | null;
  averageRatio: number | null;
  cupAccuracyMl: number | null;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((total, value) => total + value, 0);
  return Math.round((sum / values.length) * 100) / 100;
}

/**
 * Derived stats only (no stats table). Low-sample runs must not be read as a
 * trend, so the flag is part of the result the UI shows.
 */
export function summarizeLogs(logs: BrewLog[]): StatsSummary {
  const active = logs.filter((log) => !log.deletedAt);

  const ratings = active.flatMap((log) =>
    log.rating === null ? [] : [log.rating],
  );

  const ratios = active.flatMap((log) => {
    const value = ratio(log.doseG, log.waterG);
    return value === null ? [] : [value];
  });

  const accuracy = active.flatMap((log) =>
    log.actualCupMl !== null && log.plannedTargetCupMl !== null
      ? [Math.abs(log.actualCupMl - log.plannedTargetCupMl)]
      : [],
  );

  return {
    samples:{rating:ratings.length,ratio:ratios.length,cup:accuracy.length},
    count: active.length,
    lowSample: active.length < LOW_SAMPLE_THRESHOLD,
    averageRating: average(ratings),
    averageRatio: average(ratios),
    cupAccuracyMl: average(accuracy),
  };
}
