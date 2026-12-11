/**
 * Static flavor catalog. Names, colors and order live here; the database only
 * stores `categoryKey` / `detailKey`.
 * Hex values were sampled from a published SCA wheel reproduction on
 * 2026-12-11 (source noted in docs/ui/v5/styles.css). Re-verify against the
 * official wheel when available; contrast is checked in tests.
 */
export interface FlavorDetail {
  key: string;
  ko: string;
  en: string;
}

export interface FlavorCategory {
  key: string;
  ko: string;
  en: string;
  hex: string;
  order: number;
  details: FlavorDetail[];
}

export const flavorCategories: FlavorCategory[] = [
  {
    key: "fruity",
    ko: "과일",
    en: "Fruity",
    hex: "#ED1C24",
    order: 1,
    details: [
      { key: "lemon", ko: "레몬", en: "Lemon" },
      { key: "blueberry", ko: "블루베리", en: "Blueberry" },
      { key: "apple", ko: "사과", en: "Apple" },
      { key: "cherry", ko: "체리", en: "Cherry" },
      { key: "grape", ko: "포도", en: "Grape" },
    ],
  },
  {
    key: "floral",
    ko: "꽃",
    en: "Floral",
    hex: "#EC008C",
    order: 2,
    details: [
      { key: "jasmine", ko: "자스민", en: "Jasmine" },
      { key: "lavender", ko: "라벤더", en: "Lavender" },
      { key: "rose", ko: "장미", en: "Rose" },
      { key: "earl_grey", ko: "얼 그레이", en: "Earl Grey" },
    ],
  },
  {
    key: "sweet",
    ko: "단맛",
    en: "Sweet",
    hex: "#F1511B",
    order: 3,
    details: [
      { key: "caramel", ko: "카라멜", en: "Caramel" },
      { key: "honey", ko: "꿀", en: "Honey" },
      { key: "vanilla", ko: "바닐라", en: "Vanilla" },
      { key: "brown_sugar", ko: "흑설탕", en: "Brown sugar" },
    ],
  },
  {
    key: "nutty",
    ko: "견과·코코아",
    en: "Nutty / Cocoa",
    hex: "#937174",
    order: 4,
    details: [
      { key: "almond", ko: "아몬드", en: "Almond" },
      { key: "hazelnut", ko: "헤이즐넛", en: "Hazelnut" },
      { key: "dark_chocolate", ko: "다크초콜릿", en: "Dark chocolate" },
      { key: "cocoa", ko: "코코아", en: "Cocoa" },
    ],
  },
  {
    key: "spices",
    ko: "향신료",
    en: "Spices",
    hex: "#B9103E",
    order: 5,
    details: [
      { key: "cinnamon", ko: "시나몬", en: "Cinnamon" },
      { key: "clove", ko: "정향", en: "Clove" },
      { key: "nutmeg", ko: "육두구", en: "Nutmeg" },
      { key: "ginger", ko: "생강", en: "Ginger" },
    ],
  },
  {
    key: "roasted",
    ko: "로스티드",
    en: "Roasted",
    hex: "#D42926",
    order: 6,
    details: [
      { key: "toast", ko: "토스트", en: "Toast" },
      { key: "smoky", ko: "스모키", en: "Smoky" },
      { key: "dark_roast", ko: "다크 로스트", en: "Dark roast" },
    ],
  },
  {
    key: "green",
    ko: "그린·베지터블",
    en: "Green / Vegetative",
    hex: "#247D32",
    order: 7,
    details: [
      { key: "herb", ko: "허브", en: "Herb" },
      { key: "green_apple", ko: "풋사과", en: "Green apple" },
      { key: "cucumber", ko: "오이", en: "Cucumber" },
      { key: "grass", ko: "풀", en: "Grass" },
    ],
  },
  {
    key: "sour",
    ko: "시큼·발효",
    en: "Sour / Fermented",
    hex: "#F1CD04",
    order: 8,
    details: [
      { key: "fermented", ko: "발효", en: "Fermented" },
      { key: "winey", ko: "와인", en: "Winey" },
      { key: "yogurt", ko: "요거트", en: "Yogurt" },
      { key: "berry_sour", ko: "베리 산미", en: "Berry sour" },
    ],
  },
  {
    key: "other",
    ko: "기타",
    en: "Other",
    hex: "#0DA7D3",
    order: 9,
    details: [
      { key: "earthy", ko: "흙", en: "Earthy" },
      { key: "woody", ko: "나무", en: "Woody" },
      { key: "papery", ko: "종이", en: "Papery" },
    ],
  },
];

export const flavorCategoryCount = flavorCategories.length;
export const flavorDetailCount = flavorCategories.reduce(
  (sum, category) => sum + category.details.length,
  0,
);

export function findFlavorCategory(key: string): FlavorCategory | undefined {
  return flavorCategories.find((category) => category.key === key);
}

export function findFlavorDetail(
  categoryKey: string,
  detailKey: string,
): FlavorDetail | undefined {
  return findFlavorCategory(categoryKey)?.details.find(
    (detail) => detail.key === detailKey,
  );
}
