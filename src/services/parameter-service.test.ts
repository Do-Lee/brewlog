import { describe, expect, test } from "vitest";

import { extractionYield, hotWaterG, ratio } from "./parameter-service";

describe("ratio", () => {
  test("divides water by dose to two decimals", () => {
    expect(ratio(30, 500)).toBe(16.67);
    expect(ratio(20, 300)).toBe(15);
  });

  test("returns null when a value is missing or the dose is zero", () => {
    expect(ratio(null, 500)).toBeNull();
    expect(ratio(30, null)).toBeNull();
    expect(ratio(0, 500)).toBeNull();
  });
});

describe("hotWaterG", () => {
  test("subtracts ice from the total for iced brews", () => {
    expect(hotWaterG(415, 165)).toBe(250);
    expect(hotWaterG(300, 120)).toBe(180);
  });

  test("returns the total when there is no ice", () => {
    expect(hotWaterG(500, null)).toBe(500);
  });

  test("rejects ice that is not below the total", () => {
    expect(hotWaterG(300, 300)).toBeNull();
    expect(hotWaterG(300, 320)).toBeNull();
  });
});

describe("extractionYield", () => {
  test("computes percent from TDS, beverage weight and dose", () => {
    expect(extractionYield({ tds: 1.38, beverageG: 420, doseG: 30 })).toBe(19.3);
  });

  test("returns null without all inputs", () => {
    expect(extractionYield({ tds: null, beverageG: 420, doseG: 30 })).toBeNull();
    expect(extractionYield({ tds: 1.4, beverageG: null, doseG: 30 })).toBeNull();
    expect(extractionYield({ tds: 1.4, beverageG: 400, doseG: 0 })).toBeNull();
  });
});
