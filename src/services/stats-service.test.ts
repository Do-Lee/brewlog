import { describe, expect, test } from "vitest";

import { newSyncFields } from "../models/entity";
import type { BrewLog } from "../models/types";
import { diffPlannedActual } from "./overrides-service";
import { LOW_SAMPLE_THRESHOLD, summarizeLogs } from "./stats-service";

const NOW = "2026-12-11T10:00:00.000Z";

function log(overrides: Partial<BrewLog>): BrewLog {
  return {
    ...newSyncFields("log-1", "guest", NOW),
    recipeId: null,
    beanId: null,
    brewedAt: NOW,
    brewMethod: "v60",
    doseG: 30,
    waterG: 500,
    actualCupMl: null,
    waterTempC: 100,
    grinderId: null,
    grindSetting: null,
    grindUnit: null,
    waterBrandId: null,
    brewTimeS: null,
    tds: null,
    extractionYield: null,
    rating: null,
    notes: null,
    plannedSnapshot: null,
    snapshotVersion: 1,
    parentLogId: null,
    changedVariable: null,
    changedValue: null,
    changeNote: null,
    isIced: false,
    iceG: null,
    plannedTargetCupMl: null,
    inheritSnapshot: null,
    ...overrides,
  };
}

describe("summarizeLogs", () => {
  test("flags a low sample below the threshold", () => {
    const logs = Array.from({ length: LOW_SAMPLE_THRESHOLD - 1 }, (_, index) =>
      log({ id: `log-${index}`, rating: 4 }),
    );
    expect(summarizeLogs(logs).lowSample).toBe(true);
  });

  test("averages rating, ratio and cup accuracy once the sample is large enough", () => {
    const logs = [
      log({ id: "a", rating: 4, actualCupMl: 420, plannedTargetCupMl: 450 }),
      log({ id: "b", rating: 2, actualCupMl: 400, plannedTargetCupMl: 450 }),
      log({ id: "c", rating: 5 }),
      log({ id: "d" }),
      log({ id: "e" }),
    ];
    const summary = summarizeLogs(logs);
    expect(summary.lowSample).toBe(false);
    expect(summary.averageRating).toBe(3.67);
    expect(summary.averageRatio).toBe(16.67);
    expect(summary.cupAccuracyMl).toBe(40);
  });

  test("ignores tombstones", () => {
    const logs = [
      log({ id: "a", rating: 5 }),
      log({ id: "b", deletedAt: NOW, rating: 1 }),
    ];
    expect(summarizeLogs(logs).count).toBe(1);
    expect(summarizeLogs(logs).averageRating).toBe(5);
  });
});

describe("diffPlannedActual", () => {
  test("marks only the values that differ from the snapshot", () => {
    const rows = diffPlannedActual(
      {
        recipeId: "r1",
        name: "Test",
        doseG: 30,
        waterG: 500,
        waterTempC: 100,
        grinderId: null,
        grindSetting: "22 clicks",
        waterBrandId: null,
        steps: [],
      },
      {
        doseG: 30,
        waterG: 500,
        waterTempC: 98,
        grindSetting: "24 clicks",
      },
    );
    const changed = rows.filter((row) => row.changed).map((row) => row.key);
    expect(changed).toEqual(["temperature", "grind"]);
  });
});
