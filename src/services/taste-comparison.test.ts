import { expect, test } from "vitest";
import { newSyncFields } from "../models/entity";
import type { FlavorNote, Tasting } from "../models/types";
import { createLogFromRecipe } from "./log-service";
import { comparisonRow, comparisonTasting } from "./taste-comparison";
import { tasteHistory } from "./taste-service";

const logs = ["a", "b"].map(id => createLogFromRecipe({ id, recipe: null, steps: [], beanId: "bean" }));
const old: Tasting = {
  ...newSyncFields("old"), brewLogId: "a", tastedAt: "2026-12-14T11:00:00+09:00",
  acidity: 1, sweetness: null, bitterness: null, body: null, aroma: null,
  aftertaste: null, overall: 5, notes: null,
};
const latest = { ...old, id: "latest", tastedAt: "2026-12-14T03:00:00Z", acidity: null, body: 5, overall: null };
const other = { ...old, id: "other", brewLogId: "b" };
const note: FlavorNote = {
  ...newSyncFields("lemon"), tastingId: old.id, beanId: null, categoryKey: "fruity",
  detailKey: "lemon", source: "user", position: 0,
};

test("each side defaults to its latest instant without borrowing older scores or flavors", () => {
  const history = tasteHistory(logs, [old, other, latest], [note]);
  const a = comparisonTasting(history, "a", null);
  expect(a.options).toEqual([latest, old]);
  expect(a.selected).toEqual(latest);
  expect(a.flavors).toEqual([]);
  expect(comparisonTasting(history, "a", old.id)).toMatchObject({ selected: old, flavors: [note] });
  expect(comparisonTasting(history, "b", old.id)).toMatchObject({ selected: other, flavors: [] });
});

test("a removed selection falls back within its brew and unowned or orphan records stay out", () => {
  const history = tasteHistory(logs, [
    old, { ...latest, deletedAt: latest.tastedAt }, { ...other, localOwnerId: "another" },
  ], [note, { ...note, id: "foreign", localOwnerId: "another" },
    { ...note, id: "roaster", source: "roaster" }]);
  expect(comparisonTasting(history, "a", latest.id)).toEqual({ options: [old], selected: old, flavors: [note] });
  expect(comparisonTasting(history, "b", null)).toEqual({ options: [], selected: undefined, flavors: [] });
});

test("a missing side never counts as a match or a difference, including missing units", () => {
  expect(comparisonRow("temp", null, 91, "°C")).toMatchObject({ a: "—", b: "91°C", delta: null, comparable: false, changed: false });
  expect(comparisonRow("acidity", 1, undefined)).toMatchObject({ b: "—", comparable: false, changed: false });
  expect(comparisonRow("body", null, null)).toMatchObject({ empty: true, comparable: false });
  expect(comparisonRow("overall", 5, 5)).toMatchObject({ comparable: true, changed: false, delta: null });
  expect(comparisonRow("dose", 20, 19.9, " g")).toMatchObject({ delta: "-0.1 g" });
  expect(comparisonRow("body", 1, 5)).toMatchObject({ comparable: true, changed: true, delta: "+4" });
});
