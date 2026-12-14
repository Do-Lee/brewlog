import { newSyncFields, uuidv7 } from "../models/entity";
import { findFlavorDetail, flavorCategories } from "../models/flavor-catalog";
import type { BrewLog, FlavorNote, Tasting } from "../models/types";
import { GUEST_OWNER, put, type Write } from "../repositories/repository";

export const intensityKeys = ["acidity", "sweetness", "bitterness", "body", "aroma", "aftertaste"] as const;
export type IntensityValues = Partial<Record<typeof intensityKeys[number], string>>;

export interface TasteDraft {
  intensities?: IntensityValues;
  flavors?: Record<string, string[]>;
  tastingId?: string;
  flavorIds?: string[];
}

export function restoreTaste(draft: TasteDraft) {
  const intensities: IntensityValues = {};
  for (const key of intensityKeys) {
    const value = draft.intensities?.[key];
    if (typeof value === "string" && /^[1-5]$/.test(value)) intensities[key] = value;
  }
  const flavors: Record<string, string[]> = {};
  for (const category of flavorCategories) {
    const values = draft.flavors?.[category.key];
    if (!Array.isArray(values)) continue;
    const selected = [...new Set(values)].filter(detail => findFlavorDetail(category.key, detail));
    if (selected.length) flavors[category.key] = selected;
  }
  return { intensities, flavors };
}

export function prepareTaste(draft: TasteDraft) {
  const selection = restoreTaste(draft);
  const values = Object.values(selection.flavors).flat();
  if (!values.length && !Object.keys(selection.intensities).length) return selection;
  const validId = (id: unknown): id is string =>
    typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
  const ids = Array.isArray(draft.flavorIds) ? draft.flavorIds : [];
  return {
    ...selection,
    tastingId: validId(draft.tastingId) ? draft.tastingId : uuidv7(),
    flavorIds: values.map((_, i) => validId(ids[i]) && ids.indexOf(ids[i]) === i ? ids[i] : uuidv7()),
  };
}

export function tasteWrites(log: BrewLog, draft: TasteDraft): Write[] {
  const { intensities, flavors } = restoreTaste(draft);
  const details = Object.entries(flavors).flatMap(([categoryKey, keys]) =>
    keys.map(detailKey => ({ categoryKey, detailKey })));
  if (!details.length && !Object.keys(intensities).length) return [];
  const { tastingId, flavorIds } = draft;
  if (!tastingId) throw new Error("Missing tasting ID");
  const fields = (id: string) => newSyncFields(id, log.localOwnerId, log.brewedAt);
  return [
    put("tastings", {
      ...fields(tastingId), brewLogId: log.id, tastedAt: log.brewedAt,
      acidity: Number(intensities.acidity) || null,
      sweetness: Number(intensities.sweetness) || null,
      bitterness: Number(intensities.bitterness) || null,
      body: Number(intensities.body) || null,
      aroma: Number(intensities.aroma) || null,
      aftertaste: Number(intensities.aftertaste) || null,
      notes: null, overall: null,
    }),
    ...details.map((detail, position) => {
      const id = flavorIds?.[position];
      if (!id) throw new Error("Missing flavor ID");
      return put("flavor_notes", {
        ...fields(id), ...detail, tastingId, beanId: null, source: "user", position,
      });
    }),
  ];
}

export function newestBrewFirst(a: BrewLog, b: BrewLog) {
  return Date.parse(b.brewedAt) - Date.parse(a.brewedAt) || b.id.localeCompare(a.id);
}

export function tasteHistory(logs: BrewLog[], tastings: Tasting[], notes: FlavorNote[], owner = GUEST_OWNER) {
  const visible = (row: BrewLog | Tasting | FlavorNote) => row.localOwnerId === owner && !row.deletedAt;
  const logIds = new Set(logs.filter(visible).map(log => log.id));
  const ordered = tastings.filter(row => visible(row) && logIds.has(row.brewLogId))
    .sort((a, b) => Date.parse(b.tastedAt) - Date.parse(a.tastedAt) || b.id.localeCompare(a.id));
  const latestByLog = new Map<string, Tasting>();
  const notesByTasting = new Map<string, FlavorNote[]>();
  for (const row of ordered) {
    if (!latestByLog.has(row.brewLogId)) latestByLog.set(row.brewLogId, row);
    notesByTasting.set(row.id, []);
  }
  for (const note of notes) {
    if (visible(note) && note.source === "user" && note.tastingId && note.beanId === null) {
      notesByTasting.get(note.tastingId)?.push(note);
    }
  }
  const recent: FlavorNote[] = [];
  for (const group of notesByTasting.values()) {
    group.sort((a, b) => a.position - b.position);
    for (const note of group) {
      if (recent.length === 6) break;
      if (findFlavorDetail(note.categoryKey, note.detailKey) &&
          !recent.some(n => n.categoryKey === note.categoryKey && n.detailKey === note.detailKey)) recent.push(note);
    }
  }
  return { recent, latestByLog, notesByTasting, ordered };
}
