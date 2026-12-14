import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useState } from "react";
import { t } from "../i18n";
import { intensityKeys, type IntensityValues } from "../services/taste-service";
import { FlavorPicker, FlavorSummary, flavorLabel, type FlavorSelection } from "./FlavorPicker";
import { Toggle } from "./ui/toggle";

type Attribute = typeof intensityKeys[number];

const scales = {
  strength: ["taste.veryWeak", "taste.weak", "taste.moderate", "taste.strong", "taste.veryStrong"],
  body: ["taste.veryLight", "taste.light", "taste.moderate", "taste.full", "taste.veryFull"],
  aftertaste: ["taste.veryShort", "taste.short", "taste.moderate", "taste.long", "taste.veryLong"],
} as const;

function scale(key: Attribute) {
  return scales[key === "body" || key === "aftertaste" ? key : "strength"];
}

interface IntensityProps {
  value: IntensityValues;
  onChange: (next: IntensityValues) => void;
  standalone?: boolean;
}

export function IntensityPicker({ value, onChange, standalone }: IntensityProps) {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const extra = intensityKeys.slice(4);

  function summary(keys: readonly Attribute[]) {
    const selected = keys.flatMap(key => {
      const meaning = scale(key)[Number(value[key]) - 1];
      return meaning ? [t(`tasting.${key}`) + " " + t(meaning)] : [];
    });
    return selected.length > 0 && <Text type="supporting">{selected.join(" · ")}</Text>;
  }

  function row(key: Attribute) {
    const label = t(`tasting.${key}`);
    const levels = scale(key);
    const meaning = levels[Number(value[key]) - 1];
    return (
      <HStack key={key} role="group" aria-label={label} wrap="wrap" gap={1} vAlign="center" hAlign="between">
        <HStack gap={2} vAlign="center" wrap="wrap" className="intensity-label">
          <Text type="label">{label}</Text>
          {meaning && <Text type="supporting">{t(meaning)}</Text>}
        </HStack>
        <HStack className="intensity-row" gap={1}>
          {levels.map((level, index) => {
            const score = String(index + 1);
            return (
              <Toggle key={level} pressed={value[key] === score}
                aria-label={t("taste.level", label, score, t(level))}
                onPressedChange={pressed => onChange({ ...value, [key]: pressed ? score : "" })}>
                {score}
              </Toggle>
            );
          })}
        </HStack>
      </HStack>
    );
  }

  return (
    <VStack gap={1}>
      <Collapsible trigger={t(standalone ? "v2.scores" : "taste.intensity")} isOpen={open} onOpenChange={setOpen}>
        <VStack gap={2}>
          {intensityKeys.slice(0, 4).map(row)}
          <Collapsible trigger={t("taste.more")} isOpen={more} onOpenChange={setMore}>
            <VStack gap={2}>{extra.map(row)}</VStack>
          </Collapsible>
          {!more && summary(extra)}
        </VStack>
      </Collapsible>
      {!open && summary(intensityKeys)}
    </VStack>
  );
}

interface FlavorProps {
  value: FlavorSelection;
  onChange: (next: FlavorSelection) => void;
  recent: Array<{ categoryKey: string; detailKey: string }>;
  standalone?: boolean;
}

export function QuickFlavors({ value, onChange, recent, standalone }: FlavorProps) {
  const [open, setOpen] = useState(false);
  const picker = <FlavorPicker selected={value} onChange={onChange} />;
  return (
    <VStack gap={1}>
      {recent.length > 0 && (
        <VStack gap={1} role="group" aria-label={t("review.recent")}>
          <Text type="supporting" color="secondary">{t("review.recent")}</Text>
          <HStack wrap="wrap" gap={1}>
            {recent.map(({ categoryKey, detailKey }) => {
              const current = value[categoryKey] ?? [];
              return (
                <Toggle key={categoryKey + "/" + detailKey} pressed={current.includes(detailKey)}
                  onPressedChange={pressed => onChange({
                    ...value,
                    [categoryKey]: pressed ? [...current, detailKey] : current.filter(key => key !== detailKey),
                  })}>
                  {flavorLabel(categoryKey, detailKey)}
                </Toggle>
              );
            })}
          </HStack>
        </VStack>
      )}
      {standalone ? picker : (
        <Collapsible trigger={t("taste.flavors")} isOpen={open} onOpenChange={setOpen}>
          {open && picker}
        </Collapsible>
      )}
      {!standalone && !open && Object.values(value).some(keys => keys.length > 0) && (
        <FlavorSummary selected={value} onChange={onChange} />
      )}
    </VStack>
  );
}
