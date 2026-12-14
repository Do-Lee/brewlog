import { useState, useEffect } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Selector } from "@astryxdesign/core/Selector";
import { t } from "../../i18n";
import { pourPlan, pourFrame } from "../../services/pour-guide";
import type { Recipe, RecipeStep } from "../../models/types";
import { CoffeeBed } from "./CoffeeBed";

export function useReduced() {
  const [reduced, set] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => set(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function Preview({
  recipe,
  steps,
}: {
  recipe: Recipe;
  steps: RecipeStep[];
}) {
  const [index, pick] = useState(0);
  const [elapsed, set] = useState(0);
  const [playing, play] = useState(false);
  const [offset, seek] = useState(0);
  const [top, view] = useState(false);
  const reduced = useReduced();
  const plan = pourPlan(recipe.seedKey, steps, index);
  const duration = steps[index]?.durationS ?? 0;
  useEffect(() => {
    if (!playing) return;
    const start = Date.now() - offset * 1000;
    const timer = setInterval(() => {
      const value = (Date.now() - start) / 1000;
      if (value >= duration) {
        if (index + 1 < steps.length) {
          pick(index + 1);
          set(0);
          seek(0);
        } else {
          play(false);
          set(duration);
        }
      } else set(value);
    }, 40);
    return () => clearInterval(timer);
  }, [playing, index, duration, steps.length, offset]);
  const frame = plan && pourFrame(plan, elapsed);
  return (
    <VStack gap={2} hAlign="center">
      <Selector
        label={t("recipes.steps")}
        value={String(index)}
        options={steps.map((step, i) => ({
          value: String(i),
          label: i + 1 + ". " + (step.title ?? t("recipes.steps")),
        }))}
        onChange={(value) => {
          play(false);
          pick(Number(value));
          set(0);
        }}
      />
      {plan && frame ? (
        <>
          <CoffeeBed
            plan={plan}
            elapsed={elapsed}
            top={top}
            v60={recipe.brewMethod === "v60"}
            flat={recipe.brewMethod === "kalita"}
            reduced={reduced}
            running={playing}
          />
          <Text>
            {t(`pour.${frame.phase}`)} ·{" "}
            {t("pour.target", Math.round(frame.target))}
          </Text>
          <Text>
            {t("pour.info", plan.seconds, plan.limit - plan.seconds)}
            {plan.rate > 0 && " · " + Number(plan.rate.toFixed(1)) + " g/s"}
          </Text>
          <Button
            label={t(top ? "pour.tilt" : "pour.view")}
            onClick={() => view(!top)}
          />
        </>
      ) : (
        <Text>{steps[index]?.instruction ?? t("pour.off")}</Text>
      )}
      <Button
        label={t(
          playing
            ? "timer.pause"
            : elapsed >= duration
              ? "pour.replay"
              : elapsed
                ? "timer.resume"
                : "pour.play",
        )}
        onClick={() => {
          if (!playing) {
            if (elapsed >= duration) {
              pick(0);
              seek(0);
              set(0);
            } else seek(elapsed);
          }
          play(!playing);
        }}
      />
      <Text type="supporting">
        {t("guide.static")} {t("pour.hint")}
      </Text>
    </VStack>
  );
}

export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let disposed = false;
    let lock: WakeLockSentinel | undefined;
    async function acquire() {
      if (document.hidden || (lock && !lock.released)) return;
      try {
        const token = await navigator.wakeLock.request("screen");
        if (disposed) await token.release();
        else lock = token;
      } catch {
        return;
      }
    }
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}
