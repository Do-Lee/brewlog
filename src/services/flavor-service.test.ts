import { describe, expect, test } from "vitest";

import { newSyncFields } from "../models/entity";
import type { FlavorNote } from "../models/types";
import { groupFlavorNotes, validateFlavorNote } from "./flavor-service";

const NOW = "2026-12-11T10:00:00.000Z";

function note(overrides: Partial<FlavorNote>): FlavorNote {
  return {
    ...newSyncFields("note-1", "guest", NOW),
    beanId: "bean-1",
    tastingId: null,
    categoryKey: "fruity",
    detailKey: "lemon",
    source: "roaster",
    position: 0,
    ...overrides,
  };
}

describe("flavor notes", () => {
  test("keeps roaster labels and user evaluation in separate groups", () => {
    const grouped = groupFlavorNotes([
      note({ id: "a", source: "roaster", position: 2 }),
      note({ id: "b", source: "user", beanId: null, tastingId: "t1", position: 1 }),
      note({ id: "c", source: "roaster", position: 0 }),
    ]);
    expect(grouped.roaster.map((entry) => entry.id)).toEqual(["c", "a"]);
    expect(grouped.user.map((entry) => entry.id)).toEqual(["b"]);
  });

  test("enforces exactly one owner and user-only tasting notes", () => {
    expect(validateFlavorNote(note({}))).toBeNull();
    expect(
      validateFlavorNote(note({ beanId: null, tastingId: "t1", source: "user" })),
    ).toBeNull();

    expect(
      validateFlavorNote(note({ beanId: null, tastingId: "t1", source: "roaster" })),
    ).toMatch(/user/);
    expect(
      validateFlavorNote(note({ beanId: "b", tastingId: "t" })),
    ).toMatch(/exactly one/);
    expect(validateFlavorNote(note({ beanId: null, tastingId: null }))).toMatch(
      /exactly one/,
    );
  });
});
