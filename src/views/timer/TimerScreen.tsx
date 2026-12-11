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
import {
  deadlineFrom,
  formatDuration,
  remainingMs,
} from "../../services/timer-service";

interface TimerStep {
  id: string;
  title: string;
  targetWaterG: number | null;
  durationS: number;
}

const DEFAULT_STEPS: TimerStep[] = [
  { id: "default-1", title: "블룸", targetWaterG: 50, durationS: 45 },
  { id: "default-2", title: "1차 푸어", targetWaterG: 150, durationS: 45 },
  { id: "default-3", title: "2차 푸어", targetWaterG: 250, durationS: 45 },
  { id: "default-4", title: "3차 푸어", targetWaterG: 350, durationS: 45 },
  { id: "default-5", title: "드로다운", targetWaterG: 500, durationS: 45 },
];

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function TimerScreen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { data: recipes } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    return recipesRepo.list();
  });
  const [recipeId, setRecipeId] = useState<string | null>(null);

  useEffect(() => {
    if (recipeId !== null || !recipes || recipes.length === 0) return;
    const requested = searchParams.get("recipe");
    const match = recipes.find((recipe) => recipe.id === requested);
    setRecipeId(match ? match.id : recipes[0].id);
  }, [recipes, recipeId, searchParams]);

  const { data: recipeSteps } = useAsyncData(
    async () =>
      recipeId
        ? (await recipeStepsRepo.list())
            .filter((step) => step.recipeId === recipeId)
            .sort((a, b) => a.stepOrder - b.stepOrder)
        : [],
    [recipeId],
  );

  const steps: TimerStep[] =
    recipeSteps && recipeSteps.length > 0
      ? recipeSteps.map((step) => ({
          id: step.id,
          title: step.title ?? `단계 ${step.stepOrder + 1}`,
          targetWaterG: step.targetWaterG,
          durationS: step.durationS ?? 45,
        }))
      : DEFAULT_STEPS;

  const [stepIndex, setStepIndex] = useState(0);
  const [pausedRemaining, setPausedRemaining] = useState(
    DEFAULT_STEPS[0].durationS * 1000,
  );
  const [deadline, setDeadline] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [announce, setAnnounce] = useState("");

  const isRunning = deadline !== null;
  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];
  const remaining = isRunning ? remainingMs(deadline, nowMs) : pausedRemaining;
  const stepTotalMs = currentStep.durationS * 1000;
  const progress =
    stepTotalMs > 0
      ? Math.min(1, Math.max(0, 1 - remaining / stepTotalMs))
      : 0;

  // A new recipe starts a fresh timer.
  useEffect(() => {
    setStepIndex(0);
    setDeadline(null);
    setAnnounce("");
  }, [recipeId]);

  // Keep the countdown aligned with the step the ring is showing.
  useEffect(() => {
    setPausedRemaining(currentStep.durationS * 1000);
  }, [currentStep.id, currentStep.durationS]);

  // One ticking clock: remaining is re-derived from the deadline every tick,
  // so the ring and the number always move together.
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning || remaining > 0) return;
    setDeadline(null);
    setPausedRemaining(0);
    setAnnounce(`${currentStep.title} 단계가 끝났어요. 다음 단계로 넘어가세요.`);
  }, [isRunning, remaining, currentStep.title]);

  function toggle() {
    if (isRunning) {
      setPausedRemaining(remainingMs(deadline, Date.now()));
      setDeadline(null);
      return;
    }
    setNowMs(Date.now());
    setDeadline(deadlineFrom(pausedRemaining));
  }

  function goNext() {
    const target = Math.min(stepIndex + 1, steps.length - 1);
    setStepIndex(target);
    setPausedRemaining(steps[target].durationS * 1000);
    setDeadline(null);
    setAnnounce(`${steps[target].title} 단계로 이동했어요.`);
  }

  function reset() {
    setStepIndex(0);
    setPausedRemaining(steps[0].durationS * 1000);
    setDeadline(null);
    setAnnounce("");
  }

  return (
    <VStack gap={3} hAlign="center">
      <Heading level={1}>브루 타이머</Heading>

      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="레시피"
        options={(recipes ?? []).map((recipe) => ({
          value: recipe.id,
          label: recipe.isIced ? `${recipe.name} (아이스)` : recipe.name,
        }))}
        value={recipeId}
        hasClear
        onChange={(value) => setRecipeId(value)}
      />

        <Heading level={2}>{currentStep.title}</Heading>
      <svg
        className="timer-ring"
        viewBox="0 0 120 120"
        width="240"
        height="240"
        role="img"
        aria-label={`${stepIndex + 1}/${steps.length} ${currentStep.title}, 남은 시간 ${formatDuration(remaining)}`}
      >
        <circle
          className="timer-ring__track"
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="6"
        />
        <circle
          className="timer-ring__progress"
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE * progress}
          transform="rotate(-90 60 60)"
        />
        <text className="timer-ring__step" x="60" y="40" textAnchor="middle">
          {stepIndex + 1} / {steps.length}
        </text>
        <text className="timer-ring__value" x="60" y="64" textAnchor="middle">
          {formatDuration(remaining)}
        </text>
        <text className="timer-ring__unit" x="60" y="82" textAnchor="middle">
          {currentStep.title} · {currentStep.targetWaterG ?? "—"} g
        </text>
      </svg>

      {/* One primary action, stuck to the thumb zone so Start/Pause stays
          reachable without scrolling while the ring is watched. */}
      <div className="timer-action-bar">
        <Button
          label={
            isRunning ? "일시정지" : remaining === stepTotalMs ? "시작" : "재개"
          }
          variant="primary"
          width="100%"
          onClick={toggle}
        />
      </div>
      <Button label="다음 단계" onClick={goNext} />
      <Button label="리셋" variant="ghost" onClick={reset} />
      <Button
        label="기록으로 저장"
        variant="ghost"
        onClick={() => navigate("/logs/new")}
      />

      <Text type="supporting" color="secondary" aria-live="polite">
        {announce}
      </Text>
      <Text type="supporting" color="secondary">
        다른 앱을 보고 돌아와도 경과 시간이 그대로 반영돼요.
      </Text>
    </VStack>
  );
}
