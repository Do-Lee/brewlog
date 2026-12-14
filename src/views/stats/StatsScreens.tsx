import type {BrewLog} from "../../models/types";
import { comparisonRow, comparisonTasting } from "../../services/taste-comparison";
import { intensityKeys, newestBrewFirst, tasteHistory } from "../../services/taste-service";
import {supportsPour} from "../../services/pour-guide";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import {
  logSummary,
  changeSummary,
  comparisonBase,
} from "../../services/log-display";
import { displayPlan } from "../../services/recipe-display";
import { localeTag, t } from "../../i18n";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate, useSearchParams } from "react-router-dom";

import { flavorLabel } from "../../components/FlavorPicker";
import { logsRepo, beansRepo, tastingsRepo, flavorNotesRepo } from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { ratio } from "../../services/parameter-service";
import {
  summarizeLogs,
  LOW_SAMPLE_THRESHOLD,
} from "../../services/stats-service";

function plannedPours(log:BrewLog){
  if(!supportsPour(log.brewMethod))return null;
  return log.plannedSnapshot?.steps.flatMap((s,i)=>s.pourPattern||s.pourSeconds?
    [(i+1)+". "+t(`pour.${s.pourPattern??"auto"}`)+(s.pourSeconds?" · "+s.pourSeconds+"s":"")]:[]).join(" / ")||null;
}
function useFlavors(){
  const { data: flavors } = useAsyncData(async () => {
    const [ratings, notes] = await Promise.all([tastingsRepo.list(), flavorNotesRepo.list()]);
    const owners = new Map(ratings.map(row => [row.id, row.brewLogId]));
    const result = new Map<string, Set<string>>();
    for (const note of notes) {
      const id = note.tastingId && owners.get(note.tastingId);
      if (!id || note.source !== "user") continue;
      const names = result.get(id) ?? new Set<string>();
      names.add(flavorLabel(note.categoryKey, note.detailKey));
      result.set(id, names);
    }
    return result;
  });
  return flavors;
}

function sample(n: number) {
  return (
    t("v2.sample", n) +
    (n >= LOW_SAMPLE_THRESHOLD ? "" : " · " + t(n ? "v2.few" : "v2.zero"))
  );
}

export function StatsScreen() {
  const navigate = useNavigate();
  const flavors=useFlavors();
  const { status, data } = useAsyncData(() => logsRepo.list());
  const {data: beans} = useAsyncData(() => beansRepo.list());
  const [chosen, choose] = useState<string | null>(null);

  if (status === "loading") {
    return (
      <VStack gap={2}>
        <Heading level={1}>{t("stats.stats")}</Heading>
        <Text type="supporting" color="secondary">
          {t("stats.calculating-stats")}
        </Text>
      </VStack>
    );
  }
  if (status === "error") {
    return (
      <VStack gap={2}>
        <Heading level={1}>{t("stats.stats")}</Heading>
        <Text type="supporting" color="secondary">
          {t("stats.could-not-calculate-stats")}
        </Text>
      </VStack>
    );
  }

  const rated = data.filter(log => log.rating && log.beanId).sort(newestBrewFirst);
  const groups = new Map<string,BrewLog[]>();
  for (const log of rated) {
    const id = log.beanId!;
    const group = groups.get(id) ?? [];
    group.push(log);
    groups.set(id,group);
  }
  const options = (beans ?? []).filter(b => (groups.get(b.id)?.length ?? 0) >= 2);
  const selected = chosen ?? options[0]?.id;
  const summary = summarizeLogs(data);
  const counts=new Map<string,number>();
  for(const log of data)if((log.rating??0)>=4){
    for(const name of flavors?.get(log.id)??[])counts.set(name,(counts.get(name)??0)+1);
  }
  const frequent=[...counts].filter(([,count])=>count>1).sort((a,b)=>b[1]-a[1]).slice(0,3);

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("stats.stats")}</Heading>

      {summary.count === 0 ? (
        <Text type="supporting" color="secondary">
          {t("stats.record-more-brews-to-get-insights")}
        </Text>
      ) : (
        <>
          {/* One evidence-tied takeaway first; detail rows below. */}
          <Text>
            {t(
              summary.lowSample ? "stats.sample" : "stats.count",
              summary.count,
            )}
          </Text>
          <List hasDividers>
            {summary.averageRating != null && <Item
              as="li"
              className="num"
              label={t("stats.average-rating")}
              description={sample(summary.samples.rating)}
              endContent={summary.averageRating ?? "—"}
            />}
            {summary.averageRatio != null && <Item
              as="li"
              className="num"
              label={t("stats.average-ratio")}
              description={sample(summary.samples.ratio)}
              endContent={
                summary.averageRatio === null
                  ? "—"
                  : `1:${summary.averageRatio}`
              }
            />}
            {summary.cupAccuracyMl != null && <Item
              as="li"
              className="num"
              label={t("stats.cup-accuracy")}
              description={sample(summary.samples.cup)}
              endContent={
                summary.cupAccuracyMl === null
                  ? "—"
                  : `${summary.cupAccuracyMl} ml`
              }
            />}

          </List>
        </>
      )}

      {selected && <>
        <Heading level={2}>{t("next.rated")}</Heading>
        <Selector label={t("common.beans")} value={selected} onChange={choose}
          options={options.map(bean => ({label:bean.name,value:bean.id}))} />
        <List hasDividers>
          {groups.get(selected)?.slice(0,5).map(log => <Item as="li" key={log.id} href={"/logs/"+log.id}
            label={[new Date(log.brewedAt).toLocaleString(localeTag(),{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}),displayPlan(log.plannedSnapshot)?.name].filter(Boolean).join(" · ")}
            description={[log.doseG && t("brew.coffee",log.doseG),log.waterG && t("brew.water",log.waterG),log.grindSetting,
              log.waterTempC && log.waterTempC+" °C",...(flavors?.get(log.id) ?? [])].filter(Boolean).join(" · ")}
            endContent={t("home.rating-0",log.rating)} />)}
        </List>
      </>}
      {frequent.length>0&&<>
        <Heading level={2}>{t("pour.freq")}</Heading>
        <List hasDividers>{frequent.map(([label,count])=><Item as="li" key={label} label={label} endContent={t("pour.cups",count)}/>)}</List>
      </>}
      {summary.count >= 2 && <Button
        label={t("stats.compare-logs")}
        onClick={() => navigate("/compare")}
      />}
    </VStack>
  );
}

