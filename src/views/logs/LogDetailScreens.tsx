import { useState } from "react";
import type { CSSProperties } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useToast } from "@astryxdesign/core/Toast";
import { useNavigate, useParams } from "react-router-dom";

import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import {
  beansRepo,
  flavorNotesRepo,
  logsRepo,
  tastingsRepo,
} from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { newSyncFields } from "../../models/entity";
import { flavorCategories } from "../../models/flavor-catalog";
import type { ChangedVariable, Tasting } from "../../models/types";
import { groupFlavorNotes } from "../../services/flavor-service";
import { diffPlannedActual } from "../../services/overrides-service";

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

const RATING_FIELDS = [
  ["acidity", "산미"],
  ["sweetness", "단맛"],
  ["bitterness", "쓴맛"],
  ["body", "바디"],
  ["aroma", "향"],
  ["aftertaste", "여운"],
  ["overall", "종합"],
] as const;

type RatingKey = (typeof RATING_FIELDS)[number][0];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function clampRating(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) return null;
  return parsed;
}

export function LogDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { status, data } = useAsyncData(async () => {
    if (!id) return null;
    const [log, beans, tastings, notes] = await Promise.all([
      logsRepo.get(id),
      beansRepo.list(),
      tastingsRepo.list(),
      flavorNotesRepo.list(),
    ]);
    if (!log) return null;
    const logTastings = tastings.filter((tasting) => tasting.brewLogId === id);
    const tastingIds = new Set(logTastings.map((tasting) => tasting.id));
    return {
      log,
      bean: beans.find((bean) => bean.id === log.beanId) ?? null,
      tastings: logTastings,
      beanNotes: notes.filter(
        (note) =>
          log.beanId !== null &&
          note.beanId === log.beanId &&
          note.source === "roaster",
      ),
      tastingNotes: notes.filter(
        (note) => note.tastingId !== null && tastingIds.has(note.tastingId),
      ),
    };
  }, [id]);

  if (status === "loading") return <Text type="supporting">불러오는 중…</Text>;
  if (status === "error" || !data) {
    return (
      <VStack gap={2}>
        <Heading level={1}>기록 상세</Heading>
        <Text type="supporting" color="secondary">
          기록을 찾을 수 없어요.
        </Text>
        <Button label="목록으로" onClick={() => navigate("/logs")} />
      </VStack>
    );
  }

  const { log, bean, tastings, beanNotes, tastingNotes } = data;
  const diff = diffPlannedActual(log.plannedSnapshot, log);
  const roasterNotes = groupFlavorNotes(beanNotes).roaster;
  const userNotes = groupFlavorNotes(tastingNotes).user;

  async function handleDelete() {
    await logsRepo.remove(log.id);
    navigate("/logs");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{log.plannedSnapshot?.name ?? "브루 기록"}</Heading>
      <Text type="supporting">
        {[formatDate(log.brewedAt), bean?.name].filter(Boolean).join(" · ")}
      </Text>

      <List hasDividers>
        <Item as="li" label="원두량" endContent={`${log.doseG ?? "—"} g`} />
        <Item as="li" label="물" endContent={`${log.waterG ?? "—"} g`} />
        <Item as="li" label="실제 컵" endContent={`${log.actualCupMl ?? "—"} ml`} />
        <Item as="li" label="TDS" endContent={log.tds ?? "—"} />
        <Item as="li" label="추출수율" endContent={log.extractionYield === null ? "—" : `${log.extractionYield}%`} />
        <Item as="li" label="시간" endContent={log.brewTimeS === null ? "—" : `${log.brewTimeS}s`} />
        <Item as="li" label="브루 평점" endContent={log.rating ?? "—"} />
      </List>

      <Heading level={2}>계획 vs 실제</Heading>
      <List hasDividers>
        {diff.map((row) => (
          <Item
            key={row.key}
            as="li"
            label={row.label}
            description={`계획 ${row.planned ?? "—"}`}
            endContent={`${row.actual ?? "—"}${row.changed ? " · 다름" : ""}`}
          />
        ))}
      </List>

      <Heading level={2}>이번에 바꾼 것</Heading>
      {log.changedVariable ? (
        <>
          <Text>
            {CHANGED_LABELS[log.changedVariable]}
            {log.changedValue ? ` · ${log.changedValue}` : ""}
          </Text>
          {log.changeNote ? <Text type="supporting">{log.changeNote}</Text> : null}
        </>
      ) : (
        <Text type="supporting" color="secondary">
          변수 변경 없이 기록했어요.
        </Text>
      )}
      {log.parentLogId ? (
        <Button
          label="부모 기록 열기"
          variant="ghost"
          onClick={() => navigate(`/logs/${log.parentLogId}`)}
        />
      ) : null}

      <Heading level={2}>테이스팅</Heading>
      {tastings.length === 0 ? (
        <Text type="supporting" color="secondary">
          아직 테이스팅이 없어요.
        </Text>
      ) : null}
      {tastings.map((tasting) => (
        <List key={tasting.id} hasDividers>
          {RATING_FIELDS.map(([key, label]) => (
            <Item
              key={key}
              as="li"
              label={label}
              endContent={tasting[key] ?? "—"}
            />
          ))}
        </List>
      ))}
      <details open>
        <summary>향미 요약</summary>
        <List hasDividers>
          {roasterNotes.length > 0 ? (
            <Item
              as="li"
              label="로스터 표기"
              description={roasterNotes
                .map((note) => `${note.categoryKey} · ${note.detailKey}`)
                .join(", ")}
            />
          ) : null}
          {userNotes.length > 0 ? (
            <Item
              as="li"
              label="내 평가"
              description={userNotes
                .map((note) => `${note.categoryKey} · ${note.detailKey}`)
                .join(", ")}
            />
          ) : null}
        </List>
      </details>
      <Button
        label="한 가지만 바꿔 다시"
        onClick={() => navigate(`/logs/new?from=${log.id}`)}
      />
      <Button
        label="테이스팅 추가"
        onClick={() => navigate(`/logs/${log.id}/tasting`)}
      />

      <ConfirmDeleteButton onConfirm={handleDelete} />
    </VStack>
  );
}

