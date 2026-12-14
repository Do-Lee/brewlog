import {Presets} from "../../components/SupplyPicker";
import {equipmentOptions} from "../../services/supply-options";
import { t } from "../../i18n";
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
  get grinder() { return t("equipment.grinder"); },
  get dripper() { return t("equipment.dripper"); },
  get filter() { return t("equipment.filter"); },
  get scale() { return t("equipment.scale"); },
  get kettle() { return t("equipment.kettle"); },
  get server() { return t("equipment.server"); },
  get other() { return t("equipment.other"); },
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
      <HStack gap={2} className="list-search-row">
        <Heading level={1}>{t("equipment.equipment")}</Heading>
        <Button
          label={t("equipment.add")}
          variant="secondary"
          onClick={() => navigate("/equipment/new")}
        />
      </HStack>
      {status === "ready" && data.length > 0 && (
        <>
        <TextInput
          label={t("equipment.search-equipment")}
          width="100%"
          isLabelHidden
          hasClear
          placeholder={t("equipment.search-equipment")}
          value={query}
          onChange={setQuery}
        />
        </>
      )}

      {status === "loading" ? (
        <VStack gap={2} aria-hidden="true">
          <Skeleton height={48} />
          <Skeleton height={48} index={1} />
          <Skeleton height={48} index={2} />
        </VStack>
      ) : null}
      {status==="error"&&<Button label={t("v2.retry")} onClick={()=>window.location.reload()}/>}
      {status === "error" ? (
        <Text type="supporting" color="secondary">
          {t("equipment.could-not-load-equipment")}
        </Text>
      ) : null}
      {status === "ready" && data.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title={t("equipment.no-equipment-yet")}
          description={t("equipment.start-by-adding-your-grinder")}
        />
      ) : null}
      {status === "ready" && data.length > 0 && filteredEquipment.length === 0 ? (
        <Text type="supporting" color="secondary">
          {t("common.no-results")}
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
              endContent={equipment.isPrimary ? t("common.default") : undefined}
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
  const products=equipmentOptions(form.type);
  const selected=products.find(p=>p.name===form.name&&p.brand===form.brand&&p.model===form.model);
  const setForm = isNew ? setDraftForm : setEditForm;
  const [unavailable, setUnavailable] = useState(false);
  const [original, setOriginal] = useState<Equipment>();
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(id === undefined);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    equipmentRepo.get(id).then((equipment) => {
      if (cancelled) return;
        if (!equipment || equipment.deletedAt) {
          setUnavailable(true);
          return;
        }
      setOriginal(equipment);
      setForm({
        type: equipment.type,
        name: equipment.name,
        brand: equipment.brand ?? "",
        model: equipment.model ?? "",
        notes: equipment.notes ?? "",
        isPrimary: equipment.isPrimary,
      });
      setReady(true);
    }).catch(() => {
      if (!cancelled) setUnavailable(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  async function handleSave() {
    if (!form.name.trim() || isSaving) return;
    setIsSaving(true);
    setFailed(false);
    const existing = original;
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
    try {
      await equipmentRepo.save(equipment);
    } catch {
      setFailed(true);
      setIsSaving(false);
      return;
    }
    if (isNew) clearDraftForm();
    navigate("/equipment");
  }

  async function handleDelete() {
    if (!id) return;
    if (!original) return;
    await equipmentRepo.remove(id,original.version);
    navigate("/equipment");
  }

  if (unavailable) return (
    <VStack gap={2}>
      <Heading level={1}>{t("v2.missing")}</Heading>
      <Button label={t("common.back-to-list")} onClick={() => navigate("/equipment")} />
    </VStack>
  );
  if (!ready) return <Text type="supporting">{t("common.loading")}</Text>;

  return (
    <VStack gap={3}>
      <Heading level={1}>{id ? t("equipment.edit-equipment") : t("equipment.add-equipment")}</Heading>

      <Selector
        placeholder={t("common.choose")}
        searchPlaceholder={t("common.search")}
        emptyText={t("common.no-options")}
        emptySearchText={t("common.no-results-alt")}
        label={t("equipment.type")}
        options={EQUIPMENT_TYPES.map((type) => ({
          value: type,
          label: TYPE_LABELS[type],
        }))}
        value={form.type}
        onChange={(value) => setForm(prev=>({...prev,type:toEquipmentType(value),...(selected&&value!==form.type?{name:"",brand:"",model:""}:{})}))}
      />
      <Presets label={t("supply.product")} names={products.map(p=>p.name)} value={selected?.name??""}
        choose={name=>setForm(prev=>({...prev,...(products.find(p=>p.name===name)??(selected?{name:"",brand:"",model:""}:{}))}))}/>
      <TextInput
        label={t("common.name")}
        value={form.name}
        onChange={(value) => update("name", value)}
        isRequired
      />
      <TextInput
        label={t("equipment.brand")}
        value={form.brand}
        onChange={(value) => update("brand", value)}
      />
      <TextInput
        label={t("equipment.model")}
        value={form.model}
        onChange={(value) => update("model", value)}
      />
      <TextArea
        label={t("common.notes")}
        value={form.notes}
        onChange={(value) => update("notes", value)}
        rows={2}
      />
      <CheckboxInput
        label={t("equipment.set-as-default-for-this-type")}
        value={form.isPrimary}
        onChange={(checked) => update("isPrimary", checked)}
      />

      {failed && <Text role="alert">{t("log.failed")}</Text>}
      <HStack className="action-bar">
        <Button
          label={t("common.save")}
          variant="primary"
          width="min(100%, var(--brew-submit-width))"
          isLoading={isSaving}
          isDisabled={isSaving || !form.name.trim()}
          onClick={handleSave}
        />
      </HStack>
      <Button label={t("common.cancel")} variant="ghost" onClick={() => navigate("/equipment")} />
      {id ? <ConfirmDeleteButton subject={original?.name ?? form.name} onConfirm={handleDelete} /> : null}
    </VStack>
  );
}
