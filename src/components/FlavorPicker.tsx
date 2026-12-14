import { HStack } from "@astryxdesign/core/HStack";
import { getLocale, t } from "../i18n";
import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Button } from "@astryxdesign/core/Button";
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
  return `${category?.[getLocale()] ?? categoryKey} · ${detail?.[getLocale()] ?? detailKey}`;
}

export function flavorHex(categoryKey: string): string | undefined {
  return findFlavorCategory(categoryKey)?.hex;
}

// A single arc per category keeps labels horizontal and hit areas aligned.
const sector = (2 * Math.PI) / flavorCategories.length;
function point(angle: number, radius: number) {
  return [160 + radius * Math.sin(angle), 160 - radius * Math.cos(angle)];
}
function wedge(angle: number, inner: number) {
  const left = angle - sector / 2,
    right = angle + sector / 2;
  return `M${point(left, inner)} L${point(left, 150)} A150 150 0 0 1 ${point(right, 150)} L${point(right, inner)} A${inner} ${inner} 0 0 0 ${point(left, inner)} Z`;
}

export function FlavorPicker({ selected, onChange }: FlavorPickerProps) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const picker = useRef<HTMLElement>(null);
  const panelId = useId();
  const [list, setList] = useState(false);
  const [compact, setCompact] = useState(false);
  const cards = list || compact;
  const active = flavorCategories.find((c) => c.key === openKey);
  const locale = getLocale();

  useEffect(() => {
    const host = picker.current;
    if (!host) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width)
        setCompact(
          width <
            17 *
              parseFloat(getComputedStyle(document.documentElement).fontSize),
        );
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const selectedCount = Object.values(selected).reduce(
    (total, keys) => total + keys.length,
    0,
  );

  const keyboardSelection = useRef(false);
  useEffect(() => {
    if (!openKey) return;
    if (keyboardSelection.current) panel.current
      ?.querySelector<HTMLInputElement>("input")
      ?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest" });
  }, [openKey, cards]);

  const details = active && (
    <VStack
      key={active.key}
      gap={2}
      id={panelId}
      ref={panel}
      role="group"
      aria-label={active[locale]}
      className="flavor-card__body"
      style={{ "--flavor-color": active.hex } as CSSProperties}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          picker.current
            ?.querySelector<HTMLElement>('[aria-expanded="true"]')
            ?.focus();
          setOpenKey(null);
        }
      }}
    >
      {!cards && <Text>{active[locale]}</Text>}
      <HStack wrap="wrap" gap={2}>
        {active.details.map((detail) => (
          <label key={detail.key} className="flavor-chip">
            <input
              type="checkbox"
              checked={selected[active.key]?.includes(detail.key) ?? false}
              onChange={() => toggle(active.key, detail.key)}
            />
            {detail[locale]}
          </label>
        ))}
      </HStack>
    </VStack>
  );

  function toggle(categoryKey: string, detailKey: string) {
    const current = selected[categoryKey] ?? [];
    const nextKeys = current.includes(detailKey)
      ? current.filter((key) => key !== detailKey)
      : [...current, detailKey];
    onChange({ ...selected, [categoryKey]: nextKeys });
  }

  return (
    <VStack gap={2} ref={picker}>
      {!compact && (
        <HStack>
          <Button
            variant="ghost"
            label={t(cards ? "controls.wheel" : "controls.list")}
            onClick={() => setList(!list)}
          />
        </HStack>
      )}
      {!cards ? (
        <>
          <svg
            viewBox="0 0 320 320"
            className="flavor-wheel"
            role="group"
            aria-label={t("controls.wheel")}
          >
            {flavorCategories.map((category, index) => {
              const angle = index * sector;
              const [x, y] = point(angle, 110);
              const [cx, cy] = point(angle, 77);
              const count = selected[category.key]?.length ?? 0;
              const expanded = openKey === category.key;
              const lines = category[locale].split(/·| \/ /);
              const press = () => setOpenKey(expanded ? null : category.key);
              return (
                <g
                  key={category.key}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    lines.join("") +
                    (count ? "✓" + count : "") +
                    " · " +
                    t("controls.selected") +
                    " " +
                    count
                  }
                  aria-expanded={expanded}
                  aria-controls={expanded ? panelId : undefined}
                  className="flavor-sector"
                  style={
                    {
                      "--flavor-color": category.hex,
                      "--dx": Math.sin(angle) * 6 + "px",
                      "--dy": -Math.cos(angle) * 6 + "px",
                    } as CSSProperties
                  }
                  onClick={event => {
                    keyboardSelection.current = event.detail === 0;
                    press();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      keyboardSelection.current = true;
                      if (!e.repeat) press();
                    }
                  }}
                >
                  <path d={wedge(angle, 61)} className="flavor-slice" />
                  <path d={wedge(angle, 139)} className="flavor-rim" />
                  {lines.map((line, i) => (
                    <text
                      aria-hidden="true"
                      key={line}
                      x={x}
                      y={y + (i - (lines.length - 1) / 2) * 16}
                      fontSize={line.length > 7 ? 12 : 14}
                    >
                      {line}
                    </text>
                  ))}
                  {!!count && (
                    <text aria-hidden="true" x={cx} y={cy} fontSize={12}>
                      ✓{count}
                    </text>
                  )}
                </g>
              );
            })}
            <text x={160} y={149} fontSize={14}>
              {active?.[locale].split(/·| \/ /)[0] ?? t("controls.selected")}
            </text>
            <text x={160} y={175} fontSize={23}>
              {active ? (selected[active.key]?.length ?? 0) : selectedCount}
            </text>
          </svg>
          {details}
        </>
      ) : (
        <Grid columns={{ minWidth: 150, max: 4 }}>
          {flavorCategories.map((category) => {
            const isOpen = openKey === category.key;
            const count = selected[category.key]?.length ?? 0;

            return (
              <VStack
                gap={0}
                key={category.key}
                className="flavor-card"
                style={{ "--flavor-color": category.hex } as CSSProperties}
              >
                <button
                  type="button"
                  className="flavor-card__header"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? panelId : undefined}
                  onClick={event => {
                    keyboardSelection.current = event.detail === 0;
                    setOpenKey(isOpen ? null : category.key);
                  }}
                >
                  <Text
                    as="span"
                    className="flavor-card__dot"
                    aria-hidden="true"
                  >
                    {""}
                  </Text>
                  <Text as="span" className="flavor-card__name">
                    {category[getLocale()]}
                  </Text>
                  <Text type="supporting" color="secondary" as="span">
                    {t("controls.selected")} {count}
                  </Text>
                </button>
                {isOpen && details}
              </VStack>
            );
          })}
        </Grid>
      )}

      <FlavorSummary selected={selected} onChange={onChange} />
    </VStack>
  );
}

