import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Item } from "@astryxdesign/core/Item";
import { Link } from "@astryxdesign/core/Link";
import { List } from "@astryxdesign/core/List";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";

import {
  beansRepo,
  ensureOnboardingRecipes,
  logsRepo,
  recipesRepo,
  waterBrandsRepo,
} from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { suggestNextBrew } from "../../services/next-brew-service";
import { ratio } from "../../services/parameter-service";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ko-KR", {
    month: "short",
    day: "numeric",
  });
}

export function HomeScreen() {
  const navigate = useNavigate();
  const { status, data } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    const [logs, recipes, beans, waterBrands] = await Promise.all([
      logsRepo.list(),
      recipesRepo.list(),
      beansRepo.list(),
      waterBrandsRepo.list(),
    ]);
    return { logs, recipes, beans, waterBrands };
  });

  const suggestion = data ? suggestNextBrew(data) : null;
  const recipe =
    suggestion?.recipeId && data
      ? data.recipes.find((entry) => entry.id === suggestion.recipeId)
      : undefined;
  const bean =
    data?.beans.find((entry) => entry.isPrimary) ?? data?.beans[0];
  const brewRatio = recipe ? ratio(recipe.doseG, recipe.waterG) : null;
  const recentLogs = data
    ? [...data.logs]
        .sort((a, b) => b.brewedAt.localeCompare(a.brewedAt))
        .slice(0, 3)
    : [];

  return (
    <VStack gap={3}>
      <Heading level={1}>홈</Heading>

      {/* The one card on this screen: a single takeaway with its action,
          kept intact while loading (no split columns). */}
      <Card>
        <VStack gap={2}>
          <Text type="label" color="secondary">
            다음 브루
          </Text>
          {suggestion ? (
            <>
              <Heading level={2}>{suggestion.title}</Heading>
              <Text>{suggestion.reason}</Text>
              {brewRatio !== null ? (
                <Text size="3xl" weight="bold" as="p" className="num">
                  1:{brewRatio}
                </Text>
              ) : null}
              <Text type="supporting" color="secondary">
                {[
                  recipe
                    ? `${recipe.doseG ?? "—"} g → ${recipe.waterG ?? "—"} g${recipe.isIced ? " (아이스)" : ""}`
                    : "기본 레시피로 시작해 보세요",
                  bean?.name,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </>
          ) : (
            <VStack gap={2} aria-hidden="true">
              <Skeleton height={24} width="60%" />
              <Skeleton height={16} width="85%" index={1} />
              <Skeleton height={16} width="70%" index={2} />
            </VStack>
          )}
          <HStack gap={2}>
            <Button
              label="브루 기록"
              variant="primary"
              onClick={() => navigate("/logs/new")}
            />
            <Button
              label="레시피 고르기"
              onClick={() => navigate("/recipes")}
            />
          </HStack>
        </VStack>
      </Card>

      <Heading level={2}>최근 기록</Heading>
      {status === "loading" ? (
        <Text type="supporting" color="secondary">
          기록을 불러오고 있어요…
        </Text>
      ) : null}
      {status === "error" ? (
        <Text type="supporting" color="secondary">
          기록을 불러오지 못했어요.
        </Text>
      ) : null}
      {status === "ready" && recentLogs.length === 0 ? (
        <Text type="supporting" color="secondary">
          아직 기록이 없어요. 첫 브루를 남겨 보세요.
        </Text>
      ) : null}
      {status === "ready" && recentLogs.length > 0 ? (
        <List hasDividers>
          {recentLogs.map((log) => {
            const logBean = data.beans.find((entry) => entry.id === log.beanId);
            const waterBrand = data.waterBrands.find(
              (entry) => entry.id === log.waterBrandId,
            );
            return (
              <Item
                key={log.id}
                as="li"
                label={log.plannedSnapshot?.name ?? "브루 기록"}
                description={[
                  logBean?.name,
                  waterBrand?.name,
                  formatDate(log.brewedAt),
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

      <Link href="/stats">전체 통계 보기</Link>
    </VStack>
  );
}
