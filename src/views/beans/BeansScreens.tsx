import { beanBalance, brewLink, daysSince } from "../../services/brew-workflow";
import { recipesRepo } from "../../data/repositories";
import {displayPlan} from "../../services/recipe-display";
import { validWeight } from "../../services/weight";
import { captures, saveCapture } from "../../repositories/session";
import { localToday, validDate } from "../../services/date-service";
import { saveTogether } from "../../data/repositories";
import { put, remove, type Write } from "../../repositories/repository";
import { t } from "../../i18n";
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
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import {
  FlavorPicker,
  flavorLabel,
  type FlavorSelection,
} from "../../components/FlavorPicker";
import { beansRepo, flavorNotesRepo, logsRepo } from "../../data/repositories";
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
  get very_light() {
    return t("beans.very-light");
  },
  get light() {
    return t("beans.light");
  },
  get medium_light() {
    return t("beans.medium-light");
  },
  get medium() {
    return t("beans.medium");
  },
  get medium_dark() {
    return t("beans.medium-dark");
  },
  get dark() {
    return t("beans.dark");
  },
  get very_dark() {
    return t("beans.very-dark");
  },
};

const STATUS_LABELS: Record<BeanStatus, string> = {
  get active() {
    return t("beans.active");
  },
  get finished() {
    return t("beans.finished");
  },
  get archived() {
    return t("beans.archived");
  },
};

