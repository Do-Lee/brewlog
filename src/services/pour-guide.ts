import { type BrewMethod, type RecipeStep } from "../models/types";
import { advance, reading, type Clock } from "./capture-service";

export const supportsPour = (method: BrewMethod) =>
  ["v60", "kalita", "chemex", "origami", "switch"].includes(method);

type Stage = Pick<
  RecipeStep,
  "targetWaterG" | "durationS" | "pourPattern" | "pourSeconds"
>;

export function pourPlan(
  seed: string | null | undefined,
  steps: Stage[],
  index: number,
) {
  const step = steps[index];
  const start = index === 0 ? 0 : steps[index - 1]?.targetWaterG;
  if (
    !step ||
    start == null ||
    step.targetWaterG == null ||
    !step.durationS ||
    step.targetWaterG < start ||
    step.pourPattern === "off"
  )
    return null;
  const amount = step.targetWaterG - start;
  const limit = step.durationS;
  const hoff = seed === "hot-hoffmann-v60";
  const hedrick = seed === "hot-hedrick-double-bloom";
  if (!amount && !start) return null;
  const pattern = !amount
    ? "drain"
    : (step.pourPattern ??
      (hedrick && index === 2
        ? "circle"
        : index === 0 || (hoff && index === 1)
          ? "spiral"
          : "circle"));
  const full = hoff && (index === 1 || index === 2);
  const seconds = amount
    ? Math.min(
        limit,
        step.pourSeconds ??
          (full ? limit : hedrick && index === 2 ? 12 : Math.ceil(amount / 5)),
      )
    : 0;
  const swirl = hoff && index === 0;
  return {
    pattern,
    start,
    end: step.targetWaterG,
    seconds,
    limit,
    swirl,
    rate: seconds ? amount / seconds : 0,
    example: !step.pourPattern || !step.pourSeconds,
  } as const;
}
export type Plan = NonNullable<ReturnType<typeof pourPlan>>;
export function pourFrame(plan: Plan, elapsed: number) {
  const progress = plan.seconds
    ? Math.min(1, Math.max(0, elapsed / plan.seconds))
    : 1;
  const phase: Plan["pattern"] | "swirl" =
    progress < 1
      ? plan.pattern
      : plan.swirl && elapsed < Math.min(plan.limit, plan.seconds + 3)
        ? "swirl"
        : "drain";
  const swirlEnd = plan.swirl
    ? Math.min(plan.limit, plan.seconds + 3)
    : plan.seconds;
  const actionEnd =
    phase === "drain"
      ? plan.limit
      : phase === "swirl"
        ? swirlEnd
        : plan.seconds;
  const actionStart =
    phase === "drain" ? swirlEnd : phase === "swirl" ? plan.seconds : 0;
  const actionLeft = Math.max(0, Math.round((actionEnd - elapsed) * 1000));
  const actionLength = (actionEnd - actionStart) * 1000;
  return {
    actionLeft,
    actionProgress: actionLength ? 1 - actionLeft / actionLength : 1,
    progress,
    phase,
    target: plan.start + (plan.end - plan.start) * progress,
  };
}
export function bedPoint(pattern: Plan["pattern"], fraction: number) {
  const angle =
    fraction * Math.PI * (pattern === "spiral" ? 5 : 2) - Math.PI / 2;
  const r =
    pattern === "spiral" ? 0.78 * fraction : pattern === "circle" ? 0.47 : 0;
  return [Math.cos(angle) * r, Math.sin(angle) * r] as const;
}

export function catchUp(clock: Clock, now: number) {
  let c = clock;
  while (c.since !== null && !c.done) {
    const state = reading(c, now);
    if (!state.expired) break;
    const boundary = c.since + state.limit - c.spent;
    const next = advance(c, boundary);
    c = next.done ? next : { ...next, since: boundary };
  }
  return c;
}
