import { t } from "../../i18n";
import type { ComponentProps } from "react";
import * as TogglePrimitive from "@radix-ui/react-toggle";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";

export function Toggle({ className, ...props }: ComponentProps<typeof TogglePrimitive.Root>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={["brew-toggle", className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

interface StarRatingProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function StarRating({label, value, onChange}: StarRatingProps) {
  const selected = ["1","2","3","4","5"].includes(value) ? Number(value) : 0;
  return (
    <HStack role="group" aria-label={label} wrap="wrap" gap={2} className="star-rating">
      <Text>{label}</Text>
      <HStack gap={0} className="star-row">
        {[1,2,3,4,5].map(score => (
          <Toggle
            key={score}
            className="rating-star"
            aria-label={t("rating.stars",score)}
            pressed={selected === score}
            data-filled={score <= selected}
            onPressedChange={pressed => onChange(pressed ? String(score) : "")}
          >
            <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round"
              fill={score <= selected ? "currentColor" : "none"} aria-hidden="true" focusable="false">
              <path d="M12 2.4 15 8.55 21.8 9.55 16.9 14.35 18.05 21.1 12 17.92 5.95 21.1 7.1 14.35 2.2 9.55 9 8.55Z" />
            </svg>
          </Toggle>
        ))}
      </HStack>
    </HStack>
  );
}