const roastAgeDays = daysSince;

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

  const { data: recent } = useAsyncData(async () => {
    const latest = new Map<string, { date: string; summary: string }>();
    for (const log of await logsRepo.list()) {
      if (!log.beanId || (latest.get(log.beanId)?.date ?? "") >= log.brewedAt) continue;
      const summary = [
        log.doseG && `${log.doseG} g`,
        log.waterG && `${log.waterG} g`,
        log.waterTempC && `${log.waterTempC} °C`,
        log.grindSetting,
      ].filter(Boolean).join(" / ");
      latest.set(log.beanId, { date: log.brewedAt, summary });
    }
    return latest;
  });

  const filteredBeans =
    data?.filter(
      (bean) =>
        bean.name.toLowerCase().includes(query.trim().toLowerCase()) &&
        (statusFilter === "all" || bean.status === statusFilter),
    ) ?? [];

  return (
    <VStack gap={3}>
      <HStack gap={2} className="list-search-row">
        <Heading level={1}>{t("common.beans")}</Heading>
        <Button
          label={t("common.add-beans")}
          variant="secondary"
          onClick={() => navigate("/beans/new")}
        />
      </HStack>
      {status === "ready" && data.length > 0 && (
        <>
          <TextInput
            label={t("common.search-beans")}
            width="100%"
            isLabelHidden
            hasClear
            placeholder={t("common.search-beans")}
            value={query}
            onChange={setQuery}
          />
          <SegmentedControl
            label={t("common.filter-beans-by-status")}
            value={statusFilter}
            onChange={setStatusFilter}
          >
            <SegmentedControlItem value="all" label={t("common.all")} />
            <SegmentedControlItem value="active" label={STATUS_LABELS.active} />
            <SegmentedControlItem value="finished" label={STATUS_LABELS.finished} />
            <SegmentedControlItem value="archived" label={STATUS_LABELS.archived} />
          </SegmentedControl>
        </>
      )}

      {status === "loading" ? (
        <VStack gap={2} aria-hidden="true">
          <Skeleton height={48} />
          <Skeleton height={48} index={1} />
          <Skeleton height={48} index={2} />
        </VStack>
      ) : null}
      {status === "error" && <Button label={t("v2.retry")} onClick={() => window.location.reload()} />}
      {status === "error" ? (
        <Text type="supporting" color="secondary">
          {t("common.could-not-load-beans")}
        </Text>
      ) : null}
      {status === "ready" && data.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title={t("common.no-beans-yet")}
          description={t("common.add-your-first-bag-of-beans")}
        />
      ) : null}
      {status === "ready" && data.length > 0 && filteredBeans.length === 0 ? (
        <VStack gap={2}>
          <Text type="supporting" role="status">{t("common.no-results")}</Text>
          <Button label={t("controls.clear-all")} onClick={() => {
            setQuery("");
            setStatusFilter("all");
          }} />
        </VStack>
      ) : null}
      {status === "ready" && filteredBeans.length > 0 ? (
        <List hasDividers>
          {filteredBeans.map((bean) => (
            <Item
              key={bean.id}
              as="li"
              label={bean.name}
              description={[
                STATUS_LABELS[bean.status],
                roastAgeDays(bean.roastDate) === null
                  ? null
                  : t(
                      "common.roasted-0-days-ago",
                      roastAgeDays(bean.roastDate),
                    ),
                daysSince(bean.openedAt) != null && t("next.opened", Number(daysSince(bean.openedAt))+1),
                bean.roaster,
                recent?.get(bean.id)?.summary && t("brew.last", recent.get(bean.id)?.summary),
              ]
                .filter(Boolean)
                .join(" · ")}
              endContent={bean.isPrimary ? t("common.default") : undefined}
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
    if (!bean || bean.deletedAt) return null;
    const all = await flavorNotesRepo.list();
    const notes = all
      .filter((note) => note.beanId === bean.id && note.source === "roaster")
      .sort((a, b) => a.position - b.position);
    const logs = await logsRepo.list();
    const best=logs.filter(row=>row.beanId===id&&row.rating!=null&&row.plannedSnapshot)
      .sort((a,b)=>Number(b.rating)-Number(a.rating)||b.brewedAt.localeCompare(a.brewedAt))[0];
    const recipe = best?.recipeId ? await recipesRepo.get(best.recipeId) : null;
    return { bean, notes,best, bestRecipe:recipe && !recipe.deletedAt ? recipe : null, balance:beanBalance(bean,logs) };
  }, [id]);

  if (status === "loading")
    return <Text type="supporting">{t("common.loading")}</Text>;
  if (status === "error" || !data) {
    return (
      <VStack gap={2}>
        <Heading level={1}>{t("common.bean-details")}</Heading>
        <Text type="supporting" color="secondary">
          {t("common.could-not-find-these-beans")}
        </Text>
        <Button
          label={t("common.back-to-list")}
          onClick={() => navigate("/beans")}
        />
      </VStack>
    );
  }

  const { bean, notes: roasterNotes } = data;
  const rows: Array<[string, string]> = [
    [t("common.roaster"), bean.roaster ?? "—"],
    [t("common.origin"), bean.origin ?? "—"],
    [t("common.process"), bean.process ?? "—"],
    [
      t("common.roast-level"),
      bean.roastLevel ? ROAST_LABELS[bean.roastLevel] : "—",
    ],
    [t("common.roast-date"), bean.roastDate ?? "—"],
    [t("common.opened-on"), bean.openedAt ?? "—"],
    [t("common.bag-size-g"),bean.bagSizeG == null ? "—" : String(bean.bagSizeG)],
    [t("common.notes"),bean.notes ?? "—"],
  ];

  async function makePrimary() {
    try {
      const all = await beansRepo.list();
      if (!all.some(row => row.id === bean.id && row.status === "active")) return;
      await saveTogether(
        all
          .filter((x) => x.id === bean.id || x.isPrimary)
          .map((x) => put("beans", { ...x, isPrimary: x.id === bean.id })),
      );
      navigate("/beans");
    } catch {
      window.alert(t("log.failed"));
    }
  }
  async function handleDelete() {
    if (!id) return;
    await beansRepo.remove(id,bean.version);
    navigate("/beans");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{bean.name}</Heading>
      <Text type="supporting">
        {[STATUS_LABELS[bean.status], bean.isPrimary && t("common.default")].filter(Boolean).join(" · ")}
      </Text>

      {data.balance !== null && <Text>{t("next.left",data.balance)}</Text>}
      {bean.status === "active" && <Button variant="primary" label={t("next.withBean")} onClick={()=>navigate("/brew?bean="+bean.id)}/>}
      {bean.status === "active" && data.bestRecipe && <Button label={t("next.best")} onClick={()=>navigate(brewLink(data.bestRecipe!.id,bean.id))}/>}
      {data.best&&<Button variant="ghost" label={t("pour.best",data.best.rating,displayPlan(data.best.plannedSnapshot)?.name)}
        onClick={()=>navigate("/logs/"+data.best.id)}/>}
      {bean.status === "active" && <Button variant="secondary" label={t("review.log")} onClick={()=>navigate("/logs/new?bean="+bean.id)} />}
      <List hasDividers>
        {rows.filter(([,value])=>value!=="—").map(([label, value]) => (
          <Item key={label} as="li" label={label} endContent={value} />
        ))}
      </List>

      {roasterNotes.length > 0 && <>
        <Heading level={2}>{t("common.roasters-flavor-notes")}</Heading>
        <HStack wrap="wrap" gap={2} className="flavor-summary">
          {roasterNotes.map((note) => (
            <Text
              as="span"
              key={note.id}
              className="flavor-chip flavor-chip--static"
            >
              {flavorLabel(note.categoryKey, note.detailKey)}
            </Text>
          ))}
        </HStack>
      </>}

      <Button
        label={t("v2.history")}
        onClick={() => navigate("/logs?bean=" + bean.id)}
      />
      {bean.status === "active" && !bean.isPrimary && (
        <Button label={t("v2.primary")} onClick={makePrimary} />
      )}
      <Button
        label={t("common.edit")}
        onClick={() => navigate(`/beans/${bean.id}/edit`)}
      />
      <ConfirmDeleteButton subject={bean.name} onConfirm={handleDelete} />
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
  const [params] = useSearchParams();
  const quick = params.get("returnTo") === "quick-log";
  const { id } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const isNew = id === undefined;
  const [editForm, setEditForm] = useState(EMPTY_BEAN_FORM);
  const [draft, setDraft, clearDraft] = useDraft(
    "bean-form:new",
    EMPTY_BEAN_FORM,
  );
  const firstName = useLocation().state?.firstName;
  const [prefill, setPrefill] = useState(() =>
    quick && !draft.name && typeof firstName === "string" ? firstName : "");
  const form = isNew ? (prefill ? {...draft, name: prefill} : draft) : editForm;
  const setForm = isNew ? setDraft : setEditForm;
  const [unavailable, setUnavailable] = useState(false);
  const [original, setOriginal] = useState<Bean>();
  const [ready, setReady] = useState(id === undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [flavors, setFlavors] = useState<FlavorSelection>({});
  const [existingNotes, setExistingNotes] = useState<FlavorNote[]>([]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    beansRepo.get(id).then(async (bean) => {
      if (cancelled) return;
      if (!bean || bean.deletedAt) {
        setUnavailable(true);
        return;
      }
      setOriginal(bean);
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
    }).catch(() => {
      if (!cancelled) setUnavailable(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  function update(key: keyof typeof form, value: string) {
    if (prefill) setPrefill("");
    setForm((previous) => ({ ...previous, ...(prefill ? {name: prefill} : {}), [key]: value }));
  }

  const invalidRoast = !!form.roastDate && !validDate(form.roastDate);
  const invalidOpened = !!form.openedAt && !validDate(form.openedAt);
  const invalidSize = !validWeight(form.bagSizeG);
  const canSave = !!form.name.trim() && !invalidRoast && !invalidOpened && !invalidSize;
  async function handleSave() {
    if (!canSave || isSaving) return;
    setIsSaving(true);
    let savedId: string;
    try {
      const existing = original;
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
        bagSizeG: form.bagSizeG ? Number(form.bagSizeG) : null,
        status: toBeanStatus(form.status),
        isPrimary: form.status === "active" && (existing?.isPrimary ?? false),
        notes: form.notes || null,
      };
      const writes: Write[] = [put("beans", bean)];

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
          writes.push(remove("flavor_notes", note.id,note.version));
        }
      }
      for (const [position, entry] of desired.entries()) {
        const key = `${entry.categoryKey}|${entry.detailKey}`;
        const existing = existingByKey.get(key);
        writes.push(
          put("flavor_notes", {
            ...(existing ?? newSyncFields(undefined, "guest", now)),
            beanId: bean.id,
            tastingId: null,
            categoryKey: entry.categoryKey,
            detailKey: entry.detailKey,
            source: "roaster",
            position,
          }),
        );
      }
      await saveTogether(writes);
      savedId = bean.id;
    } catch {
      setIsSaving(false);
      showToast({ body: t("log.failed") });
      return;
    }
    if (isNew) clearDraft();
    if (!id && quick) {
      const draft = captures().find((x) => x.id === params.get("draft"));
      if (draft) saveCapture({ ...draft, beanId: savedId });
      navigate(
        draft ? "/logs/new?draft=" + draft.id : "/logs/new?bean=" + savedId,
        { replace: true, state: { createdBean: true } },
      );
      return;
    }
    showToast({ body: t("common.beans-saved") });
    navigate(`/beans/${savedId}`);
  }

  if (unavailable) return (
    <VStack gap={2}>
      <Heading level={1}>{t("v2.missing")}</Heading>
      <Button label={t("common.back-to-list")} onClick={() => navigate("/beans")} />
    </VStack>
  );
  if (!ready) return <Text type="supporting">{t("common.loading")}</Text>;

  return (
    <VStack gap={3}>
      <Heading level={1}>
        {id ? t("common.edit-beans") : t("common.add-beans")}
      </Heading>

      <TextInput
        label={t("common.name")}
        value={form.name}
        onChange={(value) => update("name", value)}
        isRequired
      />
      <TextInput
        label={t("common.roaster")}
        value={form.roaster}
        onChange={(value) => update("roaster", value)}
      />
      <Collapsible defaultIsOpen={false} trigger={t("v2.origin")}>
        <VStack gap={2}>
          <TextInput
            label={t("common.origin")}
            value={form.origin}
            onChange={(value) => update("origin", value)}
          />
          <TextInput
            label={t("common.process")}
            value={form.process}
            onChange={(value) => update("process", value)}
          />
          <Selector
            placeholder={t("common.choose")}
            searchPlaceholder={t("common.search")}
            emptyText={t("common.no-options")}
            emptySearchText={t("common.no-results-alt")}
            label={t("common.roast-level")}
            options={ROAST_LEVELS.map((level) => ({
              value: level,
              label: ROAST_LABELS[level],
            }))}
            value={form.roastLevel || null}
            hasClear
            onChange={(value) => update("roastLevel", value ?? "")}
          />
        </VStack>
      </Collapsible>
      <Collapsible defaultIsOpen={!isNew || !!form.roastDate || !!form.openedAt || !!form.bagSizeG} trigger={t("review.bag")}>
      <VStack gap={2}>
      <HStack gap={2} className="brew-date">
        <TextInput
        label={t("common.roast-date")}
        status={invalidRoast ? {type:"error", message:t("form.date")} : undefined}
        value={form.roastDate}
        onChange={(value) => update("roastDate", value)}
        placeholder="YYYY-MM-DD"
        width="100%"
      />
        <Button label={t("brew.today")} onClick={() => update("roastDate", localToday())} />
      </HStack>
      <HStack gap={2} className="brew-date">
        <TextInput
        label={t("common.opened-on")}
        status={invalidOpened ? {type:"error", message:t("form.date")} : undefined}
        value={form.openedAt}
        onChange={(value) => update("openedAt", value)}
        placeholder="YYYY-MM-DD"
        width="100%"
      />
        <Button label={t("brew.today")} onClick={() => update("openedAt", localToday())} />
      </HStack>
      <TextInput
        label={t("common.bag-size-g")}
        status={invalidSize ? {type:"error", message:t("weight.invalid")} : undefined}
        value={form.bagSizeG}
        onChange={(value) => update("bagSizeG", value)}
        inputMode="decimal"
      />
      <Selector
        placeholder={t("common.choose")}
        searchPlaceholder={t("common.search")}
        emptyText={t("common.no-options")}
        emptySearchText={t("common.no-results-alt")}
        label={t("common.status")}
        options={BEAN_STATUSES.map((status) => ({
          value: status,
          label: STATUS_LABELS[status],
        }))}
        value={form.status}
        hasClear
        onChange={(value) => update("status", value ?? "active")}
      />
      </VStack>
      </Collapsible>
      <Collapsible defaultIsOpen={false} trigger={t("common.notes")}>
        <TextArea
        label={t("common.notes")}
        value={form.notes}
        onChange={(value) => update("notes", value)}
        rows={3}
      />
      </Collapsible>

      <Heading level={2}>{t("common.roasters-flavor-notes")}</Heading>

      <Collapsible
        defaultIsOpen={false}
        trigger={t(
          "common.choose-flavors-0-selected",
          Object.values(flavors).reduce(
            (total, keys) => total + keys.length,
            0,
          ),
        )}
      >
        <FlavorPicker selected={flavors} onChange={setFlavors} />
      </Collapsible>

      <HStack className="action-bar">
        <Button
          label={isSaving ? t("common.saving") : t("common.save")}
          variant="primary"
          width="min(100%, var(--brew-submit-width))"
          isLoading={isSaving}
          isDisabled={!canSave || isSaving}
          onClick={handleSave}
        />
      </HStack>
      <Button
        label={t("common.cancel")}
        variant="ghost"
        onClick={() =>
          quick ? navigate(-1) : navigate(id ? `/beans/${id}` : "/beans")
        }
      />
    </VStack>
  );
}
