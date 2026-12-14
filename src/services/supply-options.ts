import { newSyncFields } from "../models/entity";
import type { EquipmentType } from "../models/types";
import { put, type Write } from "../repositories/repository";

const products: Record<EquipmentType, [string, string][]> = {
  grinder: [
    ["Comandante", "C40 MK4"],
    ["1Zpresso", "ZP6 Special"],
    ["1Zpresso", "K-Ultra"],
    ["TIMEMORE", "Chestnut C3"],
    ["Fellow", "Ode Gen 2"],
    ["Baratza", "Encore"],
  ],
  dripper: [
    ["HARIO", "V60 01"],
    ["HARIO", "V60 02"],
    ["HARIO", "Switch 02"],
    ["Kalita", "Wave 155"],
    ["Kalita", "Wave 185"],
    ["ORIGAMI", "Air S"],
  ],
  filter: [
    ["HARIO", "VCF-01"],
    ["HARIO", "VCF-02"],
    ["Kalita", "Wave 155"],
    ["Kalita", "Wave 185"],
  ],
  scale: [
    ["Acaia", "Pearl"],
    ["Acaia", "Lunar"],
    ["TIMEMORE", "Black Mirror Basic 2"],
  ],
  kettle: [
    ["Fellow", "Stagg EKG"],
    ["HARIO", "Buono"],
    ["TIMEMORE", "Fish Smart"],
  ],
  server: [
    ["HARIO", "V60 Range Server 600"],
    ["Kinto", "SCS Server 600ml"],
  ],
  other: [],
};
export function equipmentOptions(type: EquipmentType) {
  return products[type].map(([brand, model]) => ({
    brand,
    model,
    name: brand + " " + model,
  }));
}
export const waterOptions = [
  "제주삼다수",
  "백산수",
  "아이시스 8.0",
  "평창수",
  "에비앙",
  "볼빅",
  "정수기 물",
  "수돗물",
  "증류수",
  "RO",
];
export type SupplyKind = "grinder" | "water";
type Item = { id: string; name: string };
export function resolveSupply(
  kind: SupplyKind,
  items: Item[],
  id: string | undefined,
  custom: string | null | undefined,
  writes: Write[],
) {
  const name = custom?.trim();
  if (!name) return id || null;
  const found = items.find(
    (item) => item.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (found) return found.id;
  const fields = newSyncFields(undefined, "guest", new Date().toISOString());
  const product = equipmentOptions("grinder").find(
    (item) => item.name === name,
  );
  writes.push(
    kind === "water"
      ? put("water_brands", { ...fields, name, notes: null, tdsPpm: null })
      : put("equipment", {
          ...fields,
          name,
          type: "grinder",
          brand: product?.brand ?? null,
          model: product?.model ?? null,
          notes: null,
          isPrimary: false,
        }),
  );
  return fields.id;
}
