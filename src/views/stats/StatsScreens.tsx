import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";

import { logsRepo } from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { ratio } from "../../services/parameter-service";
import { summarizeLogs } from "../../services/stats-service";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ko-KR", {
    month: "short",
    day: "numeric",
  });
}

export function StatsScreen() {
  const navigate = useNavigate();
  const { status, data } = useAsyncData(() => logsRepo.list());

  if (status === "loading") {
    return (
      <VStack gap={2}>
        <Heading level={1}>통계</Heading>
        <Text type="supporting" color="secondary">
          통계를 계산하고 있어요…
        </Text>
      </VStack>
    );
  }
  if (status === "error") {
    return (
      <VStack gap={2}>
        <Heading level={1}>통계</Heading>
        <Text type="supporting" color="secondary">
          통계를 계산하지 못했어요.
        </Text>
      </VStack>
    );
  }

  const summary = summarizeLogs(data);

  return (
    <VStack gap={3}>
      <Heading level={1}>통계</Heading>

      {summary.count === 0 ? (
        <Text type="supporting" color="secondary">
          기록이 쌓이면 다음 브루 인사이트가 생겨요.
        </Text>
      ) : (
        <>
          {/* One evidence-tied takeaway first; detail rows below. */}
          {summary.lowSample ? (
            <Text>
              기록 {summary.count}개로는 경향으로 말하기 어려워요. 몇 번 더
              남겨 주세요.
            </Text>
          ) : summary.averageRating !== null ? (
            <Text>
              기록 {summary.count}개 · 평균 평점 {summary.averageRating}
              {summary.cupAccuracyMl !== null
                ? ` · 컵 정확도 ±${summary.cupAccuracyMl} ml`
                : ""}
            </Text>
          ) : (
            <Text>기록 {summary.count}개가 쌓였어요.</Text>
          )}
          <List hasDividers>
            <Item as="li" className="num" label="평균 평점" endContent={summary.averageRating ?? "—"} />
            <Item
              as="li"
              className="num"
              label="평균 비율"
              endContent={
                summary.averageRatio === null ? "—" : `1:${summary.averageRatio}`
              }
            />
            <Item
              as="li"
              className="num"
              label="컵 정확도"
              endContent={
                summary.cupAccuracyMl === null
                  ? "—"
                  : `±${summary.cupAccuracyMl} ml`
              }
            />
            <Item as="li" className="num" label="기록 수" endContent={summary.count} />
          </List>
        </>
      )}

      <Button label="기록 비교" onClick={() => navigate("/compare")} />
    </VStack>
  );
}

export function ComparisonScreen() {
  const { status, data } = useAsyncData(() => logsRepo.list());
  const [firstId, setFirstId] = useState<string | null>(null);
  const [secondId, setSecondId] = useState<string | null>(null);

  if (status === "loading") return <Text type="supporting">불러오는 중…</Text>;

  const logs = data ?? [];
  const first = logs.find((log) => log.id === firstId);
  const second = logs.find((log) => log.id === secondId);
  const options = logs.map((log) => ({
    value: log.id,
    label: `${formatDate(log.brewedAt)} · ${log.plannedSnapshot?.name ?? "브루 기록"}`,
  }));

  const rows: Array<[string, string | number, string | number]> =
    first && second
      ? [
          ["원두량", `${first.doseG ?? "—"} g`, `${second.doseG ?? "—"} g`],
          ["물", `${first.waterG ?? "—"} g`, `${second.waterG ?? "—"} g`],
          [
            "비율",
            ratio(first.doseG, first.waterG) ?? "—",
            ratio(second.doseG, second.waterG) ?? "—",
          ],
          [
            "수온",
            `${first.waterTempC ?? "—"}°C`,
            `${second.waterTempC ?? "—"}°C`,
          ],
          ["분쇄", first.grindSetting ?? "—", second.grindSetting ?? "—"],
          [
            "시간",
            first.brewTimeS === null ? "—" : `${first.brewTimeS}s`,
            second.brewTimeS === null ? "—" : `${second.brewTimeS}s`,
          ],
          [
            "TDS",
            `${first.tds ?? "—"}`,
            `${second.tds ?? "—"}`,
          ],
          [
            "평점",
            `${first.rating ?? "—"}`,
            `${second.rating ?? "—"}`,
          ],
        ]
      : [];

  const differences = rows.filter(([, a, b]) => a !== b);

  return (
    <VStack gap={3}>
      <Heading level={1}>비교</Heading>

      {logs.length < 2 ? (
        <Text type="supporting" color="secondary">
          비교하려면 기록이 2개 이상 필요해요.
        </Text>
      ) : null}

      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="기준 기록"
        options={options}
        value={firstId}
        hasClear
        onChange={setFirstId}
      />
      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="비교 기록"
        options={options}
        value={secondId}
        hasClear
        onChange={setSecondId}
      />

      {first && second ? (
        <>
          <Text>
            {differences.length === 0
              ? "두 기록의 주요 값이 같아요."
              : `가장 큰 차이: ${differences[0][0]} (${differences[0][1]} vs ${differences[0][2]})`}
          </Text>
          <Text type="supporting" color="secondary">
            A {first.plannedSnapshot?.name ?? "기준 기록"} · B{" "}
            {second.plannedSnapshot?.name ?? "비교 기록"}
          </Text>
          <List hasDividers>
            {rows.map(([label, a, b]) => (
              <Item
                key={label}
                as="li"
                label={label}
                description={`A ${a}`}
                endContent={`B ${b}`}
                isHighlighted={a !== b}
              />
            ))}
          </List>
          <Text type="supporting" color="secondary">
            같은 항목 {rows.length - differences.length}개 · 다른 항목{" "}
            {differences.length}개
          </Text>
        </>
      ) : (
        <Text type="supporting" color="secondary">
          기록 2개를 선택하면 비교가 시작돼요.
        </Text>
      )}
    </VStack>
  );
}
