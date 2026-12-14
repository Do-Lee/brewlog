import { BrewDescription } from "../../components/BrewDescription";
import { brewPreferences } from "../../services/preferences";
import { IntensityPicker, QuickFlavors } from "../../components/TasteInputs";
import { intensityKeys, newestBrewFirst, prepareTaste, restoreTaste, tasteHistory, tasteWrites } from "../../services/taste-service";
import { flavorLabel } from "../../components/FlavorPicker";
import { tastingsRepo, flavorNotesRepo } from "../../data/repositories";
import {formatDuration} from "../../services/timer-service";
import {SupplyPicker} from "../../components/SupplyPicker";
import {resolveSupply} from "../../services/supply-options";
import { StarRating } from "../../components/ui/toggle";
import { WeightInput } from "../../components/WeightInput";
import { validWeight } from "../../services/weight";
import { displayPlan, displayRecipe, icedPlan } from "../../services/recipe-display";
import { localeTag, t } from "../../i18n";
import { Banner } from "@astryxdesign/core/Banner";
import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { put,type Write } from "../../repositories/repository";
import { newSyncFields } from "../../models/entity";
import type { Bean } from "../../models/types";
import { saveTogether } from "../../data/repositories";
import { HStack } from "@astryxdesign/core/HStack";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router-dom";

import {
  beansRepo,
  equipmentRepo,
  ensureOnboardingRecipes,
  logsRepo,
  recipesRepo,
  recipeStepsRepo,
  waterBrandsRepo,
} from "../../data/repositories";
import { useDraft } from "../../hooks/use-draft";
import { useAsyncData } from "../../hooks/use-async-data";
import {
  captures,
  saveCapture,
  removeCapture,
  loadClock,
  saveClock,
} from "../../repositories/session";
import {
  createCapture,
  brewSeconds,
  reading,
  type Capture,
} from "../../services/capture-service";
import { logSummary, changeSummary } from "../../services/log-display";
import type { ChangedVariable } from "../../models/types";
import { CHANGED_VARIABLES } from "../../models/types";
import {
  createLogFromRecipe,
  repeatFromParent,
  validChange,
  validRating,
} from "../../services/log-service";

function formatDate(iso: string, precise=false): string {
  return new Date(iso).toLocaleString(localeTag(), {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second:precise?"2-digit":undefined,

  });
}

function tasteSummary(history: ReturnType<typeof tasteHistory>, id: string, limit?: number) {
  const tasting = history.latestByLog.get(id);
  if (!tasting) return "";
  const notes = history.notesByTasting.get(tasting.id) ?? [];
  return [
    tasting.overall && t("tasting.overall") + " " + tasting.overall,
    ...intensityKeys.filter(key => tasting[key] != null).map(key => t(`tasting.${key}`) + " " + tasting[key]),
    ...notes.map(note => flavorLabel(note.categoryKey, note.detailKey)),
    tasting.notes && tasting.notes.slice(0, 60),
  ].filter(Boolean).slice(0, limit).join(" · ");
}

function FirstCup({ saved }: { saved: (id: string) => void }) {
  const [name, setName, clearName] = useDraft("journal:first-name", "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();
  async function record() {
    if (!name.trim() || busy) return;
    setBusy(true);
    const now = new Date().toISOString();
    const bean: Bean = {
      ...newSyncFields(undefined, "guest", now), name: name.trim(),
      roaster: null, origin: null, process: null, roastLevel: null, roastDate: null,
      openedAt: null, bagSizeG: null, status: "active", isPrimary: false, notes: null,
    };
    try {
      const log = createLogFromRecipe({ recipe: null, steps: [], beanId: bean.id, now });
      await saveTogether([put("beans", bean), put("brew_logs", log)]);
      clearName();
      saved(log.id);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }
  return <>
    <TextInput htmlName="beanName" autoComplete="off" label={t("journal.name")} value={name} onChange={setName} isDisabled={busy} />
    {failed && <Banner status="error" title={t("log.failed")} />}
    <Button variant="primary" label={t("journal.first")} isDisabled={!name.trim() || busy} onClick={record} />
    <Button variant="ghost" label={t("v2.first")} isDisabled={busy} onClick={() => navigate("/beans/new?returnTo=quick-log", {state:{firstName:name}})} />
  </>;
}

function SavedNotice() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(false), 3000);
    return () => window.clearTimeout(timeout);
  }, []);
  return visible ? <Text role="status">{t("logs.brew-saved")}</Text> : null;
}