export function ComparisonScreen() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { status, data } = useAsyncData(async () => {
    const [logs, beans, tastings, notes] = await Promise.all([
      logsRepo.list(), beansRepo.list(), tastingsRepo.list(), flavorNotesRepo.list(),
    ]);
    return { logs, beans, history: tasteHistory(logs, tastings, notes) };
  });
  const [firstTaste, setFirstTaste] = useState<string | null>(null);
  const [secondTaste, setSecondTaste] = useState<string | null>(null);
  const [firstId, setFirstId] = useState<string | null>(null);
  const [secondId, setSecondId] = useState<string | null>(null);
  if (status !== "ready")
    return (
      <Text>
        {status === "error"
          ? t("home.could-not-load-your-logs")
          : t("common.loading")}
      </Text>
    );
  const { logs, beans } = data;
  const base = params.get("base"),
    candidate = params.get("candidate");
  const child = logs.find((x) => x.id === candidate);
  const parent = logs.find((x) => x.id === base);
  const linked =
    base && child?.parentLogId === base && candidate !== base ? child : null;
  const first = linked
    ? comparisonBase(parent, linked)
    : logs.find((x) => x.id === firstId);
  const second = linked ?? logs.find((x) => x.id === secondId);
  const options = [...logs].sort(newestBrewFirst).map((log) => ({
    value: log.id,
    label: logSummary(log, beans),
  }));
  const before = linked ? t("v2.before") : "A";
  const after = linked ? t("v2.after") : "B";
  const left = comparisonTasting(data.history, first?.id, firstTaste);
  const right = comparisonTasting(data.history, second?.id, secondTaste);
  const names = ({flavors}: typeof left) =>
    [...new Set(flavors.map(note => flavorLabel(note.categoryKey, note.detailKey)))].sort().join(" · ") || null;
  const conditions = first && second ? [
    comparisonRow(t("log.target"), first.plannedTargetCupMl, second.plannedTargetCupMl, " ml"),
    comparisonRow(t("log.actual"), first.actualCupMl, second.actualCupMl, " ml"),
    comparisonRow(t("tasting.dose"), first.doseG, second.doseG, " g"),
    comparisonRow(t("tasting.water"), first.waterG, second.waterG, " g"),
    comparisonRow(t("logs.ratio"), ratio(first.doseG, first.waterG), ratio(second.doseG, second.waterG)),
    comparisonRow(t("logs.temperature"), first.waterTempC, second.waterTempC, "°C"),
    comparisonRow(t("logs.grind"), first.grindSetting || null, second.grindSetting || null),
    comparisonRow(t("tasting.time"), first.brewTimeS, second.brewTimeS, "s"),
    comparisonRow(t("pour.planned"), plannedPours(first), plannedPours(second)),
    comparisonRow(t("brew.mass"), first.beverageG, second.beverageG, " g"),
    comparisonRow(t("common.notes"), first.notes || null, second.notes || null),
    comparisonRow("TDS", first.tds, second.tds),
    comparisonRow(t("tasting.brew-rating"), first.rating, second.rating),
  ].filter(row => !row.empty) : [];
  const scores = [...intensityKeys, "overall"] as const;
  const evaluations = [
    ...scores.map(key => comparisonRow(t(`tasting.${key}`), left.selected?.[key], right.selected?.[key])),
    comparisonRow(t("tasting.my-evaluation"), names(left), names(right)),
  ].filter(row => !row.empty);
  const rows = [...conditions, ...evaluations].filter(row => row.comparable);
  const differences = rows.filter(row => row.changed);
  const same = conditions.filter(row => row.comparable && !row.changed);
  const visible = conditions.filter(row => !row.comparable || row.changed);
  const renderRow = ({label, a, b, changed, delta}: (typeof rows)[number]) => (
    <Item key={label} as="li" label={label} descriptionLines={0}
      description={<>{before} {a} · {after} {changed
        ? <strong className="comparison-change">{b}</strong> : b}{delta && ` (${delta})`}</>}
    />
  );
  const timeControl = (side: string, {selected, options}: typeof left, select: (id: string | null) => void) => {
    const label = t("compare.tasting", side);
    if (options.length < 2) return (
      <Text type="supporting">{label} · {selected ? new Date(selected.tastedAt).toLocaleString(localeTag()) : "—"}</Text>
    );
    return <Selector label={label} value={selected.id} onChange={select}
      renderValue={option => <Text textWrap="wrap">{option.label}</Text>}
      renderOption={option => <Text textWrap="wrap">{option.label}</Text>}
      options={options.map((tasting, index) => {
        const date = new Date(tasting.tastedAt).toLocaleString(localeTag(), {
          dateStyle: "short", timeStyle: "medium", hourCycle: "h23",
        });
        return { value: tasting.id, label: index ? date : t("compare.latest", date) };
      })} />;
  };

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("stats.compare")}</Heading>

      {!linked && logs.length < 2 ? (
        <Text type="supporting" color="secondary">
          {t("stats.you-need-at-least-two-logs-to")}
        </Text>
      ) : null}

      {(linked || logs.length >= 2) && (linked ? (
        <>
          <Heading level={2}>
            {linked.changedVariable
              ? changeSummary(
                  linked.inheritSnapshot,
                  linked.changedVariable,
                  linked.changedValue ?? "",
                )
              : t("v2.unknown")}
          </Heading>
          {!parent && (
            <Text>
              {t("v2.before")} · {t("v2.unknown")}
            </Text>
          )}
          <Text>{logSummary(linked, beans)}</Text>
          <Button
            variant="primary"
            label={t("v2.repeat")}
            onClick={() => navigate("/logs/new?from=" + linked.id)}
          />
          <Button
            label={t("tasting.add-tasting")}
            onClick={() => navigate("/logs/" + linked.id + "/tasting")}
          />
          <Button
            label={t("stats.compare-logs")}
            onClick={() => setParams({})}
          />
        </>
      ) : (
        <>
          {(base || candidate) && <Text>{t("v2.missing")}</Text>}
          <Selector
            placeholder={t("common.choose")}
            searchPlaceholder={t("common.search")}
            emptyText={t("common.no-options")}
            emptySearchText={t("common.no-results-alt")}
            label={t("logs.original-log")}
            options={options.filter((entry) => entry.value !== secondId)}
            value={firstId}
            hasClear
            onChange={id => { setFirstId(id); setFirstTaste(null); }}
          />
          <Selector
            placeholder={t("common.choose")}
            searchPlaceholder={t("common.search")}
            emptyText={t("common.no-options")}
            emptySearchText={t("common.no-results-alt")}
            label={t("stats.comparison-log")}
            options={options.filter((entry) => entry.value !== firstId)}
            value={secondId}
            hasClear
            onChange={id => { setSecondId(id); setSecondTaste(null); }}
          />
        </>
      ) )}
      {first && second ? (
        <>
          {!linked && rows.length > 0 && (
            <>
              {differences.length > 0
                ? <Text>{`${t("compare.first")} ${differences[0].label} (${differences[0].a} vs ${differences[0].b})`}</Text>
                : rows.length === conditions.length + evaluations.length && <Text>{t("stats.the-key-values-match")}</Text>}
              <Text type="supporting" color="secondary">
                A{" "}
                {displayPlan(first.plannedSnapshot)?.name ??
                  t("logs.original-log")}{" "}
                · B{" "}
                {displayPlan(second.plannedSnapshot)?.name ??
                  t("stats.comparison-log")}
              </Text>
            </>
          )}
          {visible.length > 0 && <List hasDividers>{visible.map(renderRow)}</List>}
          {same.length > 0 && (
            <Collapsible defaultIsOpen={false} trigger={t("brew.same", same.length)}>
              <List hasDividers>{same.map(renderRow)}</List>
            </Collapsible>
          )}
          {(left.selected || right.selected) && <>
            <Heading level={2}>{t("tasting.tasting")}</Heading>
            {timeControl(before, left, setFirstTaste)}
            {timeControl(after, right, setSecondTaste)}
            {evaluations.length > 0 && <List hasDividers>{evaluations.map(renderRow)}</List>}
          </>}
          <Text type="supporting" color="secondary">
            {rows.length===0 ? t("review.noCompare") : t(
              "stats.diff",
              rows.length - differences.length,
              differences.length,
            )}
          </Text>
        </>
      ) : null}
    </VStack>
  );
}
