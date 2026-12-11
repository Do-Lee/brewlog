import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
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

export function TimerScreen() {
  const navigate = useNavigate();
  const { data: recipes } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    return recipesRepo.list();
  });
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [searchParams] = useSearchParams();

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
  const [remaining, setRemaining] = useState(steps[0].durationS * 1000);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    setStepIndex(0);
    setRemaining(DEFAULT_STEPS[0].durationS * 1000);
    setRunning(false);
    setDeadline(null);
    setAnnounce("");
  }, [recipeId]);

  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];
  const stepRef = useRef(currentStep);
  stepRef.current = currentStep;

  const ringCircumference = 2 * Math.PI * 52;
  const stepTotalMs = currentStep.durationS * 1000;
  const ringOffset =
    stepTotalMs > 0
      ? ringCircumference * (1 - Math.min(1, remaining / stepTotalMs))
      : 0;

  useEffect(() => {
    if (!running || deadline === null) return;
    const id = window.setInterval(() => {
      const left = remainingMs(deadline);
      setRemaining(left);
      if (left === 0) {
        setRunning(false);
        setDeadline(null);
        setAnnounce(
          `${stepRef.current.title} 단계가 끝났어요. 다음 단계로 넘어가세요.`,
        );
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [running, deadline]);

  function toggleRunning() {
    if (running) {
      if (deadline !== null) setRemaining(remainingMs(deadline));
      setDeadline(null);
      setRunning(false);
      return;
    }
    setDeadline(deadlineFrom(remaining));
    setRunning(true);
  }

  function goNext() {
    const next = Math.min(stepIndex + 1, steps.length - 1);
    setStepIndex(next);
    setRemaining(steps[next].durationS * 1000);
    setRunning(false);
    setDeadline(null);
    setAnnounce(`${steps[next].title} 단계로 이동했어요.`);
  }

  function reset() {
    setStepIndex(0);
    setRemaining(steps[0].durationS * 1000);
    setRunning(false);
    setDeadline(null);
    setAnnounce("");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>브루 타이머</Heading>

      <Selector
        label="레시피"
        options={(recipes ?? []).map((recipe) => ({
          value: recipe.id,
          label: recipe.isIced ? `${recipe.name} (아이스)` : recipe.name,
        }))}
        value={recipeId}
        hasClear
        onChange={(value) => setRecipeId(value)}
      />

      <VStack gap={1}>
        <Text type="label">
          {stepIndex + 1} / {steps.length} · {currentStep.title}
        </Text>
        <Text type="supporting" color="secondary">
          지금 {currentStep.targetWaterG ?? "—"} g까지 푸어
        </Text>
        <svg
          className="timer-ring"
          viewBox="0 0 120 120"
          width="220"
          height="220"
          role="img"
          aria-label={`${currentStep.title} 남은 시간 ${formatDuration(remaining)}`}
        >
          <circle className="timer-ring__track" cx="60" cy="60" r="52" fill="none" strokeWidth="6" />
          <circle
            className="timer-ring__progress"
            cx="60"
            cy="60"
            r="52"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
            transform="rotate(-90 60 60)"
          />
          <text className="timer-ring__value" x="60" y="62" textAnchor="middle">
            {formatDuration(remaining)}
          </text>
          <text className="timer-ring__unit" x="60" y="80" textAnchor="middle">
            목표 {currentStep.targetWaterG ?? "—"} g
          </text>
        </svg>
        <Text type="supporting" color="secondary">
          마감 시각 기준
        </Text>
      </VStack>

      <Button
        label={running ? "일시정지" : remaining === currentStep.durationS * 1000 ? "시작" : "재개"}
        variant="primary"
        onClick={toggleRunning}
      />
      <Button label="다음 단계" onClick={goNext} />
      <Button label="리셋" variant="ghost" onClick={reset} />
      <Button label="기록으로 저장" variant="ghost" onClick={() => navigate("/logs/new")} />

      <Text type="supporting" color="secondary" aria-live="polite">
        {announce}
      </Text>

      <Heading level={2}>단계</Heading>
      <List hasDividers>
        {steps.map((step, index) => (
          <Item
            key={step.id}
            as="li"
            label={`${index + 1}. ${step.title}`}
            description={`목표 ${step.targetWaterG ?? "—"} g`}
            endContent={`${step.durationS}s`}
            isSelected={index === stepIndex}
          />
        ))}
      </List>

      <Text type="supporting" color="secondary">
        남은 시간은 마감 시각에서 현재 시각을 뺀 값이에요. 탭을 전환했다 돌아와도 실제 경과가 반영돼요.
      </Text>
    </VStack>
  );
}
