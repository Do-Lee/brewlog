import type { BrewMethod } from "./types";

/**
 * Editable seed copies of real barista recipes. Values were cross-checked
 * against the linked public sources on 2026-12-11; treat them as a starting
 * point, not as the barista's current official recipe.
 * Hot recipes: James Hoffmann V60, Tetsu Kasuya 4:6, Lance Hedrick double bloom.
 * Iced recipes: James Hoffmann iced V60, Counter Culture flash brew,
 * classic Japanese iced pour-over (no named barista).
 */
export interface OnboardingStepSeed {
  title: string;
  targetWaterG: number;
  durationS: number;
  instruction: string;
}

export interface OnboardingRecipeSeed {
  seedKey: string;
  name: string;
  attribution: string;
  sourceUrl: string;
  brewMethod: BrewMethod;
  isIced: boolean;
  doseG: number;
  /** Total water including ice, per docs/data-model.md. */
  waterG: number;
  iceG: number | null;
  waterTempC: number;
  grindSetting: string;
  targetCupMl: number | null;
  steps: OnboardingStepSeed[];
}

export const onboardingRecipes: OnboardingRecipeSeed[] = [
  {
    seedKey: "hot-hoffmann-v60",
    name: "Hoffmann V60",
    attribution: "James Hoffmann",
    sourceUrl: "https://acupofstories.com/brew/v60/hoffmann",
    brewMethod: "v60",
    isIced: false,
    doseG: 30,
    waterG: 500,
    iceG: null,
    waterTempC: 100,
    grindSetting: "중간-중세",
    targetCupMl: 450,
    steps: [
      { title: "블룸", targetWaterG: 60, durationS: 45, instruction: "60g까지 붓고 스월로 고르게 적신다." },
      { title: "1차 푸어", targetWaterG: 300, durationS: 75, instruction: "1:15까지 300g. 중앙에서 바깥으로." },
      { title: "2차 푸어", targetWaterG: 500, durationS: 105, instruction: "1:45까지 500g." },
      { title: "마무리", targetWaterG: 500, durationS: 210, instruction: "스터 1회씩, 스월 후 드로다운. 약 3:30 완료." },
    ],
  },
  {
    seedKey: "hot-kasuya-4-6",
    name: "4:6 Kasuya",
    attribution: "Tetsu Kasuya",
    sourceUrl: "https://acupofstories.com/brew/v60/4-6-method",
    brewMethod: "v60",
    isIced: false,
    doseG: 20,
    waterG: 300,
    iceG: null,
    waterTempC: 92,
    grindSetting: "굵게",
    targetCupMl: 260,
    steps: [
      { title: "1차 (40%)", targetWaterG: 50, durationS: 45, instruction: "50g 푸어." },
      { title: "2차 (40%)", targetWaterG: 120, durationS: 90, instruction: "0:45에 70g 추가. 첫 40%가 단맛/산미를 조절." },
      { title: "3차 (60%)", targetWaterG: 180, durationS: 130, instruction: "1:30에 60g 추가." },
      { title: "4차", targetWaterG: 240, durationS: 160, instruction: "2:10에 60g 추가." },
      { title: "5차", targetWaterG: 300, durationS: 210, instruction: "2:40에 60g 추가. 3:30에 드리퍼를 제거." },
    ],
  },
  {
    seedKey: "hot-hedrick-double-bloom",
    name: "Hedrick 더블 블룸",
    attribution: "Lance Hedrick",
    sourceUrl: "https://acupofstories.com/brew/v60/hedrick",
    brewMethod: "v60",
    isIced: false,
    doseG: 15,
    waterG: 225,
    iceG: null,
    waterTempC: 93,
    grindSetting: "2:00-2:30에 끝나는 분쇄",
    targetCupMl: 200,
    steps: [
      { title: "블룸 1", targetWaterG: 45, durationS: 30, instruction: "45g을 천천히 붓는다. 스월 불필요." },
      { title: "블룸 2", targetWaterG: 90, durationS: 60, instruction: "0:30에 45g 추가해 90g. 가스 배출을 한 번 더." },
      { title: "메인 푸어", targetWaterG: 225, durationS: 150, instruction: "1:00에 중앙 작은 원으로 빠르게 225g까지(약 12초). 드레인 2:00-2:30." },
    ],
  },
  {
    seedKey: "iced-hoffmann-v60",
    name: "Hoffmann 아이스 V60",
    attribution: "James Hoffmann",
    sourceUrl: "https://gota.cafe/en/recipes/v60-02/v60-hoffmann-iced",
    brewMethod: "v60",
    isIced: true,
    doseG: 25,
    waterG: 415,
    iceG: 165,
    waterTempC: 100,
    grindSetting: "중간-중세 (핫보다 곱게)",
    targetCupMl: 365,
    steps: [
      { title: "블룸", targetWaterG: 50, durationS: 45, instruction: "얼음을 서버에 두고 50g을 나선으로 붓는다." },
      { title: "1차 푸어", targetWaterG: 150, durationS: 65, instruction: "0:45에 150g까지." },
      { title: "2차 푸어", targetWaterG: 250, durationS: 165, instruction: "1:30에 250g까지. 2:45 완료 후 서버를 스월해 냉각." },
    ],
  },
  {
    seedKey: "iced-counter-culture-flash",
    name: "Counter Culture 플래시 브루",
    attribution: "Counter Culture Coffee",
    sourceUrl: "https://acupofstories.com/brew/iced-pour-over/counter-culture",
    brewMethod: "v60",
    isIced: true,
    doseG: 30,
    waterG: 500,
    iceG: 165,
    waterTempC: 93,
    grindSetting: "중간-중세 (식탁 소금)",
    targetCupMl: 420,
    steps: [
      { title: "블룸", targetWaterG: 30, durationS: 30, instruction: "서버에 얼음 165g을 두고 30g 블룸." },
      { title: "1차 푸어", targetWaterG: 100, durationS: 60, instruction: "0:30에 100g까지." },
      { title: "2차 푸어", targetWaterG: 200, durationS: 90, instruction: "1:00에 200g까지." },
      { title: "이어서", targetWaterG: 335, durationS: 180, instruction: "30초마다(또는 1cm 내려갈 때마다) 335g까지. 총 약 3분." },
    ],
  },
  {
    seedKey: "iced-classic-japanese",
    name: "클래식 아이스 푸어오버",
    attribution: "일반 일본식 아이스 푸어오버 기법",
    sourceUrl: "https://acupofstories.com/brew/iced-pour-over",
    brewMethod: "v60",
    isIced: true,
    doseG: 20,
    waterG: 300,
    iceG: 120,
    waterTempC: 94,
    grindSetting: "중간-중세",
    targetCupMl: 260,
    steps: [
      { title: "블룸", targetWaterG: 40, durationS: 35, instruction: "서버에 얼음 120g을 두고 40g 블룸 30-40초." },
      { title: "1차 푸어", targetWaterG: 120, durationS: 60, instruction: "1:00에 120g까지." },
      { title: "2차 푸어", targetWaterG: 180, durationS: 90, instruction: "1:30에 180g까지. 2:15-2:45 드레인, 서버 스월." },
    ],
  },
];