export function LogsListScreen() {
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const [filter] = useSearchParams();
  const {state} = useLocation();
  const saved = state?.saved;
  const [query, setQuery] = useState("");
  const { status, data } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    const [logs, beans, waterBrands, recipes, tastings, notes] = await Promise.all([
      logsRepo.list(),
      beansRepo.list(),
      waterBrandsRepo.list(), recipesRepo.list(), tastingsRepo.list(), flavorNotesRepo.list(),
    ]);
    const history = tasteHistory(logs, tastings, notes);
    const flavors = new Map<string,string[]>();
    for (const tasting of history.ordered) {
      const labels = history.notesByTasting.get(tasting.id)?.map(n => flavorLabel(n.categoryKey, n.detailKey)) ?? [];
      flavors.set(tasting.brewLogId, [...(flavors.get(tasting.brewLogId) ?? []), ...labels]);
    }
    const minuteCount = new Map<string,number>();
    for (const log of logs) {
      const key = log.beanId + log.brewedAt.slice(0,16);
      minuteCount.set(key,(minuteCount.get(key) ?? 0)+1);
    }
    return {
      beanById:new Map(beans.map(b=>[b.id,b])),
      waterById:new Map(waterBrands.map(w=>[w.id,w])),
      minuteCount, flavors, history,
      logs: [...logs].sort(newestBrewFirst),
      beans,
      recipes,
    };
  }, [saved]);

  const active = data?.beans.filter(b => b.status === "active") ?? [];
  const latest = data?.logs[0];
  const repeat = latest && active.some(b => b.id === latest.beanId);
  const draft = captures().find(c =>
    (!c.beanId || active.some(b => b.id === c.beanId)) &&
    (!c.recipeId || c.timer || data?.recipes.some(r => r.id === c.recipeId)) &&
    (!c.parentId || data?.logs.some(l => l.id === c.parentId && active.some(b => b.id === l.beanId))));
  const filteredLogs =
    data?.logs.filter(
      (log) =>
        (!filter.has("bean") || log.beanId === filter.get("bean")) &&
        [displayPlan(log.plannedSnapshot)?.name, data.beanById.get(log.beanId ?? "")?.name, log.notes, log.grindSetting, log.rating && t("home.rating-0",log.rating), ...(data.flavors.get(log.id) ?? [])].join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    ) ?? [];

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("journal.title")}</Heading>
      {data && !filter.has("bean") && <>
        {draft && <Button variant="primary" label={t("v2.resume")} onClick={() => navigate("/logs/new?draft=" + draft.id)} />}
        {!active.length && !latest && !draft ? <FirstCup saved={id => navigate("/logs", {replace:true,state:{saved:id}})} /> :
          <HStack gap={2} wrap="wrap">
            {repeat && !draft && <Button variant="primary" label={t("review.same")} onClick={() => navigate("/logs/new?from=" + latest.id + "&same=1")} />}
            <Button label={t(latest || draft ? "logs.new-log" : "home.brew-log")} variant={repeat || draft ? "secondary" : "primary"} onClick={() => navigate("/logs/new?fresh=1")} />
          </HStack>}
      </>}
      {!draft&&!filter.has("bean")&&latest?.recipeId&&data?.recipes.some(r=>r.id===latest.recipeId)&&
        <Button variant="ghost" label={t("pour.last")} onClick={()=>navigate("/timer?recipe="+latest.recipeId)}/>}
      {navigationType !== "POP" && saved && data?.logs.some((log) => log.id === saved) && (
        <SavedNotice key={saved} />
      )}
      {filter.has("bean") && (
        <Button
          label={t("common.back-to-list")}
          onClick={() => navigate("/logs")}
        />
      )}
      {data?.logs.map((log) =>
        log.id === (saved ?? latest?.id) && !filter.has("bean") && log.parentLogId ? (
          <Button
            key={log.id}
            variant="ghost"
            label={t("v2.compare")}
            onClick={() =>
              navigate(`/compare?base=${log.parentLogId}&candidate=${log.id}`)
            }
          />
        ) : null,
      )}
      {data && (data.logs.length > 0 || query) && (
        <TextInput
          label={t("logs.search-logs")}
          width="100%"
          isLabelHidden
          hasClear
          placeholder={t("next.search")}
          value={query}
          onChange={setQuery}
        />
      )}

      {status === "loading" ? (
        <VStack gap={2} aria-hidden="true">
          <Skeleton height={48} />
          <Skeleton height={48} index={1} />
          <Skeleton height={48} index={2} />
        </VStack>
      ) : null}
      {status === "error" ? (
        <><Text>{t("home.could-not-load-your-logs")}</Text><Button label={t("v2.retry")} onClick={() => window.location.reload()} /></>
      ) : null}
      {status === "ready" &&
      data.logs.length > 0 &&
      filteredLogs.length === 0 ? (
        <Text type="supporting" color="secondary">
          {t("common.no-results")}
        </Text>
      ) : null}
      {status === "ready" && filteredLogs.length > 0 ? (
        <List hasDividers>
          {filteredLogs.map((log) => {
            const bean = data.beanById.get(log.beanId ?? "");
            const waterBrand = data.waterById.get(log.waterBrandId ?? "");
            return (
              <Item
                key={log.id}
                as="li"
                label={
                  bean?.name ?? t("home.brew-log")
                }
                labelLines={2}
                description={<BrewDescription notes={log.notes} summary={[
                  displayPlan(log.plannedSnapshot)?.name,
                  waterBrand?.name,
                  formatDate(log.brewedAt, (data.minuteCount.get(log.beanId + log.brewedAt.slice(0,16)) ?? 0)>1), log.doseG && log.doseG + " g", log.waterTempC && log.waterTempC + " °C",
                  log.changedVariable && !["none","temperature","dose"].includes(log.changedVariable) ? [t(`change.${log.changedVariable}`),log.changedValue].join(" ") : null,
                  tasteSummary(data.history, log.id, 2),
                ]
                  .filter(Boolean)
                  .join(" · ")} />}
                endContent={
                  log.rating === null
                    ? undefined
                    : t("home.rating-0", log.rating)
                }
                href={`/logs/${log.id}`}
              />
            );
          })}
        </List>
      ) : null}
      {data && data.logs.length > 0 && <Button variant="ghost" label={t("home.see-all-stats")} onClick={() => navigate("/stats")} />}
    </VStack>
  );
}

