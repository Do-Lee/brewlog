import {formatDuration} from "../../services/timer-service";
import { StarRating } from "../../components/ui/toggle";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { validRating } from "../../services/log-service";
import { displayPlan, icedPlan } from "../../services/recipe-display";
import { HStack } from "@astryxdesign/core/HStack";
import { saveTogether } from "../../data/repositories";
import { put, type Write } from "../../repositories/repository";
import { localeTag, t } from "../../i18n";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";

import { VStack } from "@astryxdesign/core/VStack";
import { useToast } from "@astryxdesign/core/Toast";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import { IntensityPicker, QuickFlavors } from "../../components/TasteInputs";
import { intensityKeys, tasteHistory, type IntensityValues } from "../../services/taste-service";
import { flavorLabel } from "../../components/FlavorPicker";
import {
  beansRepo,
  flavorNotesRepo,
  logsRepo,
  tastingsRepo,
} from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { newSyncFields } from "../../models/entity";
import { flavorCategories } from "../../models/flavor-catalog";
import type { Tasting } from "../../models/types";
import { groupFlavorNotes } from "../../services/flavor-service";
import { diffPlannedActual } from "../../services/overrides-service";

const ratingKeys = [...intensityKeys, "overall"] as const;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(localeTag(), {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function clampRating(value?: string): number | null {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) return null;
  return parsed;
}

export function LogDetailScreen() {
  const tasted = useLocation().state?.tasted;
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
    if (!log || log.deletedAt) return null;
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

  if (status === "loading")
    return <Text type="supporting">{t("common.loading")}</Text>;
  if (status === "error" || !data) {
    return (
      <VStack gap={2}>
        <Heading level={1}>{t("tasting.log-details")}</Heading>
        <Text type="supporting" color="secondary">
          {t("tasting.could-not-find-this-log")}
        </Text>
        <Button
          label={t("common.back-to-list")}
          onClick={() => navigate("/logs")}
        />
      </VStack>
    );
  }

  const { log, bean, tastings, beanNotes, tastingNotes } = data;
  const diff = diffPlannedActual(displayPlan(log.plannedSnapshot), log);
  const byPosition = (a: { position: number }, b: { position: number }) =>
    a.position - b.position;
  const roasterNotes = [...groupFlavorNotes(beanNotes).roaster].sort(
    byPosition,
  );
  const userNotes = [...groupFlavorNotes(tastingNotes).user].sort(byPosition);

  async function handleDelete() {
    await logsRepo.remove(log.id,log.version);
    navigate("/logs");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>
        {bean?.name ?? displayPlan(log.plannedSnapshot)?.name ?? t("home.brew-log")}
      </Heading>
      <Text type="supporting">
        {[formatDate(log.brewedAt), displayPlan(log.plannedSnapshot)?.name].filter(Boolean).join(" · ")}
      </Text>

      {icedPlan(log.plannedSnapshot) && <Text type="supporting">{icedPlan(log.plannedSnapshot)}</Text>}
      {tasted && <Text role="status">{t("tasting.tasting-saved")}</Text>}
      {log.notes && <Text>{log.notes}</Text>}
      <Button
        label={t("tasting.add-tasting")}
        onClick={() => navigate(`/logs/${log.id}/tasting`)}
      />
      <Button
        variant="ghost"
        label={t("tasting.repeat-with-one-change")}
        onClick={() => navigate(`/logs/new?from=${log.id}`)}
      />

      {log.parentLogId && (
        <Button
          label={t("v2.compare")}
          variant="ghost"
          onClick={() =>
            navigate(`/compare?base=${log.parentLogId}&candidate=${log.id}`)
          }
        />
      )}
      <List hasDividers>
        {log.doseG != null && <Item as="li" label={t("tasting.dose")} endContent={log.doseG+" g"} />}
        {log.waterG != null && <Item as="li" label={t(log.isIced ? "recipes.total-water-including-ice" : "tasting.water")} endContent={log.waterG+" g"} />}
        {log.waterTempC != null && <Item as="li" label={t("logs.temperature")} endContent={log.waterTempC+"°C"} />}
        {log.plannedTargetCupMl != null && <Item as="li" label={t("log.target")} endContent={log.plannedTargetCupMl+" ml"} />}
        {log.actualCupMl != null && <Item as="li" label={t("tasting.actual-cup")} endContent={log.actualCupMl+" ml"} />}
        {log.beverageG != null && <Item as="li" label={t("brew.mass")} endContent={log.beverageG+" g"} />}
        {log.grindSetting && <Item as="li" label={t("logs.grind")} endContent={log.grindSetting} />}
        {log.tds != null && <Item as="li" label="TDS" endContent={log.tds+"%"} />}
        {log.extractionYield != null && <Item as="li" label={t("tasting.extraction-yield")} endContent={log.beverageG ? log.extractionYield+"%" : t("brew.estimate",log.extractionYield)} />}
        {log.brewTimeS != null && <Item as="li" label={t("tasting.time")} endContent={Number.isInteger(log.brewTimeS)?formatDuration(log.brewTimeS*1000):log.brewTimeS+"s"} />}
        {log.rating != null && <Item as="li" label={t("tasting.brew-rating")} endContent={log.rating} />}
      </List>
      {log.plannedSnapshot && diff.some(row => row.changed) && <Collapsible defaultIsOpen trigger={t("tasting.planned-vs-actual")}>
        <List hasDividers>
          {diff.filter(row=>row.changed).map(row => <Item key={row.key} as="li" label={row.key === "water" && log.isIced ? t("recipes.total-water-including-ice") : row.label}
            description={t("tasting.planned-0",row.planned ?? "")}
            endContent={`${row.actual ?? "—"}${row.changed ? t("tasting.different") : ""}`} />)}
        </List>
      </Collapsible>}
      {log.changedVariable ? (
        <>
          <Text>
            {t(`change.${log.changedVariable}`)}
            {log.changedValue ? ` · ${log.changedValue}` : ""}
          </Text>
          {log.changeNote ? (
            <Text type="supporting">{log.changeNote}</Text>
          ) : null}
        </>
      ) : null}
      {log.parentLogId ? (
        <Button
          label={t("tasting.open-original-log")}
          variant="ghost"
          onClick={() => navigate(`/logs/${log.parentLogId}`)}
        />
      ) : null}

      {tastings.length>0 && <Heading level={2}>{t("tasting.tasting")}</Heading>}
      {tastings.map(tasting => (
        <VStack key={tasting.id} gap={1}>
          <Text type="supporting">{formatDate(tasting.tastedAt)}</Text>
          {tasting.notes && <Text>{tasting.notes}</Text>}
          {ratingKeys.filter(key => tasting[key] != null).map(key =>
            <Text key={key}>{t(`tasting.${key}`)} · {tasting[key]}</Text>)}
          {userNotes.some(n=>n.tastingId===tasting.id) && <>
            <Text type="label">{t("tasting.my-evaluation")}</Text>
            {userNotes.filter(n=>n.tastingId===tasting.id).map(n=><Text key={n.id}>{flavorLabel(n.categoryKey,n.detailKey)}</Text>)}
          </>}
        </VStack>
      ))}
      {roasterNotes.length > 0 ? (
        <VStack gap={1}>
          <Text type="label" color="secondary">
            {t("tasting.roasters-notes-read-only")}
          </Text>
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
        </VStack>
      ) : null}
      <ConfirmDeleteButton label={t("review.deleteLog")} description={t("review.deleteScope")} subject={[bean?.name,formatDate(log.brewedAt)].filter(Boolean).join(" · ")} onConfirm={handleDelete} />
    </VStack>
  );
}

export function TastingFormScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const [ratings, setRatings] = useState<IntensityValues>({});
  const [overall, setOverall] = useState("");
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // The bean's roaster flavors are read-only context here; they never merge
  // into the user's own evaluation below.
  const [prompt,ask]=useState(0);
  const { data: roasterData, status: logStatus } = useAsyncData(async () => {
    if (!id) return null;
    const log = await logsRepo.get(id);
    if (!log || log.deletedAt) return null;

    const [logs, tastings, all] = await Promise.all([
      logsRepo.list(), tastingsRepo.list(), flavorNotesRepo.list(),
    ]);
    const { recent } = tasteHistory(logs, tastings, all, log.localOwnerId);
    return {recent, roaster:all
      .filter((note) => log.beanId && note.beanId === log.beanId && note.source === "roaster")
      .sort((a, b) => a.position - b.position)};
  }, [id]);
  if (logStatus === "loading") return <Text>{t("common.loading")}</Text>;
  if (!roasterData) return (
    <VStack gap={2}>
      <Heading level={1}>{t("v2.missing")}</Heading>
      <Button label={t("common.back-to-list")} onClick={() => navigate("/logs")} />
    </VStack>
  );
  const {roaster:roasterNotes,recent} = roasterData;

  const invalid = !validRating(overall) || Object.values(ratings).some((v) => !validRating(v));
  const empty =
    !overall &&
    !notes.trim() &&
    !Object.values(selected).flat().length &&
    !Object.values(ratings).some(Boolean);
  async function handleSave() {
    if (!id || isSaving || invalid || empty) return;
    setIsSaving(true);
    try {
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
        overall: clampRating(overall),
        notes: notes || null,
      };
      const writes: Write[] = [put("tastings", tasting)];

      // Catalog order matches the picker's summary order.
      let position = 0;
      for (const category of flavorCategories) {
        for (const detailKey of selected[category.key] ?? []) {
          writes.push(
            put("flavor_notes", {
              ...newSyncFields(undefined, "guest", now),
              beanId: null,
              tastingId: tasting.id,
              categoryKey: category.key,
              detailKey,
              source: "user",
              position,
            }),
          );
          position += 1;
        }
      }
      await saveTogether(writes);
    } catch {
      setIsSaving(false);
      showToast({ body: t("log.failed") });
      return;
    }
    setIsSaving(false);
    navigate(`/logs/${id}`,{replace:true,state:{tasted:true}});
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("tasting.tasting")}</Heading>

      {roasterNotes.length > 0 ? (
        <Collapsible defaultIsOpen={false} trigger={t("tasting.roasters-notes-read-only")}>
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
        </Collapsible>
      ) : null}

      <Heading level={2}>{t("tasting.my-evaluation")}</Heading>
      <StarRating label={t("tasting.overall")} value={overall} onChange={setOverall} />
      <IntensityPicker standalone value={ratings} onChange={setRatings} />
      <Collapsible defaultIsOpen={false} trigger={t("pour.taste")}>
        <Text aria-live="polite">{prompt+1}/3 · {t((["pour.smell","pour.sip","pour.finish"] as const)[prompt])}</Text>
        <Button label={t(prompt===2?"pour.replay":"pour.next")} onClick={()=>ask((prompt+1)%3)}/>
      </Collapsible>
      <QuickFlavors standalone value={selected} onChange={setSelected} recent={recent} />
      <TextArea
        label={t("common.notes")}
        value={notes}
        onChange={setNotes}
        rows={2}
      />

      <Text type="supporting" color="secondary">
        {t("tasting.saved-only-to-my-evaluation")}
      </Text>

      {invalid && <Text role="alert">{t("v2.invalid")}</Text>}
      <HStack className="action-bar">
        <Button
          label={isSaving ? t("common.saving") : t("common.save")}
          variant="primary"
          width="min(100%, var(--brew-submit-width))"
          isLoading={isSaving}
          isDisabled={invalid || empty}
          onClick={handleSave}
        />
      </HStack>
      <Button
        label={t("common.cancel")}
        variant="ghost"
        onClick={() => navigate(id ? `/logs/${id}` : "/logs")}
      />
    </VStack>
  );
}
