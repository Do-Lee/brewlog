import { hotWaterG } from "../../services/parameter-service";
import { RecipePin } from "../../components/RecipePin";
import { brewLink, portions, prepareBrew } from "../../services/brew-workflow";
import { beansRepo } from "../../data/repositories";
import { CoffeeBed } from "./CoffeeBed";
import { useWakeLock, useReduced } from "./Guide";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import {
  pourPlan,
  pourFrame,
  supportsPour,
  catchUp,
} from "../../services/pour-guide";
import { localeTag } from "../../i18n";
import { HStack } from "@astryxdesign/core/HStack";
import { displayRecipe, displayStep } from "../../services/recipe-display";
import { t } from "../../i18n";
import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  ensureOnboardingRecipes,
  recipesRepo,
  recipeStepsRepo,
} from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { formatDuration } from "../../services/timer-service";
import {
  advance,
  pourDelta,
  intervals,
  legacySteps,
  reading,
  type Clock,
} from "../../services/capture-service";
import { loadClock, saveClock } from "../../repositories/session";
import { saveTogether } from "../../data/repositories";
import { put } from "../../repositories/repository";

export function TimerScreen() {
  const [params] = useSearchParams();
  return <Timer key={params.toString()} requested={params.get("recipe")} bean={params.get("bean") ?? ""} />;
}
function Timer({ requested, bean }: { requested: string | null; bean: string }) {
  const navigate = useNavigate();
  const [c, set] = useState<Clock | null>(loadClock);
  const [notice, notify] = useState("");
  const [blocked, warn] = useState(false);
  const [audio, enableAudio] = useState<AudioContext | null>(null);
  const [hands, auto] = useState(false);
  const [voice, speak] = useState(false);
  const [top, view] = useState(false);
  const reduced = useReduced();
  const [, tick] = useState(0);
  const [choosing, choose] = useState(
    () => !!requested && !!c && (requested !== c.recipe.id || (!!bean && bean !== c.beanId)),
  );
  const { data, status } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    const [recipes, steps] = await Promise.all([
      recipesRepo.list(),
      recipeStepsRepo.list(),
    ]);
    const beans = await beansRepo.list();
    return { recipes, beans, steps: steps.sort((a, b) => a.stepOrder - b.stepOrder) };
  });
  const recipes = data?.recipes ?? [];
  const pick = (id: string | null, factor = 1, sourceBean = bean) => {
    const recipe = recipes.find((r) => r.id === id);
    return recipe
      ? prepareBrew(
          recipe,
          data!.steps.filter((v) => v.recipeId === id), sourceBean, factor,
        )
      : null;
  };
  const run = c ?? pick(requested ?? recipes[0]?.id);
  const since = c?.since ?? null;
  useEffect(() => {
    if (since == null) return;
    const refresh = () => {
      const at = Date.now();
      if (hands && c) {
        const next = catchUp(c, at);
        if (next !== c) {
          set(next);
          warn(!saveClock(next));
          return;
        }
      }
      tick(at);
    };
    const interval = setInterval(
      refresh,
      reduced || !c || !supportsPour(c.recipe.brewMethod) ? 200 : 33,
    );
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [since, c, hands, reduced]);
  const now = Date.now();
  const state = c && reading(c, now);
  useEffect(
    () => () => {
      void audio?.close();
    },
    [audio],
  );
  const guided = run && supportsPour(run.recipe.brewMethod) && !state?.done;
  const plan = guided
    ? pourPlan(
        run.recipe.seedKey,
        run.steps,
        run.index + (state?.expired ? 1 : 0),
      )
    : null;
  const seconds = state && !state.expired ? state.spent / 1000 : 0;
  const frame = plan && pourFrame(plan, seconds);
  const warning =
    since !== null &&
    !state?.expired &&
    frame &&
    frame.progress < 1 &&
    frame.actionLeft <= 3000 &&
    plan &&
    plan.seconds > 3;
  const signal = warning
    ? `warning-${c?.index}`
    : state?.done
      ? "end"
      : state?.expired
        ? "next"
        : c && `${c.index}-${frame?.phase ?? ""}`;
  useEffect(() => {
    if (signal?.startsWith("warning") && (frame?.actionLeft ?? 0) <= 2000)
      return;
    if (!audio || audio.state !== "running" || signal == null) return;
    const tone = audio.createOscillator(),
      volume = audio.createGain();
    const at = audio.currentTime;
    tone.frequency.value = signal.startsWith("warning")
      ? 440
      : signal === "end" || frame?.progress === 1
        ? 880
        : 660;
    volume.gain.setValueAtTime(0.08, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.25);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + 0.26);
  }, [audio, signal, frame?.progress === 1]);
  useWakeLock(since !== null && !state?.done);
  const cue =
    voice && c && state && (since !== null || c.done)
      ? state.done
        ? t("v2.complete")
        : state.expired
          ? [t("brew.startNext"), plan && t("review.next", plan.end)]
              .filter(Boolean)
              .join(". ")
          : [
              c.steps[c.index] &&
                displayStep(c.recipe, c.steps[c.index], c.steps).title,
              frame && t(`pour.${frame.phase}`),
              plan && frame?.progress !== 1 && t("v2.target", plan.end),
            ]
              .filter(Boolean)
              .join(". ")
      : null;
  useEffect(() => {
    if (!cue || !("speechSynthesis" in window)) return;
    const line = new SpeechSynthesisUtterance(cue);
    line.lang = localeTag();
    window.speechSynthesis.speak(line);
    return () => window.speechSynthesis.cancel();
  }, [cue, c?.index]);
  const commit = (v: Clock) => {
    set(v);
    warn(!saveClock(v));
  };
  const select = (id: string | null) => {
    const target = pick(id);
    if (!target) return;
    if (
      c &&
      !c.done &&
      (c.since !== null || c.spent || c.index) &&
      !window.confirm(t("v2.reset"))
    )
      return;
    commit(target);
    if (requested !== null && requested !== id)
      navigate(brewLink(target.recipe.id, bean), { replace: true });
    choose(false);
    notify("");
  };
  const selector = (
    <Selector
      isLabelHidden
      label={t("logs.recipes")}
      placeholder={t("common.choose")}
      options={recipes
        .map(displayRecipe)
        .map((r) => ({ value: r.id, label: r.name }))}
      value={run?.recipe.id ?? ""}
      onChange={select}
    />
  );
  const title = <Heading level={1}>{t("timer.brew-timer")}</Heading>;
  if (data && bean && !data.beans.some(b => b.id === bean && b.status === "active") && (!c || choosing))
    return <VStack gap={3}>{title}<Text role="alert">{t("next.missingBean")}</Text>
      <Button label={t("nav.beans")} onClick={() => navigate("/beans")} /></VStack>;
  if (!data || !run || choosing)
    return (
      <VStack gap={3}>
        {title}
        <Text>
          {status === "loading"
            ? t("common.loading")
            : choosing && pick(requested)
              ? t("v2.switch")
              : t("v2.missing")}
        </Text>
        {data && selector}
        {choosing && pick(requested) && (
          <Button
            label={displayRecipe(pick(requested)!.recipe).name}
            onClick={() => select(requested)}
          />
        )}
        {choosing && (
          <Button label={t("timer.resume")} onClick={() => choose(false)} />
        )}
      </VStack>
    );
  const { recipe, steps, index: stepIndex } = run;
  const { remaining, spent, duration, overtime, limit, expired, done } =
    reading(run, now);
  const finishing = done && run.since !== null;
  const isRunning = run.since !== null && !expired;
  const activeFrame = !expired && (isRunning || spent > 0) ? frame : null;
  const preparingPour = plan && plan.seconds > 0 && !activeFrame;
  const clockRemaining = activeFrame?.actionLeft ?? (done ? 0 : remaining);
  const actionLabel = t(
    !activeFrame
      ? "guide.stage"
      : activeFrame.phase === "drain"
        ? "guide.waiting"
        : activeFrame.phase === "swirl"
          ? "guide.swirling"
          : "guide.pouring",
  );
  const progress = activeFrame
    ? activeFrame.actionProgress
    : done
      ? 1
      : limit
        ? spent / limit
        : 0;
  const currentStep = steps.length
    ? displayStep(recipe, steps[stepIndex], steps)
    : null;
  const next = steps[stepIndex + 1];
  const extra = pourDelta(currentStep?.targetWaterG, next?.targetWaterG);
  const ready = !isRunning && !spent && !stepIndex && !done && !expired;
  const shown = stepIndex + (expired && next ? 1 : 0);
  const target = steps[shown]?.targetWaterG;
  const elapsedLabel = formatDuration(Math.floor(duration / 1000) * 1000);
  const legacy = legacySteps(recipe, steps);
  const hot = recipe.isIced && recipe.iceG != null ? hotWaterG(recipe.waterG, recipe.iceG) : null;
  const ingredients = [
    recipe.doseG && t("brew.coffee",recipe.doseG),
    recipe.isIced ? hot && t("next.hot",hot) : recipe.waterG && t("brew.water",recipe.waterG),
    recipe.isIced && recipe.iceG && t("next.ice",recipe.iceG),
    recipe.bypassG && t("next.bypass",recipe.bypassG),
  ].filter(Boolean).join(" · ");
  const toggle = () => {
    const at = Date.now();
    commit({
      ...run,
      spent: reading(run, at).spent,
      overtime: reading(run, at).overtime,
      since: isRunning ? null : at,
    });
  };
  const goNext = (start = false) => {
    const at = Date.now();
    const updated = advance(run, at);
    if (start && !updated.done) updated.since = at;
    commit(updated);
    notify(
      updated.done
        ? t("v2.complete")
        : t("timer.moved-to-0", displayStep(recipe, next).title),
    );
  };
  const open = () => {
    const at = Date.now();
    const snapshot = reading(run, at);
    commit({
      ...run,
      spent: snapshot.spent,
      overtime: snapshot.overtime,
      since: null,
      done: snapshot.done,
    });
    navigate(`/logs/new?recipe=${recipe.id}&timer=${run.id}`);
  };
  return (
    <VStack
      gap={3}
      hAlign="center"
      className={
        ready
          ? "digital-timer ready"
          : done
            ? "digital-timer finished"
            : "digital-timer focused"
      }
    >
      {title}
      <section className="timer-recipe">
        {ready ? selector : <Text>{displayRecipe(recipe).name}</Text>}
        {ready && !!recipe.waterG && !!recipe.doseG && !legacy && (
          <Selector isLabelHidden label={t("next.amount")} value={String(run.factor ?? 1)}
            options={portions.map(value => ({value:String(value),label:value+"×"}))}
            onChange={value => {
              const next = pick(recipe.id, Number(value), run.beanId);
              if (value && next) commit(next);
            }} />
        )}
      </section>
      {blocked && <Text role="alert">{t("v2.draftFail")}</Text>}
      {ready && run.beanId && <Text>{data.beans.find(b => b.id === run.beanId)?.name ?? t("next.missingBean")}</Text>}
      {ready && ingredients && <Text className="batch-ingredients">{ingredients}</Text>}
      {legacy && !run.index && !isRunning && !spent && (
        <Button
          label={t(
            "v2.legacy",
            legacy.reduce((n, x) => n + x.durationS, 0),
            legacy[legacy.length - 1].durationS,
          )}
          onClick={async () => {
            const fixed = steps.map((v, i) => ({
              ...v,
              durationS: intervals(legacy)[i].durationS,
            }));
            try {
              await saveTogether(fixed.map((v) => put("recipe_steps", v)));
              saveClock(null);
              window.location.reload();
            } catch {
              notify(t("log.failed"));
            }
          }}
        />
      )}
      {!done && (
        <section className="step-track" aria-hidden="true">
          {steps.map((step, i) => (
            <i
              key={step.id}
              data-state={
                i < shown ? "past" : i === shown ? "current" : "future"
              }
            />
          ))}
        </section>
      )}
      <section className="digital-heading">
        <Heading level={2} aria-live="polite">
          {done
            ? finishing
              ? t("brew.end")
              : t("v2.complete")
            : expired && next
              ? t("v2.next", displayStep(recipe, next).title)
              : (currentStep?.title ?? t("v2.manual"))}
        </Heading>
        {!done && (
          <Text>
            {shown + 1} / {steps.length || 1}
          </Text>
        )}
      </section>
      {plan && frame && (
          <CoffeeBed
            plan={plan}
            elapsed={seconds}
            top={top}
            flat={recipe.brewMethod === "kalita"}
            v60={recipe.brewMethod === "v60"}
            reduced={reduced}
            running={isRunning}
          />
      )}
      <section data-upcoming={expired && !done} className="pour-readout" data-waiting={frame?.progress === 1}>
        {plan && frame && (
          <section className="pour-direction">
            <Text aria-live="polite">{t(`pour.${frame.phase}`)}</Text>
            {frame.progress < 1 && (
              <strong>{plan.example && t("pour.example") + " "}{Number(plan.rate.toFixed(1))} g/s</strong>
            )}
          </section>
        )}
        <section className="pour-metrics">
          {plan && frame && !done && (
            <section>
              <strong className="scale-value">
                {activeFrame
                    ? Math.min(plan.end, Math.round(frame.target))
                    : plan.start}
                <small> g</small>
              </strong>
              {activeFrame
                  ? t("guide.targetNow")
                  : t("guide.ready")}
            </section>
          )}
          <section>
            <strong role="timer" className="digital-value">
              {done
                ? elapsedLabel
                : preparingPour
                  ? formatDuration(plan.seconds * 1000)
                  : expired && next
                  ? formatDuration((next.durationS ?? 0) * 1000)
                  : formatDuration(clockRemaining)}
            </strong>
            {done
              ? t(finishing ? "digital.clock" : "digital.final")
              : preparingPour
                ? t("brew.pourTime")
                : !limit && !expired
                ? t("v2.manual")
                : expired
                  ? t("guide.stage")
                  : actionLabel}
          </section>
        </section>
        {!done && (
          <progress
            className="action-progress"
            aria-label={t("digital.guide")}
            max={1}
            value={expired ? 0 : progress}
          />
        )}
        <section className="digital-target">
          {target != null ? (
            <b>{t(expired && !done ? "review.next" : "v2.target", target)}</b>
          ) : !limit ? (
            t("v2.manual")
          ) : null}
          {plan && frame && frame.progress < 1 && (
            <>
              {" "}
              ·{" "}
              {activeFrame
                ? t(
                    "guide.stopAt",
                    formatDuration(
                      Math.floor((duration - spent) / 1000) * 1000 +
                        plan.seconds * 1000,
                    ),
                  )
                : expired && extra
                  ? t("brew.extra", extra).trim()
                  : t("guide.stage") + " " + formatDuration(limit)}
            </>
          )}
        </section>
      </section>
      {done && duration > 0 && <Text type="supporting">{t("brew.chooseTime")}</Text>}
      <HStack className="timer-action-bar">
        <Button
          label={
            done
              ? t(finishing ? "digital.finish" : "journal.write")
              : expired
                ? t("brew.startNext")
                : isRunning
                  ? t("timer.pause")
                  : spent
                    ? t("timer.resume")
                    : t("timer.start")
          }
          variant="primary"
          width="100%"
          onClick={done ? open : expired ? () => goNext(true) : toggle}
        />
      </HStack>
      {finishing && (
        <Button label={t("brew.finish")} onClick={() => goNext()} />
      )}
      {!done && (
        <HStack className="timer-controls" wrap="wrap" gap={2}>
          <Text className="num" type="supporting">
            {ready && recipe.waterG && steps.length
              ? t(
                  recipe.isIced ? "next.icedTotal" : "digital.total",
                  formatDuration(
                    steps.reduce((s, p) => s + (p.durationS ?? 0) * 1000, 0),
                  ),
                  recipe.waterG,
                )
              : t("brew.elapsed", elapsedLabel)}
            {overtime >= 1000 && t("brew.over", Math.floor(overtime / 1000))}
            {activeFrame &&
              activeFrame.actionLeft !== remaining &&
              " · " + t("guide.stageLeft", formatDuration(remaining))}
          </Text>
          {!expired && !ready && (
            <Button
              variant="ghost"
              label={next ? t("timer.next-step") : t("v2.complete")}
              onClick={() => goNext(isRunning)}
            />
          )}
        </HStack>
      )}
      {!done && !expired && next && (
        <Text type="supporting">
          {t("v2.next", displayStep(recipe, next).title)}{" "}
          {next.targetWaterG != null && t("brew.nextTotal", next.targetWaterG)}{" "}
          {extra !== null && <strong>{t("brew.extra", extra)}</strong>}
        </Text>
      )}
      {!done &&
        !expired &&
        currentStep?.instruction &&
        (!plan ||
          !recipe.seedKey ||
          ready ||
          (!/\d+:\d\d/.test(currentStep.instruction) && !plan.seconds)) && (
          <Text type="supporting">{currentStep.instruction}</Text>
        )}
      {!done && (
        <Collapsible defaultIsOpen={false} trigger={t("digital.more")}>
          <Button label={t("journal.write")} onClick={open} />
          {!ready && (
            <Button
              label={t("journal.title")}
              onClick={() => navigate("/logs")}
            />
          )}
          {!ready && (
            <Button
              label={t("timer.reset")}
              variant="ghost"
              onClick={() => select(recipe.id)}
            />
          )}
        </Collapsible>
      )}
      {done && (
        <Button
          label={t("timer.reset")}
          variant="ghost"
          onClick={() => select(recipe.id)}
        />
      )}
      {ready && (run.factor ?? 1) !== 1 && <Text type="supporting">{t("next.fixed")}</Text>}
      {ready && <RecipePin key={recipe.id} id={recipe.id} />}
      {!done && (
        <Collapsible defaultIsOpen={false} trigger={t("pour.settings")}>
          <VStack gap={2}>
            {plan && (
              <>
                <Button
                  label={t(top ? "pour.tilt" : "pour.view")}
                  onClick={() => view(!top)}
                />
                <Text type="supporting">
                  {t("guide.static")} {t("pour.hint")}
                </Text>
              </>
            )}
            {!!steps.length && (
              <CheckboxInput
                label={t("pour.hands")}
                value={hands}
                onChange={auto}
                isDisabled={expired}
              />
            )}
            {"AudioContext" in window && (
              <CheckboxInput
                label={t("pour.chime")}
                value={!!audio}
                onChange={(enabled) => {
                  if (!enabled) {
                    enableAudio(null);
                    return;
                  }
                  try {
                    const ctx = new AudioContext();
                    enableAudio(ctx);
                    void ctx.resume().catch(() => enableAudio(null));
                  } catch {
                    enableAudio(null);
                  }
                }}
              />
            )}
            {"speechSynthesis" in window && (
              <CheckboxInput
                label={t("pour.voice")}
                value={voice}
                onChange={speak}
              />
            )}
          </VStack>
        </Collapsible>
      )}
      {!done && notice && <Text aria-live="polite">{notice}</Text>}
    </VStack>
  );
}
