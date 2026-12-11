import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate, useParams } from "react-router-dom";

import {
  ensureOnboardingRecipes,
  recipesRepo,
  recipeStepsRepo,
} from "../../data/repositories";
import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import { useAsyncData } from "../../hooks/use-async-data";
import { useDraft } from "../../hooks/use-draft";
import { newSyncFields } from "../../models/entity";
import type {
  BrewMethod,
  Recipe,
  RecipeStep,
} from "../../models/types";
import { BREW_METHODS } from "../../models/types";
import { hotWaterG, ratio } from "../../services/parameter-service";

const METHOD_LABELS: Record<BrewMethod, string> = {
  v60: "V60",
  kalita: "Kalita",
  chemex: "Chemex",
  origami: "Origami",
  switch: "Switch",
  aeropress: "AeroPress",
  french_press: "French press",
  other: "기타",
};

function toBrewMethod(value: string | null): BrewMethod {
  return BREW_METHODS.includes(value as BrewMethod)
    ? (value as BrewMethod)
    : "v60";
}

function toNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

interface StepForm {
  id: string | null;
  title: string;
  targetWaterG: string;
  durationS: string;
  removed: boolean;
}

export function RecipesListScreen() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { status, data } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    return recipesRepo.list();
  });

  const filteredRecipes =
    data?.filter((recipe) =>
      recipe.name.toLowerCase().includes(query.trim().toLowerCase()),
    ) ?? [];

  return (
    <VStack gap={3}>
      <Heading level={1}>레시피</Heading>
      <HStack gap={2} className="list-search-row">
        <TextInput
          label="레시피 검색"
          width="100%"
          isLabelHidden
          hasClear
          placeholder="레시피 검색"
          value={query}
          onChange={setQuery}
        />
        <Button
          label="추가"
          variant="primary"
          onClick={() => navigate("/recipes/new")}
        />
      </HStack>
      <Text type="supporting" color="secondary">
        온보딩 레시피 6종은 출처가 표기된 편집 가능한 사본이에요.
      </Text>

      {status === "loading" ? (
        <VStack gap={2} aria-hidden="true">
          <Skeleton height={48} />
          <Skeleton height={48} index={1} />
          <Skeleton height={48} index={2} />
        </VStack>
      ) : null}
      {status === "error" ? (
        <Text type="supporting" color="secondary">
          레시피를 불러오지 못했어요.
        </Text>
      ) : null}
      {status === "ready" && data.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title="아직 레시피가 없어요"
          description="만들어 보세요."
        />
      ) : null}
      {status === "ready" && data.length > 0 && filteredRecipes.length === 0 ? (
        <Text type="supporting" color="secondary">
          검색 결과가 없어요.
        </Text>
      ) : null}
      {status === "ready" && filteredRecipes.length > 0 ? (
        <List hasDividers>
          {filteredRecipes.map((recipe) => (
            <Item
              key={recipe.id}
              as="li"
              label={recipe.name}
              description={[
                METHOD_LABELS[recipe.brewMethod],
                recipe.isIced ? "아이스" : "핫",
                recipe.attribution,
              ]
                .filter(Boolean)
                .join(" · ")}
              endContent={
                ratio(recipe.doseG, recipe.waterG) === null
                  ? undefined
                  : `1:${ratio(recipe.doseG, recipe.waterG)}`
              }
              className="num"
              href={`/recipes/${recipe.id}`}
            />
          ))}
        </List>
      ) : null}
    </VStack>
  );
}

