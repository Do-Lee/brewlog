import { expect, test } from "vitest";
import { recipeDuration } from "./recipe-display";

test("recipe durations distinguish missing time, whole minutes and remainders", () => {
  expect(recipeDuration(0)).toBeNull();
  expect(recipeDuration(-1)).toBeNull();
  expect(recipeDuration(Number.NaN)).toBeNull();
  expect(recipeDuration(30)).toBe("30초");
  expect(recipeDuration(60)).toBe("1분");
  expect(recipeDuration(90)).toBe("1분 30초");
});
