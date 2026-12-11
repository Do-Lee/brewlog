import type { Bean, BrewLog, Recipe } from "../models/types";

export interface NextBrewSuggestion {
  title: string;
  reason: string;
  recipeId: string | null;
}

const CHANGED_LABELS: Record<string, string> = {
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

/**
 * Deterministic next-brew guidance from the latest log.
 * One takeaway, one action - never a dashboard.
 */
export function suggestNextBrew(input: {
  logs: BrewLog[];
  recipes: Recipe[];
  beans: Bean[];
}): NextBrewSuggestion {
  const { logs, recipes, beans } = input;
  const primaryBean = beans.find((bean) => bean.isPrimary);
  const latest = [...logs].sort((a, b) => b.brewedAt.localeCompare(a.brewedAt))[0];

  if (!latest) {
    return {
      title: "첫 브루를 기록해 보세요",
      reason: "기본 V60 레시피 6종이 준비되어 있어요. 하나로 시작하면 돼요.",
      recipeId: recipes[0]?.id ?? null,
    };
  }

  const recipe = latest.recipeId
    ? recipes.find((entry) => entry.id === latest.recipeId)
    : undefined;
  const name = recipe?.name ?? latest.plannedSnapshot?.name ?? "지난 브루";
  const beanText = primaryBean ? ` · ${primaryBean.name}` : "";

  if (latest.rating !== null && latest.rating >= 4) {
    return {
      title: `${name} 한 번 더`,
      reason: `지난 기록 평점 ${latest.rating}${beanText}. 같은 조건으로 재현해 보세요.`,
      recipeId: recipe?.id ?? null,
    };
  }

  if (latest.rating !== null && latest.rating <= 2) {
    return {
      title: "한 번에 변수 하나만 바꿔 보세요",
      reason: `지난 기록 평점 ${latest.rating}${beanText}. 분쇄부터 조정하는 걸 권해요.`,
      recipeId: recipe?.id ?? null,
    };
  }

  if (latest.changedVariable && latest.changedVariable !== "none") {
    const label = CHANGED_LABELS[latest.changedVariable] ?? latest.changedVariable;
    return {
      title: `${label} 실험 이어가기`,
      reason: `지난번에 ${label}을(를) 바꿨어요${beanText}. 결과를 비교해 보세요.`,
      recipeId: recipe?.id ?? null,
    };
  }

  return {
    title: "지난 기록 이어가기",
    reason: `${name}${beanText} · ${new Date(latest.brewedAt).toLocaleDateString("ko-KR")}`,
    recipeId: recipe?.id ?? null,
  };
}
