import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

import {
  flavorCategories,
  findFlavorCategory,
  findFlavorDetail,
} from "../models/flavor-catalog";

export type FlavorSelection = Record<string, string[]>;

interface FlavorPickerProps {
  selected: FlavorSelection;
  onChange: (next: FlavorSelection) => void;
}

export function flavorLabel(categoryKey: string, detailKey: string): string {
  const category = findFlavorCategory(categoryKey);
  const detail = findFlavorDetail(categoryKey, detailKey);
  return `${category?.ko ?? categoryKey} · ${detail?.ko ?? detailKey}`;
}

export function flavorHex(categoryKey: string): string | undefined {
  return findFlavorCategory(categoryKey)?.hex;
}

/**
 * Two-step flavor selection (DESIGN.md Flavor Selection Contract):
 * color-coded category cards open one at a time to reveal detail chips.
 * Category name and selected count are always text; color is only a cue.
 * The summary lists chosen flavors as removable chips in catalog order,
 * which is the order callers persist.
 */
export function FlavorPicker({ selected, onChange }: FlavorPickerProps) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const bodyRefs = useRef(new Map<string, HTMLDivElement>());

  const selectedCount = Object.values(selected).reduce(
    (total, keys) => total + keys.length,
    0,
  );

  // Disclosure contract: move focus into the expanded card's chips.
  useEffect(() => {
    if (!openKey) return;
    bodyRefs.current.get(openKey)?.querySelector<HTMLElement>("label")?.focus();
  }, [openKey]);

  function toggle(categoryKey: string, detailKey: string) {
    const current = selected[categoryKey] ?? [];
    const nextKeys = current.includes(detailKey)
      ? current.filter((key) => key !== detailKey)
      : [...current, detailKey];
    onChange({ ...selected, [categoryKey]: nextKeys });
  }

  function remove(categoryKey: string, detailKey: string) {
    toggle(categoryKey, detailKey);
  }

  return (
    <VStack gap={2}>
      <Grid columns={{ minWidth: 150, max: 4 }}>
        {flavorCategories.map((category) => {
          const isOpen = openKey === category.key;
          const count = selected[category.key]?.length ?? 0;
          const bodyId = `flavor-body-${category.key}`;
          return (
            <div
              key={category.key}
              className="flavor-card"
              style={{ "--flavor-color": category.hex } as CSSProperties}
            >
              <button
                type="button"
                className="flavor-card__header"
                aria-expanded={isOpen}
                aria-controls={bodyId}
                onClick={() => setOpenKey(isOpen ? null : category.key)}
              >
                <span className="flavor-card__dot" aria-hidden="true" />
                <span className="flavor-card__name">{category.ko}</span>
                <Text type="supporting" color="secondary" as="span">
                  선택 {count}
                </Text>
              </button>
              {isOpen ? (
                <div
                  id={bodyId}
                  className="flavor-card__body"
                  ref={(el) => {
                    if (el) bodyRefs.current.set(category.key, el);
                  }}
                >
                  {category.details.map((detail) => (
                    <label
                      key={detail.key}
                      className="flavor-chip"
                      tabIndex={-1}
                    >
                      <input
                        type="checkbox"
                        checked={
                          selected[category.key]?.includes(detail.key) ?? false
                        }
                        onChange={() => toggle(category.key, detail.key)}
                      />
                      {detail.ko}
                    </label>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </Grid>

      <Text type="supporting" color="secondary">
        선택 요약 {selectedCount}개
      </Text>
      {selectedCount > 0 ? (
        <div className="flavor-summary">
          {flavorCategories.flatMap((category) =>
            (selected[category.key] ?? []).map((detailKey) => (
              <span
                key={`${category.key}-${detailKey}`}
                className="flavor-chip flavor-chip--selected"
                style={{ "--flavor-color": category.hex } as CSSProperties}
              >
                {flavorLabel(category.key, detailKey)}
                <button
                  type="button"
                  className="flavor-chip__remove"
                  aria-label={`${flavorLabel(category.key, detailKey)} 제거`}
                  onClick={() => remove(category.key, detailKey)}
                >
                  ×
                </button>
              </span>
            )),
          )}
        </div>
      ) : null}
      <div>
        <button
          type="button"
          className="flavor-clear"
          disabled={selectedCount === 0}
          onClick={() => onChange({})}
        >
          전체 해제
        </button>
      </div>
    </VStack>
  );
}