export function QuickLogScreen() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const locationKey = useLocation().state?.capture;
  const id = params.get("draft"),
    from = params.get("from"),
    recipe = params.get("recipe"),
    timer = params.get("timer");
  const active = loadClock();
  const [prefs] = useState(brewPreferences);
  const drafts = captures();
  const found = drafts.find((d) => d.id === (id ?? timer));
  const [separate, allow] = useState(false);
  if (
    recipe === "" ||
    from === "" ||
    (from !== null && recipe !== null) ||
    (id !== null && !found) ||
    (timer !== null &&
      !found &&
      (timer !== active?.id || recipe !== active?.recipe.id))
  ) {
    return (
      <VStack gap={3}>
        <Heading level={1}>{t("logs.quick-log")}</Heading>
        <Text>{t("v2.missing")}</Text>
        {from && recipe && (
          <>
            <Button
              label={t("logs.original-log")}
              onClick={() =>
                navigate("/logs/new?from=" + encodeURIComponent(from))
              }
            />
            <Button
              label={t("logs.recipes")}
              onClick={() =>
                navigate("/logs/new?recipe=" + encodeURIComponent(recipe))
              }
            />
          </>
        )}
        <Button
          label={t("common.back-to-list")}
          onClick={() => navigate("/logs")}
        />
      </VStack>
    );
  }
  const restored =
    found ??
    drafts.find((d) => d.id === locationKey) ??
    (!recipe && !timer && !from && !params.has("bean") && !params.has("fresh")
      ? drafts[0]
      : undefined);
  if (!restored && drafts.length && !separate)
    return (
      <VStack gap={3}>
        <Heading level={1}>{t("v2.conflict")}</Heading>
        <Text>
          {timer
            ? active?.recipe.name
            : from
              ? t("v2.repeat")
              : t("logs.new-log")}
        </Text>
        {drafts.map((d) => (
          <Button
            key={d.id}
            label={
              t("v2.resume") +
              " · " +
              (d.timer?.recipe.name ?? d.cup + " ml") +
              " · " +
              d.id.slice(-5)
            }
            onClick={() => navigate("/logs/new?draft=" + d.id)}
          />
        ))}
        <Button label={t("v2.separate")} onClick={() => allow(true)} />
        <Button label={t("common.cancel")} onClick={() => navigate(-1)} />
      </VStack>
    );
  return (
    <CaptureForm
      key={params.toString()}
      initial={
        restored && timer && timer === active?.id
          ? { ...restored, timer: active }
          : (restored ?? {
              ...createCapture(
                recipe ?? "",
                from ?? "",
                timer ? (active ?? undefined) : undefined,
              ),
              changedVariable: from && params.has("same") ? "none" : null,
              beanId: (timer && active?.beanId) || params.get("bean") || "",
              grinderId: from ? "" : prefs.grinder,
              waterBrandId: from ? "" : prefs.water,
            })
      }
    />
  );
}
function CaptureForm({ initial }: { initial: Capture }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showTime,setShowTime]=useState(false);
  const [showYield,setShowYield]=useState(false);
  const [expanded, setExpanded] = useState(false);
  const [adjust,setAdjust] = useState(initial.changedVariable!=="none");
  const [mass,setMass] = useState(!!initial.beverage);
  const [d, update] = useState<Capture>(() => ({ ...initial, ...restoreTaste(initial) }));
  const latestDraft = useRef(d);
  const [blocked, warn] = useState(false);
  const [failed, setFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { status, data } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    const [beans, recipes, logs, steps, brands, gear, tastings, notes] = await Promise.all([
      beansRepo.list(),
      recipesRepo.list(),
      logsRepo.list(),
      recipeStepsRepo.list(),
      waterBrandsRepo.list(),
      equipmentRepo.list(),
      tastingsRepo.list(),
      flavorNotesRepo.list(),
    ]);
    return {
      history: tasteHistory(logs, tastings, notes),
      beans: beans
        .filter((b) => b.status === "active")
        .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)),
      recipes,
      logs: logs.sort(newestBrewFirst),
      steps,
      grinders: gear.filter(item => item.type === "grinder"),
      brands,
    };
  });
  if (status !== "ready")
    return (
      <VStack gap={2}>
        <Heading level={1}>{t("logs.quick-log")}</Heading>
        <Text>
          {status === "loading"
            ? t("common.loading")
            : t("logs.could-not-load-the-log-form")}
        </Text>
      </VStack>
    );
  const { beans, recipes, logs, steps, brands } = data;
  const beanId = d.beanId || (beans.length === 1 ? beans[0].id : beans.find(b => b.isPrimary)?.id) || "";
  const recipeId = d.recipeId || "";
  const recipe = d.timer?.recipe ?? recipes.find((x) => x.id === recipeId);
  const grinder = data.grinders.find(item => item.id === d.grinderId);
  const waterBrand = brands.find(item => item.id === d.waterBrandId);
  const parent = logs.find((x) => x.id === d.parentId);
  const previous = parent ?? logs.find(log => !d.parentId && beanId && log.beanId === beanId && log.id !== d.id);
  const previousTaste = previous && [
    previous.rating && t("home.rating-0", previous.rating),
    tasteSummary(data.history, previous.id, 3),
    previous.notes && (previous.notes.length > 60 ? previous.notes.slice(0, 60) + "…" : previous.notes),
  ].filter(Boolean).join(" · ");
  const split = icedPlan(parent ? parent.plannedSnapshot : recipe);
  const { changedVariable, changedValue } = d;
  const totalTime = d.timer ? Math.floor(reading(d.timer, Date.now()).duration / 1000) : 0;
  const suggestion = d.timer
    ? Math.floor(reading(d.timer, Date.now()).elapsed / 1000)
    : 0;
  function edit(p: Partial<Capture>) {
    const current = latestDraft.current;
    const next = { ...current, beanId: current.beanId || beanId, ...p };
    latestDraft.current = next;
    update(next);
    warn(!saveCapture(next));
    if (!location.state?.capture && !location.search.includes("draft="))
      navigate(location.pathname + location.search, {
        replace: true,
        state: { capture: d.id },
      });
    return next;
  }
  function addBean() {
    edit({});
    navigate("/beans/new?returnTo=quick-log&draft=" + d.id);
  }
  if (!beans.length && !d.beanId && !d.timer && !d.recipeId && !d.parentId) {
    return <VStack gap={3}>
      <Heading level={1}>{t("logs.quick-log")}</Heading>
      <Text>{t("journal.noBean")}</Text>
      <Button variant="primary" label={t("logs.add-beans")} onClick={addBean} />
      <Button label={t("common.cancel")} onClick={()=>navigate("/logs")} />
    </VStack>;
  }
  const primaryGrinder = data.grinders.find(g=>g.isPrimary);
  const invalidDetails = (!parent && [d.customGrinder,d.customWater].some(name=>name!=null&&!name.trim())) || !validRating(d.rating) || (!parent && (!validWeight(d.temp) || !validWeight(d.tds) || !validWeight(d.dose) || !validWeight(d.water)));
  const invalidTime = changedVariable !== "time" && !!d.brewTime.trim() && !brewSeconds(d.brewTime);
  const valid =
    !invalidTime && validWeight(d.cup) && validWeight(d.beverage ?? "") &&
    !invalidDetails &&
    (!parent || beans.some((b) => b.id === parent.beanId)) &&

    (parent
      ? !!changedVariable && (changedVariable !== "dose" || validWeight(changedValue)) && validChange(parent, changedVariable, changedValue)
      : !d.parentId && (!recipeId || !!recipe) && beans.some((x) => x.id === beanId));
  const field = (
    key: "temp" | "cup" | "tds",
    label: string,
  ) => (
    <TextInput
      label={label}
      htmlName={key}
      value={d[key]}
      status={!validWeight(d[key]) ? {type:"error",message:t("review.invalid")} : undefined}
      onChange={(v) => edit({ [key]: v })}
      inputMode="decimal"
    />
  );
  const yieldFields=<>      <section className="measured-drink">
      {field("cup", t("logs.actual-cup-ml"))}
      {mass ? <TextInput label={t("brew.mass")} value={d.beverage ?? ""} inputMode="decimal"
        status={validWeight(d.beverage ?? "") ? undefined : { type: "error", message: t("weight.invalid") }}
        onChange={beverage => edit({ beverage })} /> : <Button label={t("review.mass")} variant="ghost" onClick={()=>setMass(true)} />}
      </section>
          <TextArea
            label={t("common.notes")}
            value={d.notes}
            onChange={(notes) => edit({ notes })}
            rows={2}
          />
