import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate, useParams } from "react-router-dom";

import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import { equipmentRepo } from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { useDraft } from "../../hooks/use-draft";
import { newSyncFields } from "../../models/entity";
import type { Equipment, EquipmentType } from "../../models/types";
import { EQUIPMENT_TYPES } from "../../models/types";

const TYPE_LABELS: Record<EquipmentType, string> = {
  grinder: "그라인더",
  dripper: "드리퍼",
  filter: "필터",
  scale: "스케일",
  kettle: "케틀",
  server: "서버",
  other: "기타",
};

function toEquipmentType(value: string | null): EquipmentType {
  return EQUIPMENT_TYPES.includes(value as EquipmentType)
    ? (value as EquipmentType)
    : "other";
}

export function EquipmentListScreen() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { status, data } = useAsyncData(() => equipmentRepo.list());

  const filteredEquipment =
    data?.filter((equipment) =>
      equipment.name.toLowerCase().includes(query.trim().toLowerCase()),
    ) ?? [];

  return (
    <VStack gap={3}>
      <Heading level={1}>장비</Heading>
      <HStack gap={2} className="list-search-row">
        <TextInput
          label="장비 검색"
          width="100%"
          isLabelHidden
          hasClear
          placeholder="장비 검색"
          value={query}
          onChange={setQuery}
        />
        <Button
          label="추가"
          variant="primary"
          onClick={() => navigate("/equipment/new")}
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
          장비를 불러오지 못했어요.
        </Text>
      ) : null}
      {status === "ready" && data.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title="아직 장비가 없어요"
          description="그라인더부터 등록해 보세요."
        />
      ) : null}
      {status === "ready" && data.length > 0 && filteredEquipment.length === 0 ? (
        <Text type="supporting" color="secondary">
          검색 결과가 없어요.
        </Text>
      ) : null}
      {status === "ready" && filteredEquipment.length > 0 ? (
        <List hasDividers>
          {filteredEquipment.map((equipment) => (
            <Item
              key={equipment.id}
              as="li"
              label={equipment.name}
              description={[TYPE_LABELS[equipment.type], equipment.brand]
                .filter(Boolean)
                .join(" · ")}
              endContent={equipment.isPrimary ? "대표" : undefined}
              href={`/equipment/${equipment.id}/edit`}
            />
          ))}
        </List>
      ) : null}
    </VStack>
  );
}

export function EquipmentFormScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === undefined;
  const [editForm, setEditForm] = useState({
    type: "grinder" as EquipmentType,
    name: "",
    brand: "",
    model: "",
    notes: "",
    isPrimary: false,
  });
  const [draftForm, setDraftForm, clearDraftForm] = useDraft("equipment-form:new", {
    type: "grinder" as EquipmentType,
    name: "",
    brand: "",
    model: "",
    notes: "",
    isPrimary: false,
  });
  const form = isNew ? draftForm : editForm;
  const setForm = isNew ? setDraftForm : setEditForm;
  const [ready, setReady] = useState(id === undefined);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    equipmentRepo.get(id).then((equipment) => {
      if (!equipment || cancelled) return;
      setForm({
        type: equipment.type,
        name: equipment.name,
        brand: equipment.brand ?? "",
        model: equipment.model ?? "",
        notes: equipment.notes ?? "",
        isPrimary: equipment.isPrimary,
      });
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSave() {
    if (!form.name.trim()) return;
    const existing = id ? await equipmentRepo.get(id) : undefined;
    const now = new Date().toISOString();
    const equipment: Equipment = {
      ...(existing ?? newSyncFields(undefined, "guest", now)),
      type: form.type,
      name: form.name.trim(),
      brand: form.brand || null,
      model: form.model || null,
      notes: form.notes || null,
      isPrimary: form.isPrimary,
    };
    await equipmentRepo.save(equipment);
    if (isNew) clearDraftForm();
    navigate("/equipment");
  }

  async function handleDelete() {
    if (!id) return;
    await equipmentRepo.remove(id);
    navigate("/equipment");
  }

  if (!ready) return <Text type="supporting">불러오는 중…</Text>;

  return (
    <VStack gap={3}>
      <Heading level={1}>{id ? "장비 편집" : "장비 추가"}</Heading>

      <Selector
        placeholder="선택하세요"
        searchPlaceholder="검색"
        emptyText="옵션이 없어요"
        emptySearchText="검색 결과가 없어요"
        label="유형"
        options={EQUIPMENT_TYPES.map((type) => ({
          value: type,
          label: TYPE_LABELS[type],
        }))}
        value={form.type}
        onChange={(value) => update("type", toEquipmentType(value))}
      />
      <TextInput
        label="이름"
        value={form.name}
        onChange={(value) => update("name", value)}
        isRequired
      />
      <TextInput
        label="브랜드"
        value={form.brand}
        onChange={(value) => update("brand", value)}
      />
      <TextInput
        label="모델"
        value={form.model}
        onChange={(value) => update("model", value)}
      />
      <TextArea
        label="메모"
        value={form.notes}
        onChange={(value) => update("notes", value)}
        rows={2}
      />
      <CheckboxInput
        label="이 유형의 대표 장비로 지정"
        value={form.isPrimary}
        onChange={(checked) => update("isPrimary", checked)}
      />

      <div className="action-bar">
        <Button
          label="저장"
          variant="primary"
          width="min(100%, 360px)"
          isDisabled={!form.name.trim()}
          onClick={handleSave}
        />
      </div>
      <Button label="취소" variant="ghost" onClick={() => navigate("/equipment")} />
      {id ? <ConfirmDeleteButton onConfirm={handleDelete} /> : null}
    </VStack>
  );
}
