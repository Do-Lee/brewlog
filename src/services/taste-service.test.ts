import { expect, test } from "vitest";
import { newSyncFields } from "../models/entity";
import type { FlavorNote, Tasting } from "../models/types";
import { createCapture } from "./capture-service";
import { createLogFromRecipe } from "./log-service";
import { newestBrewFirst, prepareTaste, restoreTaste, tasteHistory, tasteWrites } from "./taste-service";

const log = createLogFromRecipe({ recipe: null, steps: [], beanId: "bean", actual: { rating: 5 } });

test("legacy, star-only and cleared drafts do not create an empty tasting", () => {
  const legacy = JSON.parse(JSON.stringify({ ...createCapture(), rating: "5" }));
  expect(restoreTaste(legacy)).toEqual({ intensities: {}, flavors: {} });
  expect(tasteWrites(log, prepareTaste(legacy))).toEqual([]);
  const cleared = { ...prepareTaste({ intensities: { body: "2" } }), intensities: { body: "" }, flavors: { fruity: [] } };
  expect(tasteWrites(log, prepareTaste(cleared))).toEqual([]);
});

test("only valid intensity values survive restoration, independently of satisfaction", () => {
  const draft = prepareTaste(JSON.parse('{"intensities":{"acidity":"1","sweetness":"5","body":"6","bitterness":"0","aroma":3,"aftertaste":"2.5"},"flavors":{"fruity":null,"floral":"rose"}}'));
  expect(tasteWrites(log, draft)).toMatchObject([{ store: "tastings", entity: {
    acidity: 1, sweetness: 5, bitterness: null, body: null, aroma: null, aftertaste: null, overall: null,
  } }]);
});

test("flavors alone generate one tasting with unique catalog notes and stable retry IDs", () => {
  const draft = prepareTaste({ tastingId: "bad", flavorIds: ["bad"], flavors: { fruity: ["lemon", "lemon", "unknown"], missing: ["apple"] } });
  const writes = tasteWrites(log, draft);
  expect(writes.some(write => "entity" in write && write.entity.id === "bad")).toBe(false);
  expect(writes).toMatchObject([
    { store: "tastings", entity: { brewLogId: log.id, overall: null, acidity: null } },
    { store: "flavor_notes", entity: { source: "user", beanId: null, categoryKey: "fruity", detailKey: "lemon" } },
  ]);
  expect(tasteWrites(log, prepareTaste(JSON.parse(JSON.stringify(draft))))).toEqual(writes);
});

test("history uses the latest single tasting and up to six distinct personal flavors across live logs", () => {
  const before = { ...newSyncFields("before"), brewLogId: log.id, tastedAt: "2026-10-02T01:00:00Z", body: 1 } as Tasting;
  const after = { ...before, id: "after", tastedAt: "2026-10-02T11:00:00+09:00", body: null, acidity: 4 };
  const note = (categoryKey: string, detailKey: string, position: number): FlavorNote => ({
    ...newSyncFields(), tastingId: before.id, source: "user", beanId: null, categoryKey, detailKey, position,
  });
  const rose = note("floral", "rose", 0);
  const history = tasteHistory([log], [before, after,
    { ...after, id: "foreign", localOwnerId: "account" }, { ...after, id: "removed", deletedAt: after.tastedAt },
    { ...after, id: "orphan", brewLogId: "absent" }], [
    ...["apple","blueberry","cherry","lemon","grape"].map((key, i) => note("fruity", key, i + 1)),
    note("floral", "jasmine", 7), { ...note("fruity", "grape", 0), tastingId: after.id },
    { ...rose, source: "roaster" }, { ...rose, beanId: "bean" }, { ...rose, localOwnerId: "account" },
    { ...rose, deletedAt: before.tastedAt }, ...["foreign","removed","orphan"].map(tastingId => ({ ...rose, tastingId })),
    note("floral", "lavender", 8),
  ]);
  expect(history.ordered).toEqual([after, before]);
  expect(history.latestByLog.get(log.id)).toEqual(after);
  expect(history.notesByTasting.get(before.id)).toHaveLength(7);
  expect(history.recent.map(n => n.detailKey)).toEqual(["grape","apple","blueberry","cherry","lemon","jasmine"]);
});

test("journal and previous brew follow the instant across offsets, then descending ID for ties", () => {
  const older = { ...log, id: "z", brewedAt: "2026-12-14T11:00:00+09:00" };
  const newer = { ...log, id: "a", brewedAt: "2026-12-14T03:00:00Z" };
  const sameInstant = { ...log, id: "b", brewedAt: "2026-12-14T12:00:00+09:00" };
  expect([older, newer].sort(newestBrewFirst)).toEqual([newer, older]);
  for (const rows of [[older, newer, sameInstant], [sameInstant, newer, older]]) {
    expect(rows.sort(newestBrewFirst)).toEqual([sameInstant, newer, older]);
  }
});
