import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useToast } from "@astryxdesign/core/Toast";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  beansRepo,
  ensureOnboardingRecipes,
  logsRepo,
  recipesRepo,
  recipeStepsRepo,
  waterBrandsRepo,
} from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { useDraft } from "../../hooks/use-draft";
import type { BrewLog, ChangedVariable, RecipeStep } from "../../models/types";
import { CHANGED_VARIABLES } from "../../models/types";
import { createLogFromRecipe, repeatFromParent } from "../../services/log-service";
import { ratio } from "../../services/parameter-service";

const CHANGED_LABELS: Record<ChangedVariable, string> = {
  none: "변경 없음",
  grind: "분쇄",
  dose: "원두량",
  ratio: "비율",
  temperature: "수온",
  filter: "필터",
  pouring: "푸어링",
  water: "물",
  time: "시간",
  other: "기타",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ko-KR", {
    month: "short",
    day: "numeric",
  });
}

export function LogsListScreen() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { status, data } = useAsyncData(async () => {
    const [logs, beans, waterBrands] = await Promise.all([
      logsRepo.list(),
      beansRepo.list(),
      waterBrandsRepo.list(),
    ]);
    return {
      logs: [...logs].sort((a, b) => b.brewedAt.localeCompare(a.brewedAt)),
      beans,
      waterBrands,
    };
  });

  const filteredLogs =
    data?.logs.filter((log) =>
      (log.plannedSnapshot?.name ?? "")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    ) ?? [];

  return (
    <VStack gap={3}>
      <Heading level={1}>기록</Heading>
      <HStack gap={2} className="list-search-row">
        <TextInput
          label="기록 검색"
          width="100%"
          isLabelHidden
          hasClear
          placeholder="기록 검색"
          value={query}
          onChange={setQuery}
        />
        <Button
          label="새 기록"
          variant="primary"
          onClick={() => navigate("/logs/new")}
        />
      </HStack>

      {status === "loading" ? (
        <VStack gap={2} aria-hidden="true">
          <Skeleton height={48} />
          <Skeleton height={48} index={1} />
          <Skeleton height={48} index={2} />
        </VStack>
      ) : null}
      {status === "error" ? (
        <Text type="supporting" color="secondary">
          기록을 불러오지 못했어요.
        </Text>
      ) : null}
      {status === "ready" && data.logs.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title="아직 기록이 없어요"
          description="첫 브루를 남겨 보세요."
        />
      ) : null}
      {status === "ready" && data.logs.length > 0 && filteredLogs.length === 0 ? (
        <Text type="supporting" color="secondary">
          검색 결과가 없어요.
        </Text>
      ) : null}
      {status === "ready" && filteredLogs.length > 0 ? (
        <List hasDividers>
          {filteredLogs.map((log) => {
            const bean = data.beans.find((entry) => entry.id === log.beanId);
            const waterBrand = data.waterBrands.find(
              (entry) => entry.id === log.waterBrandId,
            );
            return (
              <Item
                key={log.id}
                as="li"
                label={log.plannedSnapshot?.name ?? "브루 기록"}
                description={[
                  bean?.name,
                  waterBrand?.name,
                  formatDate(log.brewedAt),
                  log.changedVariable && log.changedVariable !== "none"
                    ? CHANGED_LABELS[log.changedVariable]
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                endContent={
                  log.rating === null ? undefined : `평점 ${log.rating}`
                }
                href={`/logs/${log.id}`}
              />
            );
          })}
        </List>
      ) : null}
    </VStack>
  );
}

