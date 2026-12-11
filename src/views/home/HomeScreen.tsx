import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";

import {
  beansRepo,
  ensureOnboardingRecipes,
  logsRepo,
  recipesRepo,
} from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { suggestNextBrew } from "../../services/next-brew-service";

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
    const [logs, recipes, beans] = await Promise.all([
      logsRepo.list(),
      recipesRepo.list(),
      beansRepo.list(),
    ]);
    return { logs, recipes, beans };
  });

  const suggestion = data ? suggestNextBrew(data) : null;

  return (
    <VStack gap={3}>
      <Heading level={1}>홈</Heading>
      <Text type="supporting">다음 브루를 더 좋게 만드는 기록.</Text>

      {suggestion ? (
        <VStack gap={1}>
          <Heading level={2}>{suggestion.title}</Heading>
          <Text type="supporting">{suggestion.reason}</Text>
        </VStack>
      ) : null}

      <Button
        label="브루 기록"
        variant="primary"
        onClick={() => navigate("/logs/new")}
      />
      <Button
        label="레시피 보기"
        variant="ghost"
        onClick={() => navigate("/recipes")}
      />

      <Heading level={2}>최근 기록</Heading>
      {status === "loading" ? <Text type="supporting">불러오는 중…</Text> : null}
      {status === "error" ? (
        <Text type="supporting" color="secondary">
          기록을 불러오지 못했어요.
        </Text>
      ) : null}
      {status === "ready" && data.logs.length === 0 ? (
        <Text type="supporting" color="secondary">
          아직 기록이 없어요. 첫 브루를 남겨 보세요.
        </Text>
      ) : null}
      {status === "ready" && data.logs.length > 0 ? (
        <List hasDividers>
          {data.logs.slice(0, 3).map((log) => (
            <Item
              key={log.id}
              as="li"
              label={log.plannedSnapshot?.name ?? "브루 기록"}
              description={`${formatDate(log.brewedAt)}${
                log.rating === null ? "" : ` · 평점 ${log.rating}`
              }`}
              href={`/logs/${log.id}`}
            />
          ))}
        </List>
      ) : null}

      <Button label="전체 통계" variant="ghost" onClick={() => navigate("/stats")} />
    </VStack>
  );
}