export function RecipeDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { status, data } = useAsyncData(async () => {
    if (!id) return null;
    const recipe = await recipesRepo.get(id);
    if (!recipe) return null;
    const steps = (await recipeStepsRepo.list())
      .filter((step) => step.recipeId === id)
      .sort((a, b) => a.stepOrder - b.stepOrder);
    return { recipe, steps };
  }, [id]);

  if (status === "loading") return <Text type="supporting">불러오는 중…</Text>;
  if (status === "error" || !data) {
    return (
      <VStack gap={2}>
        <Heading level={1}>레시피 상세</Heading>
        <Text type="supporting" color="secondary">
          레시피를 찾을 수 없어요.
        </Text>
        <Button label="목록으로" onClick={() => navigate("/recipes")} />
      </VStack>
    );
  }

  const { recipe, steps } = data;
  const hotWater = recipe.isIced ? hotWaterG(recipe.waterG, recipe.iceG) : null;

  async function handleDelete() {
    if (!id) return;
    await recipesRepo.remove(id);
    navigate("/recipes");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{recipe.name}</Heading>
      <Text type="supporting">
        {[METHOD_LABELS[recipe.brewMethod], recipe.isIced ? "아이스" : "핫", recipe.attribution]
          .filter(Boolean)
          .join(" · ")}
      </Text>

      <List hasDividers>
        <Item as="li" label="원두" endContent={`${recipe.doseG ?? "—"} g`} />
        <Item
          as="li"
          label={recipe.isIced ? "총 물 (얼음 포함)" : "물"}
          endContent={`${recipe.waterG ?? "—"} g`}
        />
        {recipe.isIced ? (
          <>
            <Item as="li" label="얼음" endContent={`${recipe.iceG ?? "—"} g`} />
            <Item as="li" label="뜨거운 물" endContent={`${hotWater ?? "—"} g`} />
          </>
        ) : null}
        <Item as="li" label="비율" endContent={ratio(recipe.doseG, recipe.waterG) ?? "—"} />
        <Item as="li" label="수온" endContent={`${recipe.waterTempC ?? "—"}°C`} />
        <Item as="li" label="분쇄" endContent={recipe.grindSetting ?? "—"} />
      </List>

      <Heading level={2}>단계</Heading>
      <List hasDividers>
        {steps.map((step) => (
          <Item
            key={step.id}
            as="li"
            label={`${step.stepOrder + 1}. ${step.title ?? "단계"}`}
            description={step.instruction ?? undefined}
            endContent={`${step.targetWaterG ?? "—"} g · ${step.durationS ?? "—"}s`}
          />
        ))}
        {steps.length === 0 ? (
          <Item as="li" label="등록된 단계가 없어요." />
        ) : null}
      </List>

      <Button
        label="타이머 시작"
        variant="primary"
        width="min(100%, 360px)"
        onClick={() => navigate(`/timer?recipe=${recipe.id}`)}
      />
      <Button label="이 레시피로 기록" onClick={() => navigate("/logs/new")} />
      <Button
        label="편집"
        variant="ghost"
        onClick={() => navigate(`/recipes/${recipe.id}/edit`)}
      />
      <ConfirmDeleteButton onConfirm={handleDelete} />
    </VStack>
  );
}

