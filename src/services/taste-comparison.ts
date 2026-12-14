import type { tasteHistory } from "./taste-service";

export function comparisonTasting(
  history: ReturnType<typeof tasteHistory>,
  logId: string | undefined,
  selectedId: string | null,
) {
  const options = history.ordered.filter(row => row.brewLogId === logId);
  const selected = options.find(row => row.id === selectedId) ?? options[0];
  const flavors = selected ? history.notesByTasting.get(selected.id) ?? [] : [];
  return { options, selected, flavors };
}

type Value = number | string | null | undefined;

export function comparisonRow(label: string, a: Value, b: Value, unit = "") {
  const format = (value: Value) => value == null ? "—" : value + unit;
  const comparable = a != null && b != null;
  const difference = typeof a === "number" && typeof b === "number" && a !== b
    ? Number((b - a).toPrecision(12)) : null;
  return {
    delta: difference == null ? null : (difference > 0 ? "+" : "") + difference + unit,
    label, a: format(a), b: format(b),
    empty: a == null && b == null,
    comparable,
    changed: comparable && a !== b,
  };
}
