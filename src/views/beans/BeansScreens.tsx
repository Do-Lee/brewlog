import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useToast } from "@astryxdesign/core/Toast";
import { useNavigate, useParams } from "react-router-dom";

import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import {
  FlavorPicker,
  flavorLabel,
  type FlavorSelection,
} from "../../components/FlavorPicker";
import { beansRepo, flavorNotesRepo } from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { useDraft } from "../../hooks/use-draft";
import { newSyncFields } from "../../models/entity";
import { flavorCategories } from "../../models/flavor-catalog";
import type {
  Bean,
  BeanStatus,
  FlavorNote,
  RoastLevel,
} from "../../models/types";
import { BEAN_STATUSES, ROAST_LEVELS } from "../../models/types";

const ROAST_LABELS: Record<RoastLevel, string> = {
  very_light: "매우 라이트",
  light: "라이트",
  medium_light: "미디엄 라이트",
  medium: "미디엄",
  medium_dark: "미디엄 다크",
  dark: "다크",
  very_dark: "매우 다크",
};

const STATUS_LABELS: Record<BeanStatus, string> = {
  active: "활성",
  finished: "종료",
  archived: "보관",
};

function roastAgeDays(roastDate: string | null): number | null {
  if (!roastDate) return null;
  const days = Math.round(
    (Date.now() - new Date(roastDate).getTime()) / 86_400_000,
  );
  return Number.isFinite(days) ? Math.max(0, days) : null;
}

function toRoastLevel(value: string): RoastLevel | null {
  return ROAST_LEVELS.includes(value as RoastLevel)
    ? (value as RoastLevel)
    : null;
}

function toBeanStatus(value: string): BeanStatus {
  return BEAN_STATUSES.includes(value as BeanStatus)
    ? (value as BeanStatus)
    : "active";
}

export function BeansListScreen() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { status, data } = useAsyncData(() => beansRepo.list());

  const filteredBeans =
    data?.filter(
      (bean) =>
        bean.name.toLowerCase().includes(query.trim().toLowerCase()) &&
        (statusFilter === "all" || bean.status === statusFilter),
    ) ?? [];

  return (
    <VStack gap={3}>
      <Heading level={1}>원두</Heading>
      <HStack gap={2} className="list-search-row">
        <TextInput
          label="원두 검색"
          width="100%"
          isLabelHidden
          hasClear
          placeholder="원두 검색"
          value={query}
          onChange={setQuery}
        />
        <Button
          label="원두 추가"
          variant="primary"
          onClick={() => navigate("/beans/new")}
        />
      </HStack>
      <SegmentedControl
        label="원두 상태 필터"
        value={statusFilter}
        onChange={setStatusFilter}
      >
        <SegmentedControlItem value="all" label="전체" />
        <SegmentedControlItem value="active" label={STATUS_LABELS.active} />
        <SegmentedControlItem value="finished" label={STATUS_LABELS.finished} />
        <SegmentedControlItem value="archived" label={STATUS_LABELS.archived} />
      </SegmentedControl>

      {status === "loading" ? (
        <VStack gap={2} aria-hidden="true">
          <Skeleton height={48} />
          <Skeleton height={48} index={1} />
          <Skeleton height={48} index={2} />
        </VStack>
      ) : null}
      {status === "error" ? (
        <Text type="supporting" color="secondary">
          원두를 불러오지 못했어요.
        </Text>
      ) : null}
      {status === "ready" && data.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title="아직 원두가 없어요"
          description="첫 원두를 등록해 보세요."
        />
      ) : null}
      {status === "ready" && data.length > 0 && filteredBeans.length === 0 ? (
        <Text type="supporting" color="secondary">
          검색 결과가 없어요.
        </Text>
      ) : null}
      {status === "ready" && filteredBeans.length > 0 ? (
        <List hasDividers>
          {filteredBeans.map((bean) => (
            <Item
              key={bean.id}
              as="li"
              label={bean.name}
              description={[
                bean.roaster,
                STATUS_LABELS[bean.status],
                roastAgeDays(bean.roastDate) === null
                  ? null
                  : `로스팅 ${roastAgeDays(bean.roastDate)}일`,
              ]
                .filter(Boolean)
                .join(" · ")}
              endContent={bean.isPrimary ? "대표" : undefined}
              href={`/beans/${bean.id}`}
            />
          ))}
        </List>
      ) : null}
    </VStack>
  );
}

