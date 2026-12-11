/** Brew parameter math shared by forms, logs and stats. */

export function ratio(
  doseG: number | null,
  waterG: number | null,
): number | null {
  if (doseG === null || waterG === null || doseG <= 0) return null;
  return Math.round((waterG / doseG) * 100) / 100;
}

/** Hot water for an iced brew: total water minus the ice that counts as water. */
export function hotWaterG(
  waterG: number | null,
  iceG: number | null,
): number | null {
  if (waterG === null) return null;
  if (iceG === null) return waterG;
  if (iceG < 0 || iceG >= waterG) return null;
  return Math.round((waterG - iceG) * 10) / 10;
}

/** Extraction yield in percent from TDS percent, beverage weight and dose. */
export function extractionYield(input: {
  tds: number | null;
  beverageG: number | null;
  doseG: number | null;
}): number | null {
  const { tds, beverageG, doseG } = input;
  if (tds === null || beverageG === null || doseG === null || doseG <= 0) {
    return null;
  }
  return Math.round(((tds / 100) * beverageG * 100 * 10) / doseG) / 10;
}
