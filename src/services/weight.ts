export function validWeight(raw: string) {
  return raw === "" || (/^(?:\d+\.?\d*|\.\d+)$/.test(raw) &&
    Number.isFinite(Number(raw)) && Number(raw) > 0);
}

export function weightRange(raw: string) {
  if (!raw || !validWeight(raw)) return null;
  const tick = Math.round(Number(raw) * 10);
  if (tick < 1 || !Number.isSafeInteger(tick + 20)) return null;
  return { min: Math.max(1, tick - 20) / 10, max: (tick + 20) / 10 };
}