export function BeanDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { status, data } = useAsyncData(async () => {
    if (!id) return null;
    const bean = await beansRepo.get(id);
    if (!bean) return null;
    const all = await flavorNotesRepo.list();
    const notes = all
      .filter((note) => note.beanId === bean.id && note.source === "roaster")
      .sort((a, b) => a.position - b.position);
    return { bean, notes };
  }, [id]);

  if (status === "loading") return <Text type="supporting">불러오는 중…</Text>;
  if (status === "error" || !data) {
    return (
      <VStack gap={2}>
        <Heading level={1}>원두 상세</Heading>
        <Text type="supporting" color="secondary">
          원두를 찾을 수 없어요.
        </Text>
        <Button label="목록으로" onClick={() => navigate("/beans")} />
      </VStack>
    );
  }

  const { bean, notes: roasterNotes } = data;
  const rows: Array<[string, string]> = [
    ["로스터", bean.roaster ?? "—"],
    ["원산지", bean.origin ?? "—"],
    ["프로세스", bean.process ?? "—"],
    ["로스팅 레벨", bean.roastLevel ? ROAST_LABELS[bean.roastLevel] : "—"],
    ["로스팅일", bean.roastDate ?? "—"],
    ["개봉일", bean.openedAt ?? "—"],
    ["상태", STATUS_LABELS[bean.status]],
  ];

  async function handleDelete() {
    if (!id) return;
    await beansRepo.remove(id);
    navigate("/beans");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{bean.name}</Heading>
      <Text type="supporting">
        {[bean.roaster, bean.origin, bean.process].filter(Boolean).join(" · ")}
      </Text>

      <List hasDividers>
        {rows.map(([label, value]) => (
          <Item key={label} as="li" label={label} endContent={value} />
        ))}
      </List>

      <Heading level={2}>로스터 표기 향미</Heading>
      {roasterNotes.length === 0 ? (
        <Text type="supporting" color="secondary">
          로스터 표기 향미가 없어요.
        </Text>
      ) : (
        <div className="flavor-summary">
          {roasterNotes.map((note) => (
            <span
              key={note.id}
              className="flavor-chip flavor-chip--static"
            >
              {flavorLabel(note.categoryKey, note.detailKey)}
            </span>
          ))}
        </div>
      )}

      <Button
        label="편집"
        onClick={() => navigate(`/beans/${bean.id}/edit`)}
      />
      <ConfirmDeleteButton onConfirm={handleDelete} />
    </VStack>
  );
}

const EMPTY_BEAN_FORM = {
  name: "",
  roaster: "",
  origin: "",
  process: "",
  roastLevel: "",
  roastDate: "",
  openedAt: "",
  bagSizeG: "",
  status: "active",
  notes: "",
};