export function TastingFormScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const [ratings, setRatings] = useState<Record<RatingKey, string>>({
    acidity: "3",
    sweetness: "3",
    bitterness: "3",
    body: "3",
    aroma: "3",
    aftertaste: "3",
    overall: "3",
  });
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function toggle(categoryKey: string, detailKey: string) {
    setSelected((previous) => {
      const current = previous[categoryKey] ?? [];
      return {
        ...previous,
        [categoryKey]: current.includes(detailKey)
          ? current.filter((key) => key !== detailKey)
          : [...current, detailKey],
      };
    });
  }

  const selectedCount = Object.values(selected).reduce(
    (total, keys) => total + keys.length,
    0,
  );

  async function handleSave() {
    if (!id || isSaving) return;
    setIsSaving(true);
    const now = new Date().toISOString();
    const tasting: Tasting = {
      ...newSyncFields(undefined, "guest", now),
      brewLogId: id,
      tastedAt: now,
      acidity: clampRating(ratings.acidity),
      sweetness: clampRating(ratings.sweetness),
      bitterness: clampRating(ratings.bitterness),
      body: clampRating(ratings.body),
      aroma: clampRating(ratings.aroma),
      aftertaste: clampRating(ratings.aftertaste),
      overall: clampRating(ratings.overall),
      notes: notes || null,
    };
    const saved = await tastingsRepo.save(tasting);

    let position = 0;
    for (const [categoryKey, detailKeys] of Object.entries(selected)) {
      for (const detailKey of detailKeys) {
        await flavorNotesRepo.save({
          ...newSyncFields(undefined, "guest", now),
          beanId: null,
          tastingId: saved.id,
          categoryKey,
          detailKey,
          source: "user",
          position,
        });
        position += 1;
      }
    }

    setIsSaving(false);
    showToast({ body: "테이스팅을 저장했어요" });
    navigate(`/logs/${id}`);
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>테이스팅</Heading>

      {RATING_FIELDS.map(([key, label]) => (
        <TextInput
          key={key}
          label={`${label} (1-5)`}
          value={ratings[key]}
          onChange={(value) =>
            setRatings((previous) => ({ ...previous, [key]: value }))
          }
          inputMode="numeric"
        />
      ))}

      <Heading level={2}>향미 (내 평가)</Heading>
      {flavorCategories.map((category) => {
        const count = selected[category.key]?.length ?? 0;
        return (
          <details
            key={category.key}
            className="flavor-section"
            style={{ "--flavor-color": category.hex } as CSSProperties}
          >
            <summary>
              {category.ko}{" "}
              <Text type="supporting" color="secondary" as="span">
                선택 {count}
              </Text>
            </summary>
            <VStack gap={0.5}>
              {category.details.map((detail) => (
                <label key={detail.key} className="check">
                  <input
                    type="checkbox"
                    checked={selected[category.key]?.includes(detail.key) ?? false}
                    onChange={() => toggle(category.key, detail.key)}
                  />
                  {detail.ko}
                </label>
              ))}
            </VStack>
          </details>
        );
      })}

      <Text type="supporting" color="secondary">
        선택 {selectedCount}개 · 저장하면 "내 평가"로만 기록돼요.
      </Text>
      <Button
        label="전체 해제"
        size="sm"
        variant="ghost"
        isDisabled={selectedCount === 0}
        onClick={() => setSelected({})}
      />

      <TextArea label="메모" value={notes} onChange={setNotes} rows={3} />

      <Button
        label={isSaving ? "저장 중…" : "저장"}
        variant="primary"
        width="100%"
        isLoading={isSaving}
        onClick={handleSave}
      />
      <Button
        label="취소"
        variant="ghost"
        onClick={() => navigate(id ? `/logs/${id}` : "/logs")}
      />
    </VStack>
  );
}
