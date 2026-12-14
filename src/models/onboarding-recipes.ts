import { translate, type Locale, type MessageKey } from "../i18n";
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

export function starterRecipes(locale: Locale): OnboardingRecipeSeed[] {
  const t = (key: MessageKey) => translate(locale, key);
  return [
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
      grindSetting: t("starter.medium-to-medium-fine"),
      targetCupMl: 450,
      steps: [
        { title: t("timer.bloom"), targetWaterG: 60, durationS: 45, instruction: t("starter.pour-to-60-g-and-swirl-to") },
        { title: t("timer.first-pour"), targetWaterG: 300, durationS: 75, instruction: t("starter.reach-300-g-by-1-15-moving") },
        { title: t("timer.second-pour"), targetWaterG: 500, durationS: 105, instruction: t("starter.reach-500-g-by-1-45") },
        { title: t("starter.finish"), targetWaterG: 500, durationS: 210, instruction: t("starter.stir-once-in-each-direction-swirl-and") },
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
      grindSetting: t("starter.coarse"),
      targetCupMl: 260,
      steps: [
        { title: t("starter.pour-1-40"), targetWaterG: 50, durationS: 45, instruction: t("starter.pour-50-g") },
        { title: t("starter.pour-2-40"), targetWaterG: 120, durationS: 90, instruction: t("starter.add-70-g-at-0-45-the") },
        { title: t("starter.pour-3-60"), targetWaterG: 180, durationS: 130, instruction: t("starter.add-60-g-at-1-30") },
        { title: t("starter.pour-4"), targetWaterG: 240, durationS: 160, instruction: t("starter.add-60-g-at-2-10") },
        { title: t("starter.pour-5"), targetWaterG: 300, durationS: 210, instruction: t("starter.add-60-g-at-2-40-remove") },
      ],
    },
    {
      seedKey: "hot-hedrick-double-bloom",
      name: t("starter.hedrick-double-bloom"),
      attribution: "Lance Hedrick",
      sourceUrl: "https://acupofstories.com/brew/v60/hedrick",
      brewMethod: "v60",
      isIced: false,
      doseG: 15,
      waterG: 225,
      iceG: null,
      waterTempC: 93,
      grindSetting: t("starter.grind-for-a-2-00-2-30"),
      targetCupMl: 200,
      steps: [
        { title: t("starter.bloom-1"), targetWaterG: 45, durationS: 30, instruction: t("starter.pour-45-g-slowly-no-swirl-needed") },
        { title: t("starter.bloom-2"), targetWaterG: 90, durationS: 60, instruction: t("starter.add-45-g-at-0-30-to") },
        { title: t("starter.main-pour"), targetWaterG: 225, durationS: 150, instruction: t("starter.at-1-00-pour-in-small-circles") },
      ],
    },
    {
      seedKey: "iced-hoffmann-v60",
      name: t("starter.hoffmann-iced-v60"),
      attribution: "James Hoffmann",
      sourceUrl: "https://gota.cafe/en/recipes/v60-02/v60-hoffmann-iced",
      brewMethod: "v60",
      isIced: true,
      doseG: 25,
      waterG: 415,
      iceG: 165,
      waterTempC: 100,
      grindSetting: t("starter.medium-to-medium-fine-finer-than-hot"),
      targetCupMl: 365,
      steps: [
        { title: t("timer.bloom"), targetWaterG: 50, durationS: 45, instruction: t("starter.put-ice-in-the-server-and-pour") },
        { title: t("timer.first-pour"), targetWaterG: 150, durationS: 65, instruction: t("starter.reach-150-g-at-0-45") },
        { title: t("timer.second-pour"), targetWaterG: 250, durationS: 165, instruction: t("starter.reach-250-g-at-1-30-swirl") },
      ],
    },
    {
      seedKey: "iced-counter-culture-flash",
      name: t("starter.counter-culture-flash-brew"),
      attribution: "Counter Culture Coffee",
      sourceUrl: "https://acupofstories.com/brew/iced-pour-over/counter-culture",
      brewMethod: "v60",
      isIced: true,
      doseG: 30,
      waterG: 500,
      iceG: 165,
      waterTempC: 93,
      grindSetting: t("starter.medium-to-medium-fine-table-salt"),
      targetCupMl: 420,
      steps: [
        { title: t("timer.bloom"), targetWaterG: 30, durationS: 30, instruction: t("starter.put-165-g-of-ice-in-the") },
        { title: t("timer.first-pour"), targetWaterG: 100, durationS: 60, instruction: t("starter.reach-100-g-at-0-30") },
        { title: t("timer.second-pour"), targetWaterG: 200, durationS: 90, instruction: t("starter.reach-200-g-at-1-00") },
        { title: t("starter.continue"), targetWaterG: 335, durationS: 180, instruction: t("starter.pour-every-30-seconds-or-after-a") },
      ],
    },
    {
      seedKey: "iced-classic-japanese",
      name: t("starter.classic-iced-pour-over"),
      attribution: t("starter.japanese-iced-pour-over-method"),
      sourceUrl: "https://acupofstories.com/brew/iced-pour-over",
      brewMethod: "v60",
      isIced: true,
      doseG: 20,
      waterG: 300,
      iceG: 120,
      waterTempC: 94,
      grindSetting: t("starter.medium-to-medium-fine"),
      targetCupMl: 260,
      steps: [
        { title: t("timer.bloom"), targetWaterG: 40, durationS: 35, instruction: t("starter.put-120-g-of-ice-in-the") },
        { title: t("timer.first-pour"), targetWaterG: 120, durationS: 60, instruction: t("starter.reach-120-g-at-1-00") },
        { title: t("timer.second-pour"), targetWaterG: 180, durationS: 90, instruction: t("starter.reach-180-g-at-1-30-drain") },
      ],
    },
  ];
}

export const onboardingRecipes = starterRecipes("ko");