export function BeanFormScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const isNew = id === undefined;
  const [editForm, setEditForm] = useState(EMPTY_BEAN_FORM);
  const [draft, setDraft, clearDraft] = useDraft("bean-form:new", EMPTY_BEAN_FORM);
  const form = isNew ? draft : editForm;
  const setForm = isNew ? setDraft : setEditForm;
  const [ready, setReady] = useState(id === undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [flavors, setFlavors] = useState<FlavorSelection>({});
  const [existingNotes, setExistingNotes] = useState<FlavorNote[]>([]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    beansRepo.get(id).then(async (bean) => {
      if (!bean || cancelled) return;
      const all = await flavorNotesRepo.list();
      if (cancelled) return;
      const notes = all
        .filter((note) => note.beanId === bean.id && note.source === "roaster")
        .sort((a, b) => a.position - b.position);
      setExistingNotes(notes);
      const selection: FlavorSelection = {};
      for (const note of notes) {
        selection[note.categoryKey] = [
          ...(selection[note.categoryKey] ?? []),
          note.detailKey,
        ];
      }
      setFlavors(selection);
      setForm({
        name: bean.name,
        roaster: bean.roaster ?? "",
        origin: bean.origin ?? "",
        process: bean.process ?? "",
        roastLevel: bean.roastLevel ?? "",
        roastDate: bean.roastDate ?? "",
        openedAt: bean.openedAt ?? "",
        bagSizeG: bean.bagSizeG === null ? "" : String(bean.bagSizeG),
        status: bean.status,
        notes: bean.notes ?? "",
      });
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  function update(key: keyof typeof form, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSave() {
    if (!form.name.trim() || isSaving) return;
    setIsSaving(true);
    const existing = id ? await beansRepo.get(id) : undefined;
    const now = new Date().toISOString();
    const bean: Bean = {
      ...(existing ?? newSyncFields(undefined, "guest", now)),
      name: form.name.trim(),
      roaster: form.roaster || null,
      origin: form.origin || null,
      process: form.process || null,
      roastLevel: toRoastLevel(form.roastLevel),
      roastDate: form.roastDate || null,
      openedAt: form.openedAt || null,
      bagSizeG: (() => {
        const parsed = Number(form.bagSizeG);
        return form.bagSizeG && Number.isFinite(parsed) && parsed > 0
          ? parsed
          : null;
      })(),
      status: toBeanStatus(form.status),
      isPrimary: existing?.isPrimary ?? false,
      notes: form.notes || null,
    };
    const saved = await beansRepo.save(bean);

    // Roaster flavors are a separate source from user evaluations: diff
    // against this bean's existing roaster notes only.
    const desired = flavorCategories.flatMap((category) =>
      (flavors[category.key] ?? []).map((detailKey) => ({
        categoryKey: category.key,
        detailKey,
      })),
    );
    const desiredKeys = new Set(
      desired.map((entry) => `${entry.categoryKey}|${entry.detailKey}`),
    );
    const existingByKey = new Map(
      existingNotes.map((note) => [
        `${note.categoryKey}|${note.detailKey}`,
        note,
      ]),
    );
    for (const note of existingNotes) {
      if (!desiredKeys.has(`${note.categoryKey}|${note.detailKey}`)) {
        await flavorNotesRepo.remove(note.id);
      }
    }
    for (const [position, entry] of desired.entries()) {
      const key = `${entry.categoryKey}|${entry.detailKey}`;
      const existing = existingByKey.get(key);
      await flavorNotesRepo.save({
        ...(existing ?? newSyncFields(undefined, "guest", now)),
        beanId: saved.id,
        tastingId: null,
        categoryKey: entry.categoryKey,
        detailKey: entry.detailKey,
        source: "roaster",
        position,
      });
    }

    if (isNew) clearDraft();
    showToast({ body: "원두를 저장했어요" });
    navigate(`/beans/${saved.id}`);
  }

  if (!ready) return <Text type="supporting">불러오는 중…</Text>;

  return (
    <VStack gap={3}>
      <Heading level={1}>{id ? "원두 편집" : "원두 추가"}</Heading>

      <TextInput
        label="이름"
        value={form.name}
        onChange={(value) => update("name", value)}
        isRequired
      />
      <TextInput
        label="로스터"
        value={form.roaster}
        onChange={(value) => update("roaster", value)}
      />
      <TextInput
        label="원산지"
        value={form.origin}
        onChange={(value) => update("origin", value)}
      />
      <TextInput
        label="프로세스"
        value={form.process}
        onChange={(value) => update("process", value)}
      />
      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="로스팅 레벨"
        options={ROAST_LEVELS.map((level) => ({
          value: level,
          label: ROAST_LABELS[level],
        }))}
        value={form.roastLevel || null}
        hasClear
        onChange={(value) => update("roastLevel", value ?? "")}
      />
      <TextInput
        label="로스팅일"
        value={form.roastDate}
        onChange={(value) => update("roastDate", value)}
        placeholder="YYYY-MM-DD"
        inputMode="numeric"
      />
      <TextInput
        label="개봉일"
        value={form.openedAt}
        onChange={(value) => update("openedAt", value)}
        placeholder="YYYY-MM-DD"
        inputMode="numeric"
      />
      <TextInput
        label="봉지 용량 (g)"
        value={form.bagSizeG}
        onChange={(value) => update("bagSizeG", value)}
        inputMode="decimal"
      />
      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="상태"
        options={BEAN_STATUSES.map((status) => ({
          value: status,
          label: STATUS_LABELS[status],
        }))}
        value={form.status}
        hasClear
        onChange={(value) => update("status", value ?? "active")}
      />
      <TextArea
        label="메모"
        value={form.notes}
        onChange={(value) => update("notes", value)}
        rows={3}
      />

      <Heading level={2}>로스터 표기 향미</Heading>
      <Text type="supporting" color="secondary">
        로스터 라벨에 적힌 향미를 골라요. 내 평가와 구분해 저장돼요.
      </Text>
      <Collapsible
        defaultIsOpen={false}
        trigger={`향미 고르기 (선택 ${Object.values(flavors).reduce((total, keys) => total + keys.length, 0)}개)`}
      >
        <FlavorPicker selected={flavors} onChange={setFlavors} />
      </Collapsible>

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
        onClick={() => navigate(id ? `/beans/${id}` : "/beans")}
      />
    </VStack>
  );
}
