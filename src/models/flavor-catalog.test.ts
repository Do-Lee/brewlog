import { describe, expect, test } from "vitest";

import {
  flavorCategories,
  flavorCategoryCount,
  flavorDetailCount,
  findFlavorDetail,
} from "./flavor-catalog";

function luminance(hex: string): number {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) => {
    const channel = parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe("flavor catalog", () => {
  test("has the nine wheel categories and a curated 30-50 details", () => {
    expect(flavorCategoryCount).toBe(9);
    expect(flavorDetailCount).toBeGreaterThanOrEqual(30);
    expect(flavorDetailCount).toBeLessThanOrEqual(50);
  });

  test("category and detail keys are unique", () => {
    const categoryKeys = flavorCategories.map((category) => category.key);
    expect(new Set(categoryKeys).size).toBe(categoryKeys.length);

    const detailKeys = flavorCategories.flatMap((category) =>
      category.details.map((detail) => `${category.key}:${detail.key}`),
    );
    expect(new Set(detailKeys).size).toBe(detailKeys.length);
  });

  test("every wheel color reaches AA with white or black text", () => {
    for (const category of flavorCategories) {
      const best = Math.max(
        contrast(category.hex, "#ffffff"),
        contrast(category.hex, "#000000"),
      );
      expect(best, `${category.key} ${category.hex}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("looks a detail up by category", () => {
    expect(findFlavorDetail("fruity", "lemon")?.ko).toBe("레몬");
    expect(findFlavorDetail("fruity", "nope")).toBeUndefined();
  });
});