export function RecipeFormScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const loadedSteps = useRef(new Map<string, RecipeStep>());
  const isNew = id === undefined;
  const [editForm, setEditForm] = useState({
    name: "",
    brewMethod: "v60" as BrewMethod,
    isIced: false,
    doseG: "",
    waterG: "",
    iceG: "",
    waterTempC: "",
    grindSetting: "",
    notes: "",
  });
  const [draftForm, setDraftForm, clearDraftForm] = useDraft("recipe-form:new", {
    name: "",
    brewMethod: "v60" as BrewMethod,
    isIced: false,
    doseG: "",
    waterG: "",
    iceG: "",
    waterTempC: "",
    grindSetting: "",
    notes: "",
  });
  const form = isNew ? draftForm : editForm;
  const setForm = isNew ? setDraftForm : setEditForm;
  const [editSteps, setEditSteps] = useState<StepForm[]>([]);
  const [draftSteps, setDraftSteps, clearDraftSteps] =
    useDraft<StepForm[]>("recipe-form:new-steps", []);
  const steps = isNew ? draftSteps : editSteps;
  const setSteps = isNew ? setDraftSteps : setEditSteps;
  const [ready, setReady] = useState(id === undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    Promise.all([recipesRepo.get(id), recipeStepsRepo.list()]).then(
      ([recipe, allSteps]) => {
        if (!recipe || cancelled) return;
        setForm({
          name: recipe.name,
          brewMethod: recipe.brewMethod,
          isIced: recipe.isIced,
          doseG: recipe.doseG === null ? "" : String(recipe.doseG),
          waterG: recipe.waterG === null ? "" : String(recipe.waterG),
          iceG: recipe.iceG === null ? "" : String(recipe.iceG),
          waterTempC: recipe.waterTempC === null ? "" : String(recipe.waterTempC),
          grindSetting: recipe.grindSetting ?? "",
          notes: recipe.notes ?? "",
        });
        const mine = allSteps
          .filter((step) => step.recipeId === id)
          .sort((a, b) => a.stepOrder - b.stepOrder);
        mine.forEach((step) => loadedSteps.current.set(step.id, step));
        setSteps(
          mine.map((step) => ({
            id: step.id,
            title: step.title ?? "",
            targetWaterG: step.targetWaterG === null ? "" : String(step.targetWaterG),
            durationS: step.durationS === null ? "" : String(step.durationS),
            removed: false,
          })),
        );
        setReady(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [id]);

  function update(key: keyof typeof form, value: string | boolean) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function updateStep(index: number, patch: Partial<StepForm>) {
    setSteps((previous) =>
      previous.map((step, i) => (i === index ? { ...step, ...patch } : step)),
    );
  }

  async function handleSave() {
    if (!form.name.trim() || isSaving) return;
    setIsSaving(true);
    const existing = id ? await recipesRepo.get(id) : undefined;
    const now = new Date().toISOString();
    const recipe: Recipe = {
      ...(existing ?? newSyncFields(undefined, "guest", now)),
      name: form.name.trim(),
      brewMethod: form.brewMethod,
      doseG: toNumber(form.doseG),
      waterG: toNumber(form.waterG),
      targetCupMl: existing?.targetCupMl ?? null,
      isIced: form.isIced,
      iceG: form.isIced ? toNumber(form.iceG) : null,
      waterTempC: toNumber(form.waterTempC),
      grinderId: existing?.grinderId ?? null,
      grindSetting: form.grindSetting || null,
      grindUnit: existing?.grindUnit ?? null,
      waterBrandId: existing?.waterBrandId ?? null,
      bypassG: existing?.bypassG ?? null,
      attribution: existing?.attribution ?? null,
      sourceUrl: existing?.sourceUrl ?? null,
      seedKey: existing?.seedKey ?? null,
      parentRecipeId: existing?.parentRecipeId ?? null,
      notes: form.notes || null,
    };
    const saved = await recipesRepo.save(recipe);

    let order = 0;
    for (const step of steps) {
      if (step.removed) {
        if (step.id) await recipeStepsRepo.remove(step.id);
        continue;
      }
      const original = step.id ? loadedSteps.current.get(step.id) : undefined;
      const entity: RecipeStep = {
        ...(original ?? newSyncFields(undefined, "guest", now)),
        recipeId: saved.id,
        stepOrder: order,
        title: step.title || null,
        instruction: original?.instruction ?? null,
        targetWaterG: toNumber(step.targetWaterG),
        durationS: toNumber(step.durationS),
        temperatureC: original?.temperatureC ?? null,
      };
      await recipeStepsRepo.save(entity);
      order += 1;
    }

    setIsSaving(false);
    if (isNew) { clearDraftForm(); clearDraftSteps(); }
    navigate(`/recipes/${saved.id}`);
  }

  if (!ready) return <Text type="supporting">불러오는 중…</Text>;

  return (
    <VStack gap={3}>
      <Heading level={1}>{id ? "레시피 편집" : "레시피 만들기"}</Heading>

      <TextInput
        label="이름"
        value={form.name}
        onChange={(value) => update("name", value)}
        isRequired
      />
      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="브루 방식"
        options={BREW_METHODS.map((method) => ({
          value: method,
          label: METHOD_LABELS[method],
        }))}
        value={form.brewMethod}
        onChange={(value) => update("brewMethod", toBrewMethod(value))}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={form.isIced}
          onChange={(event) => update("isIced", event.target.checked)}
        />
        아이스로 내리기
      </label>

      <TextInput label="원두 (g)" value={form.doseG} onChange={(value) => update("doseG", value)} inputMode="decimal" />
      <TextInput label="총 물 (g)" value={form.waterG} onChange={(value) => update("waterG", value)} inputMode="decimal" />
      {form.isIced ? (
        <TextInput label="얼음 (g)" value={form.iceG} onChange={(value) => update("iceG", value)} inputMode="decimal" />
      ) : null}
      <Text type="supporting" color="secondary">
        비율 {ratio(toNumber(form.doseG), toNumber(form.waterG)) ?? "—"}
        {form.isIced
          ? ` · 뜨거운 물 ${hotWaterG(toNumber(form.waterG), toNumber(form.iceG)) ?? "—"} g`
          : ""}
      </Text>
      <TextInput label="수온 (°C)" value={form.waterTempC} onChange={(value) => update("waterTempC", value)} inputMode="decimal" />
      <TextInput label="분쇄 세팅" value={form.grindSetting} onChange={(value) => update("grindSetting", value)} />

      <Heading level={2}>단계</Heading>
      {steps.map((step, index) => (
        <VStack key={step.id ?? `new-${index}`} gap={1}>
          <TextInput
            label={`${index + 1}단계 제목`}
            value={step.title}
            onChange={(value) => updateStep(index, { title: value })}
          />
          <TextInput
            label="누적 물량 (g)"
            value={step.targetWaterG}
            onChange={(value) => updateStep(index, { targetWaterG: value })}
            inputMode="decimal"
          />
          <TextInput
            label="시간 (초)"
            value={step.durationS}
            onChange={(value) => updateStep(index, { durationS: value })}
            inputMode="numeric"
          />
          <Button
            label="단계 삭제"
            size="sm"
            onClick={() => updateStep(index, { removed: true })}
          />
        </VStack>
      ))}
      <Button
        label="+ 단계 추가"
        size="sm"
        onClick={() =>
          setSteps((previous) => [
            ...previous,
            { id: null, title: "", targetWaterG: "", durationS: "", removed: false },
          ])
        }
      />

      <TextInput label="메모" value={form.notes} onChange={(value) => update("notes", value)} />

      <div className="action-bar">
        <Button
          label={isSaving ? "저장 중…" : "저장"}
          variant="primary"
          width="min(100%, 360px)"
          isLoading={isSaving}
          isDisabled={!form.name.trim()}
          onClick={handleSave}
        />
      </div>
      <Button
        label="취소"
        variant="ghost"
        onClick={() => navigate(id ? `/recipes/${id}` : "/recipes")}
      />
    </VStack>
  );
}