</>;
  async function save() {
    if (!valid || isSaving) return;
    setIsSaving(true);
    setFailed(false);
    const draft = edit({
      ...prepareTaste(d),
      savedAt: d.savedAt || new Date().toISOString(),
    });
    const { id, savedAt } = draft;
    try {
      const supplies:Write[]=[];
      const actual = {
        actualCupMl: Number(d.cup),
        beverageG: Number(d.beverage),
        brewTimeS: brewSeconds(d.brewTime),
        rating: d.rating ? Number(d.rating) : null,
        notes: d.notes || null,
      };
      const log =
        parent && changedVariable
          ? repeatFromParent({
              parent,
              id,
              now: savedAt,
              actual,
              changedVariable,
              changedValue,
              changeNote: d.changeNote || null,
            })
          : createLogFromRecipe({
              recipe: recipe ?? null,
              id,
              now: savedAt,
              beanId,
              steps:
                d.timer?.steps ?? steps.filter((x) => x.recipeId === recipeId),
              actual: {
                ...actual,
                grindSetting: d.grind?.trim() || null,
                grinderId: resolveSupply("grinder",data!.grinders,grinder?.id ?? "",d.customGrinder,supplies),
                doseG: Number(d.dose),
                waterG: Number(d.water),
                waterTempC: Number(d.temp),
                tds: Number(d.tds),
                waterBrandId: resolveSupply("water",brands,waterBrand?.id ?? "",d.customWater,supplies),
              },
            });
      await saveTogether([...supplies, put("brew_logs", log), ...tasteWrites(log, draft)]);
      removeCapture(id);
      if (loadClock()?.id === id) saveClock(null);
      navigate("/logs", { replace: true, state: { saved: id } });
    } catch {
      setFailed(true);
      setIsSaving(false);
    }
  }
  return (
    <VStack gap={3} className={d.timer?"timer-capture":undefined} inert={isSaving}>
      <Heading level={1}>{t(parent && changedVariable === "none" ? "journal.same" : "logs.quick-log")}</Heading>
      {location.state?.createdBean && (
        <Text role="status">{t("common.beans-saved")}</Text>
      )}
      {blocked && <Banner status="warning" title={t("v2.draftFail")} />}
      {d.parentId && !parent && (
        <>
          <Banner status="warning" title={t("log.missing")} />
          <Selector
            label={t("logs.original-log")}
            placeholder={t("common.choose")}
            value=""
            options={logs.map((v) => ({
              label: logSummary(v, beans),
              value: v.id,
            }))}
            onChange={(parentId) =>
              edit({ parentId, changedVariable: null, changedValue: "" })
            }
          />
        </>
      )}
      {parent ? (
        <>
          <Text>{[logSummary(parent, data.beans), parent.doseG && parent.doseG + " g", parent.waterG && (parent.isIced ? t("recipes.total-water-including-ice")+" " : "") + parent.waterG + " g", parent.waterTempC && parent.waterTempC + " °C", parent.grindSetting].filter(Boolean).join(" · ")}</Text>
          {!beans.some((b) => b.id === parent.beanId) && (
            <>
              <Text>{t("v2.missing")}</Text>
              <Button
                label={t("logs.new-log")}
                onClick={() => navigate("/logs/new?fresh=1")}
              />
            </>
          )}
          {parent.plannedSnapshot?.doseG && parent.plannedSnapshot.waterG && <Text type="supporting">
            {t("digital.plan")} · {t("brew.coffee",parent.plannedSnapshot.doseG)} · {t("brew.water",parent.plannedSnapshot.waterG)}
          </Text>}
          {previousTaste && <Text type="supporting">{t("next.previous", previousTaste)}</Text>}
          {!adjust && changedVariable==="none" ? <Button label={t("tasting.repeat-with-one-change")} onClick={()=>setAdjust(true)}/> :
          <Selector
            label={t("logs.variable-changed")}
            placeholder={t("common.choose")}
            hasClear
            options={CHANGED_VARIABLES.map((value) => ({
              value,
              label: t(`change.${value}`),
            }))}
            value={changedVariable}
            onChange={(v) =>
              edit({
                changedVariable: v as ChangedVariable | null,
                changedValue: "",
              })
            }
          />}
          {parent.waterTempC != null && (changedVariable === "temperature" || !changedVariable || changedVariable === "none") && (
            <HStack gap={2} wrap="wrap">
              {[-1,1].map(delta=>{
                const temp = Number((Number(changedVariable==="temperature" && changedValue ? changedValue : parent.waterTempC)+delta).toFixed(1));
                return <Button key={delta} isDisabled={!Number.isFinite(temp) || temp<=0}
                  label={t("logs.temperature")+" "+(delta<0?"−1":"+1")+" °C"}
                  onClick={()=>edit({changedVariable:"temperature",changedValue:String(temp)})}/>;
              })}
            </HStack>
          )}
          {changedVariable === "dose" ? (
            <WeightInput label={t("logs.new-value-for-0", t("change.dose"))} value={changedValue} onChange={v => edit({changedValue: v})} />
          ) : changedVariable && changedVariable !== "none" && (
            <TextInput
              label={changedVariable === "time" ? t("journal.time") : changedVariable === "water" ? t(parent.isIced ? "next.totalInput" : "journal.water") : t("logs.new-value-for-0", t(`change.${changedVariable}`))}
              value={changedValue}
              onChange={(v) => edit({ changedValue: v })}
            />
          )}
          {changedVariable && (changedValue.trim() || (changedVariable==="ratio" && !parent.doseG)) &&
            !validChange(parent, changedVariable, changedValue) && (
              <Text role="status">{t(changedVariable === "ratio" && !parent.doseG ? "journal.noDose" : "log.change")}</Text>
            )}
        </>
      ) : (
        !d.parentId && (
          <>
            {!beans.length && !beanId && <Text>{t("journal.noBean")}</Text>}
            {beans.length > 0 && (
              <Selector
                label={t("common.beans")}
                placeholder={t("common.choose")}
                options={[...beans.map(b=>({value:b.id,label:b.name})),{value:"__new",label:t("logs.add-beans")}]}
                value={beanId || ""}
                onChange={(v) => v==="__new" ? addBean() : edit({ beanId: v })}
              />
            )}
            {((beanId && !beans.some((b) => b.id === beanId)) || (recipeId && !recipe)) && (
              <Text>{t("v2.missing")}</Text>
            )}
            {!beans.length && <Button label={t("logs.add-beans")} onClick={addBean} />}
            {d.timer ? (
              <>
                <Text>{displayRecipe(d.timer.recipe).name} · {t("digital.plan")}</Text>
              </>
            ) : (
              <Selector
                label={t("logs.recipes")}
                placeholder={t("journal.manual")}
                hasClear
                value={recipeId || null}
                options={recipes.map(displayRecipe).map((r) => ({
                  value: r.id,
                  label: r.isIced ? t("logs.0-iced", r.name) : r.name,
                }))}
                onChange={(v) => edit({ recipeId: v ?? "" })}
              />
            )}
            {recipe && !d.timer && (
              <Text type="supporting">
                {t("log.plan")} · {recipe.doseG ?? "—"} g /{" "}
                {recipe.waterG ?? "—"} g · {t("log.target")}{" "}
                {recipe.targetCupMl ?? "—"} ml
              </Text>
            )}
          </>
        )
      )}
      {split && <Text type="supporting">{split}</Text>}
      {!parent && (grinder || waterBrand) && <Text type="supporting">{[grinder?.name,waterBrand?.name].filter(Boolean).join(" · ")}</Text>}
      {d.timer&&suggestion>0&&<>
        <section className="capture-time">
          {totalTime>suggestion&&<Button label={t("brew.applyTotal",formatDuration(totalTime*1000))} onClick={()=>edit({brewTime:formatDuration(totalTime*1000)})}/>}
          <Button label={t(totalTime>suggestion ? "next.stages" : d.timer.done?"v2.apply":"v2.partial",formatDuration(suggestion*1000))}
           onClick={()=>edit({brewTime:formatDuration(suggestion*1000)})}/>
        </section>
        {totalTime>suggestion&&<Text type="supporting">{t("brew.stageTime")}</Text>}
        <Text role="status">{brewSeconds(d.brewTime)?t("digital.applied",formatDuration(Number(brewSeconds(d.brewTime))*1000)):t("digital.unset")}</Text>
      </>}
      {!parent && previousTaste && <Text type="supporting">{t("next.previous", previousTaste)}</Text>}
      <StarRating label={t("journal.score")} value={d.rating} onChange={rating=>edit({rating})} />
      <IntensityPicker value={d.intensities ?? {}} onChange={intensities => edit({ intensities })} />
      <QuickFlavors value={d.flavors ?? {}} onChange={flavors => edit({ flavors })} recent={data.history.recent} />
      {d.timer&&suggestion>0&&<Button variant="ghost" label={t("digital.adjust")} onClick={()=>setShowTime(!showTime)}/>}
      {changedVariable !== "time" && (!d.timer||!suggestion||showTime||invalidTime) && (
        <TextInput label={t("logs.brew-time-seconds")} value={d.brewTime}
          placeholder={d.timer?undefined:"2:45"} onChange={brewTime => edit({ brewTime })}
          status={invalidTime ? { type: "error", message: t("brew.invalidTime") } : undefined} />
      )}
      {!d.timer&&<Text type="supporting">{t("review.optional")}</Text>}
      {d.timer?<Collapsible trigger={t("digital.details")} isOpen={showYield||!validWeight(d.cup)||!validWeight(d.beverage??"")} onOpenChange={setShowYield}>
        <VStack gap={2}><Text type="supporting">{t("log.measured")}</Text>{yieldFields}</VStack>
      </Collapsible>:yieldFields}
      <Collapsible isOpen={expanded || invalidDetails} onOpenChange={setExpanded} trigger={t("journal.more")}>
        <VStack gap={2}>
          {parent ? (
            <TextInput
              label={t("logs.change-notes")}
              value={d.changeNote}
              onChange={(changeNote) => edit({ changeNote })}
            />
          ) : (
            <>
              <TextInput label={t("recipes.grind-setting")} value={d.grind ?? ""}
                onChange={grind => edit({ grind })} />
              {primaryGrinder && !d.grinderId && d.customGrinder==null && <Button label={t("review.apply",primaryGrinder.name)} onClick={()=>edit({grinderId:primaryGrinder.id})} />}
              <SupplyPicker kind="grinder" items={data.grinders} id={d.grinderId} custom={d.customGrinder} onChange={(grinderId,customGrinder)=>edit({grinderId,customGrinder})}/>
              {recipe?.doseG && recipe.waterG && !d.dose && !d.water ? (
                <Button label={t("brew.apply")} onClick={() => edit({
                  dose: String(recipe.doseG), water: String(recipe.waterG),
                })} />
              ) : null}
              <WeightInput label={t("logs.dose-g")} value={d.dose} onChange={dose => edit({ dose })} />
              <WeightInput label={t(recipe?.isIced ? "next.totalInput" : "logs.water-g")} value={d.water} onChange={water => edit({ water })} />
              {field("temp", t("logs.water-temperature-c"))}
              {field("tds", "TDS (%)")}
              <SupplyPicker kind="water" items={brands} id={d.waterBrandId} custom={d.customWater} onChange={(waterBrandId,customWater)=>edit({waterBrandId,customWater})}/>
            </>
          )}

        </VStack>
      </Collapsible>
      {!validRating(d.rating) && <Text role="alert">{t("v2.invalid")}</Text>}
      {parent && changedVariable && changedVariable!=="none" && changedValue && (
        <Text role="status">
          {t("v2.only", changeSummary(parent, changedVariable, changedValue))}
        </Text>
      )}
      {failed && <Banner status="error" title={t("log.failed")} />}
      <HStack className="action-bar">
        <Button
          label={isSaving ? t("common.saving") : d.timer && suggestion > 0 && !d.brewTime.trim() ? t("next.noTime") : t("common.save")}
          variant="primary"
          width="min(100%, var(--brew-submit-width))"
          isLoading={isSaving}
          isDisabled={!valid}
          onClick={save}
        />
      </HStack>
      <Button
        label={t("common.cancel")}
        variant="ghost"
        onClick={() => navigate("/logs")}
      />
      {captures().some((x) => x.id === d.id) && (
        <Button
          label={t("v2.discard")}
          variant="ghost"
          onClick={() => {
            if (confirm(t("v2.confirm"))) {
              removeCapture(d.id);
              navigate("/logs");
            }
          }}
        />
      )}
    </VStack>
  );
}
