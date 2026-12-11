import { describe, expect, test } from "vitest";

import { deadlineFrom, formatDuration, remainingMs } from "./timer-service";

describe("timer", () => {
  test("remaining time follows the deadline, not tick count", () => {
    const deadline = deadlineFrom(45_000, 1_000_000);
    expect(deadline).toBe(1_045_000);
    expect(remainingMs(deadline, 1_000_000)).toBe(45_000);
    // A slow tick or a background tab jump still reads the true remainder.
    expect(remainingMs(deadline, 1_030_000)).toBe(15_000);
    expect(remainingMs(deadline, 1_100_000)).toBe(0);
  });

  test("formats mm:ss with ceiling seconds", () => {
    expect(formatDuration(45_000)).toBe("00:45");
    expect(formatDuration(65_500)).toBe("01:06");
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(-500)).toBe("00:00");
  });
});