export function FlavorSummary({ selected, onChange }: FlavorPickerProps) {
  const selectedCount = Object.values(selected).reduce(
    (total, keys) => total + keys.length,
    0,
  );

  return (
    <>
      <Text role="status" type="supporting" color="secondary">
        {t("controls.summary", selectedCount)}
      </Text>
      {selectedCount > 0 ? (
        <HStack wrap="wrap" gap={2} className="flavor-summary">
          {flavorCategories.flatMap((category) =>
            (selected[category.key] ?? []).map((detailKey) => (
              <HStack
                as="span"
                key={`${category.key}-${detailKey}`}
                className="flavor-chip flavor-chip--selected"
                style={{ "--flavor-color": category.hex } as CSSProperties}
              >
                {flavorLabel(category.key, detailKey)}
                <button
                  type="button"
                  className="flavor-chip__remove"
                  aria-label={t(
                    "controls.remove-0",
                    flavorLabel(category.key, detailKey),
                  )}
                  onClick={() => onChange({
                    ...selected,
                    [category.key]: selected[category.key].filter(key => key !== detailKey),
                  })}
                >
                  ×
                </button>
              </HStack>
            )),
          )}
        </HStack>
      ) : null}
      {selectedCount > 0 && <HStack>
        <button
          type="button"
          className="flavor-clear"
          onClick={() => onChange({})}
        >
          {t("controls.clear-all")}
        </button>
      </HStack>}
    </>
  );
}