export function QuickLogScreen() {
  const navigate = useNavigate();
  const showToast = useToast();
  const { status, data } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    const [beans, recipes, logs] = await Promise.all([
      beansRepo.list(),
      recipesRepo.list(),
      logsRepo.list(),
    ]);
    return { beans, recipes, logs };
  });

  // Drafts survive reload/session expiry (same pattern as the bean form):
  // a reload mid-capture must not lose what was typed after brewing.
  const [beanId, setBeanId, clearBeanId] = useDraft("quicklog:beanId", "");
  const [recipeId, setRecipeId, clearRecipeId] = useDraft("quicklog:recipeId", "");
  const appliedRecipeRef = useRef(recipeId);
  const [searchParams] = useSearchParams();
  const [parentId, setParentId, clearParentId] = useDraft(
    "quicklog:parentId",
    searchParams.get("from") ?? "",
  );
  const [changedVariable, setChangedVariable, clearChangedVariable] =
    useDraft<ChangedVariable>("quicklog:changedVariable", "none");
  const [changedValue, setChangedValue, clearChangedValue] = useDraft(
    "quicklog:changedValue",
    "",
  );
  const [changeNote, setChangeNote, clearChangeNote] = useDraft(
    "quicklog:changeNote",
    "",
  );
  const [dose, setDose, clearDose] = useDraft("quicklog:dose", "");
  const [water, setWater, clearWater] = useDraft("quicklog:water", "");
  const [temp, setTemp, clearTemp] = useDraft("quicklog:temp", "");
  const [brewTime, setBrewTime, clearBrewTime] = useDraft("quicklog:brewTime", "");
  const [cup, setCup, clearCup] = useDraft("quicklog:cup", "");
  const [notes, setNotes, clearNotes] = useDraft("quicklog:notes", "");
  const [steps, setSteps] = useState<RecipeStep[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const beans = data?.beans ?? [];
  const recipes = data?.recipes ?? [];
  const logs = data?.logs ?? [];
  const recipe = recipes.find((entry) => entry.id === recipeId);
  const parent = logs.find((entry) => entry.id === parentId);

  useEffect(() => {
    if (!beanId && beans.length > 0) setBeanId(beans[0].id);
  }, [beans, beanId]);

  useEffect(() => {
    if (!recipeId && recipes.length > 0) setRecipeId(recipes[0].id);
  }, [recipes, recipeId]);

  useEffect(() => {
    if (!recipeId) {
      setSteps([]);
      return;
    }
    let cancelled = false;
    recipeStepsRepo.list().then((all) => {
      if (!cancelled) {
        setSteps(
          all
            .filter((step) => step.recipeId === recipeId)
            .sort((a, b) => a.stepOrder - b.stepOrder),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [recipeId]);

  useEffect(() => {
    if (!recipe || recipe.id === appliedRecipeRef.current) return;
    appliedRecipeRef.current = recipe.id;
    setDose(recipe.doseG === null ? "" : String(recipe.doseG));
    setWater(recipe.waterG === null ? "" : String(recipe.waterG));
    setTemp(recipe.waterTempC === null ? "" : String(recipe.waterTempC));
  }, [recipe]);

  async function handleSave() {
    if (!beanId || !recipe || isSaving) return;
    setIsSaving(true);

    let log: BrewLog;
    if (parent) {
      log = repeatFromParent({
        parent,
        changedVariable,
        changedValue: changedValue || null,
        changeNote: changeNote || null,
      });
      log.actualCupMl = cup ? Number(cup) : null;
      log.brewTimeS = brewTime ? Number(brewTime) : null;
      log.notes = notes || null;
      if (temp) log.waterTempC = Number(temp);
    } else {
      log = createLogFromRecipe({
        recipe,
        steps,
        beanId,
        actual: {
          doseG: dose ? Number(dose) : null,
          waterG: water ? Number(water) : null,
          waterTempC: temp ? Number(temp) : null,
          brewTimeS: brewTime ? Number(brewTime) : null,
          actualCupMl: cup ? Number(cup) : null,
          notes: notes || null,
        },
      });
    }

    await logsRepo.save(log);
    // Saved: drop the draft so the next capture starts clean.
    for (const clear of [
      clearBeanId, clearRecipeId, clearParentId, clearChangedVariable,
      clearChangedValue, clearChangeNote, clearDose, clearWater, clearTemp,
      clearBrewTime, clearCup, clearNotes,
    ]) clear();
    setIsSaving(false);
    showToast({ body: "브루를 저장했어요" });
    navigate("/logs");
  }

  if (status === "loading") {
    return <Text type="supporting">불러오는 중…</Text>;
  }
  if (status === "error") {
    return (
      <VStack gap={2}>
        <Heading level={1}>빠른 기록</Heading>
        <Text type="supporting" color="secondary">
          기록 화면을 준비하지 못했어요.
        </Text>
      </VStack>
    );
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>빠른 기록</Heading>
      {beans.length === 0 ? (
        <VStack gap={2}>
          <Text type="supporting" color="secondary">
            먼저 원두를 등록해 주세요.
          </Text>
          <Button label="원두 등록" onClick={() => navigate("/beans/new")} />
        </VStack>
      ) : null}
      {recipes.length === 0 ? (
        <Text type="supporting" color="secondary">
          레시피를 준비하지 못했어요. 홈을 한 번 열면 기본 레시피가 생겨요.
        </Text>
      ) : null}

      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="원두"
        options={beans.map((bean) => ({ value: bean.id, label: bean.name }))}
        value={beanId || null}
        hasClear
        onChange={(value) => setBeanId(value ?? "")}
      />
      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="레시피"
        options={recipes.map((entry) => ({
          value: entry.id,
          label: entry.isIced ? `${entry.name} (아이스)` : entry.name,
        }))}
        value={recipeId || null}
        hasClear
        onChange={(value) => setRecipeId(value ?? "")}
      />

      <TextInput label="원두 (g)" value={dose} onChange={setDose} inputMode="decimal" />
      <TextInput label="물 (g)" value={water} onChange={setWater} inputMode="decimal" />
      <TextInput label="수온 (°C)" value={temp} onChange={setTemp} inputMode="decimal" />
      <TextInput label="브루 시간 (초)" value={brewTime} onChange={setBrewTime} inputMode="numeric" />
      <TextInput label="실제 컵 (ml)" value={cup} onChange={setCup} inputMode="decimal" />

      <Heading level={2}>이전 기록에서 반복 (변수 1개)</Heading>
      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="기준 기록"
        options={logs.map((log) => ({
          value: log.id,
          label: `${formatDate(log.brewedAt)} · ${log.plannedSnapshot?.name ?? "브루 기록"}`,
        }))}
        value={parentId || null}
        hasClear
        onChange={(value) => setParentId(value ?? "")}
      />
      {parent ? (
        <List hasDividers>
          <Item as="li" label="원두량" endContent={`${parent.doseG ?? "—"} g`} />
          <Item as="li" label="물" endContent={`${parent.waterG ?? "—"} g`} />
          <Item
            as="li"
            label="비율"
            endContent={ratio(parent.doseG, parent.waterG) ?? "—"}
          />
          <Item as="li" label="수온" endContent={`${parent.waterTempC ?? "—"}°C`} />
          <Item as="li" label="분쇄" endContent={parent.grindSetting ?? "—"} />
        </List>
      ) : (
        <Text type="supporting" color="secondary">
          기준 기록을 고르면 값 전체가 상속돼요.
        </Text>
      )}
      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="이번에 바꾼 변수"
        options={CHANGED_VARIABLES.map((variable) => ({
          value: variable,
          label: CHANGED_LABELS[variable],
        }))}
        value={changedVariable}
        onChange={(value) => setChangedVariable((value as ChangedVariable) ?? "none")}
      />
      {changedVariable !== "none" ? (
        <TextInput
          label={`${CHANGED_LABELS[changedVariable]} 새 값`}
          value={changedValue}
          onChange={setChangedValue}
        />
      ) : null}
      <TextInput label="변경 메모" value={changeNote} onChange={setChangeNote} />

      {recipe ? (
        <Collapsible trigger="계획값 보기" defaultIsOpen={false}>
          <List hasDividers>
            <Item as="li" label="원두" endContent={`${recipe.doseG ?? "—"} g`} />
            <Item as="li" label="물" endContent={`${recipe.waterG ?? "—"} g`} />
            <Item as="li" label="비율" endContent={ratio(recipe.doseG, recipe.waterG) ?? "—"} />
            <Item as="li" label="수온" endContent={`${recipe.waterTempC ?? "—"}°C`} />
          </List>
        </Collapsible>
      ) : null}

      <TextArea label="메모" value={notes} onChange={setNotes} rows={2} />

      <div className="action-bar">
        <Button
          label={isSaving ? "저장 중…" : "저장"}
          variant="primary"
          width="min(100%, 360px)"
          isLoading={isSaving}
          isDisabled={!beanId || !recipe}
          onClick={handleSave}
        />
      </div>
      <Button label="취소" variant="ghost" onClick={() => navigate("/logs")} />
    </VStack>
  );
}
