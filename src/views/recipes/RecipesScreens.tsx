import { RecipePin } from "../../components/RecipePin";
import { brewLink, orderedRecipes } from "../../services/brew-workflow";
import { brewPreferences } from "../../services/preferences";
import { beansRepo, logsRepo } from "../../data/repositories";
import { useSearchParams } from "react-router-dom";
import { loadClock } from "../../repositories/session";
import {SupplyPicker} from "../../components/SupplyPicker";
import {resolveSupply} from "../../services/supply-options";
import {Preview} from "../timer/Guide";
import {supportsPour} from "../../services/pour-guide";
import {POUR_PATTERNS,type PourPattern} from "../../models/types";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { WeightInput } from "../../components/WeightInput";
import { validWeight } from "../../services/weight";
import { displayRecipe, displayStep, recipeDuration } from "../../services/recipe-display";
import { saveTogether } from "../../data/repositories";
import { put, remove, type Write } from "../../repositories/repository";
import { useToast } from "@astryxdesign/core/Toast";
import { t } from "../../i18n";
import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/HStack";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate, useParams } from "react-router-dom";

import {
  ensureOnboardingRecipes,
  recipesRepo,
  recipeStepsRepo,
  equipmentRepo, waterBrandsRepo,
} from "../../data/repositories";
import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import { useAsyncData } from "../../hooks/use-async-data";
import { useDraft } from "../../hooks/use-draft";
import { newSyncFields } from "../../models/entity";
import type {
  BrewMethod,
  Recipe,
  RecipeStep,
} from "../../models/types";
import { BREW_METHODS } from "../../models/types";
import { hotWaterG, ratio } from "../../services/parameter-service";

const METHOD_LABELS: Record<BrewMethod, string> = {
  v60: "V60",
  kalita: "Kalita",
  chemex: "Chemex",
  origami: "Origami",
  switch: "Switch",
  aeropress: "AeroPress",
  french_press: "French press",
  get other() { return t("equipment.other"); },
};

function toBrewMethod(value: string | null): BrewMethod {
  return BREW_METHODS.includes(value as BrewMethod)
    ? (value as BrewMethod)
    : "v60";
}

function toNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

interface StepForm {
  pourPattern?: PourPattern | null;
  pourSeconds?:string;
  id: string | null;
  title: string;
  targetWaterG: string;
  durationS: string;
  removed: boolean;
}

function GuideDisclosure({trigger,children}:{trigger:string;children:React.ReactNode}) {
  const [open,setOpen]=useState(false);
  return <Collapsible isOpen={open} onOpenChange={setOpen} trigger={trigger}>
    {open ? children : null}
  </Collapsible>;
}

export function RecipesListScreen({ forBrewing = false }: { forBrewing?: boolean }) {
  const [params] = useSearchParams();
  const beanId = forBrewing ? params.get("bean") : null;
  const [pins] = useState(() => brewPreferences().favorites);
  const {data: selected} = useAsyncData(async () => beanId ? beansRepo.get(beanId) : null, [beanId]);
  const [clock] = useState(() => forBrewing ? loadClock() : null);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { status, data } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    const [recipes, steps] = await Promise.all([recipesRepo.list(),recipeStepsRepo.list()]);
    const durations = new Map<string,number>();
    for (const step of steps) {
      durations.set(step.recipeId,(durations.get(step.recipeId) ?? 0) + (step.durationS ?? 0));
    }
    const sorted = forBrewing ? orderedRecipes(recipes, await logsRepo.list(), pins) : recipes;
    return sorted.map(r => ({
      ...displayRecipe(r),
      seconds: durations.get(r.id) ?? 0,
      brewRatio: ratio(r.doseG, r.waterG),
    }));
  });

  const nameCounts = new Map<string, number>();
  for (const recipe of data ?? []) {
    nameCounts.set(recipe.name, (nameCounts.get(recipe.name) ?? 0) + 1);
  }
  const filteredRecipes =
    data?.filter((recipe) =>
      recipe.name.toLowerCase().includes(query.trim().toLowerCase()),
    ) ?? [];

  return (
    <VStack gap={3}>
      <HStack gap={2} className="list-search-row">
        <Heading level={1}>{t(forBrewing ? "brew.selectRecipe" : "logs.recipes")}</Heading>
        <Button
          label={t(forBrewing ? "brew.manage" : "equipment.add")}
          variant="secondary"
          onClick={() => navigate(forBrewing ? "/recipes" : "/recipes/new")}
        />
      </HStack>
      {beanId && selected && <Text>{t("next.selected", selected.name)}</Text>}
      {forBrewing && (clock ? (
        <Button variant="primary" label={t(clock.done ? "brew.viewResult" : "brew.continue", displayRecipe(clock.recipe).name)} onClick={() => navigate("/timer")} />
      ) : <Text type="supporting">{t("brew.pickHint")}</Text>)}
      {status === "ready" && data.length > (forBrewing ? 6 : 0) && (
        <>
        <TextInput
          label={t("recipes.search-recipes")}
          width="100%"
          isLabelHidden
          hasClear
          placeholder={t("recipes.search-recipes")}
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
      {status === "error" ? (
        <Text type="supporting" color="secondary">
          {t("recipes.could-not-load-recipes")}
        </Text>
      ) : null}
      {status === "ready" && data.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title={t("recipes.no-recipes-yet")}
          description={t("recipes.create-your-first-recipe")}
        />
      ) : null}
      {status === "ready" && data.length > 0 && filteredRecipes.length === 0 ? (
        <Text type="supporting" color="secondary">
          {t("common.no-results")}
        </Text>
      ) : null}
      {status === "ready" && filteredRecipes.length > 0 ? (
        <List hasDividers>
          {filteredRecipes.map((recipe) => (
            <Item
              key={recipe.id}
              as="li"
              label={recipe.name}
              labelLines={2}
              descriptionLines={3}
              description={[
                forBrewing && pins.includes(recipe.id) && t("next.pinTag"),
                METHOD_LABELS[recipe.brewMethod],
                recipe.isIced ? t("recipes.iced") : t("recipes.hot"),
                recipe.doseG && (forBrewing ? t("brew.coffee", recipe.doseG) : recipe.doseG+" g"), recipe.waterG && (forBrewing ? t("brew.water", recipe.waterG) : recipe.waterG+" g"),
                recipeDuration(recipe.seconds),
                !forBrewing && recipe.brewRatio != null && `${t("logs.ratio")} 1:${recipe.brewRatio}`,
                (nameCounts.get(recipe.name) ?? 0) > 1 ? recipe.attribution ?? new Date(recipe.updatedAt).toLocaleDateString() : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              endContent={forBrewing ? "›" : undefined}
              className="num"
              href={forBrewing ? brewLink(recipe.id,beanId) : `/recipes/${recipe.id}`}
            />
          ))}
        </List>
      ) : null}
    </VStack>
  );
}

export function RecipeDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { status, data } = useAsyncData(async () => {
    if (!id) return null;
    const recipe = await recipesRepo.get(id);
    if (!recipe || recipe.deletedAt) return null;
    const steps = (await recipeStepsRepo.list())
      .filter((step) => step.recipeId === id)
      .sort((a, b) => a.stepOrder - b.stepOrder);
    const brand = recipe.waterBrandId ? await waterBrandsRepo.get(recipe.waterBrandId) : null;
    return { brand, recipe: displayRecipe(recipe), steps: steps.map(step => displayStep(recipe, step, steps)) };
  }, [id]);

  if (status === "loading") return <Text type="supporting">{t("common.loading")}</Text>;
  if (status === "error" || !data) {
    return (
      <VStack gap={2}>
        <Heading level={1}>{t("recipes.recipe-details")}</Heading>
        <Text type="supporting" color="secondary">
          {t("recipes.could-not-find-this-recipe")}
        </Text>
        <Button label={t("common.back-to-list")} onClick={() => navigate("/recipes")} />
      </VStack>
    );
  }

  const { recipe, steps } = data;
  const hotWater = recipe.isIced ? hotWaterG(recipe.waterG, recipe.iceG) : null;

  async function handleDelete() {
    if (!id) return;
    await recipesRepo.remove(id,recipe.version);
    navigate("/recipes");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{recipe.name}</Heading>
      <RecipePin key={recipe.id} id={recipe.id} />
      <Text type="supporting">
        {[METHOD_LABELS[recipe.brewMethod], recipe.isIced ? t("recipes.iced") : t("recipes.hot"), recipe.attribution]
          .filter(Boolean)
          .join(" · ")}
      </Text>

      <Button
        label={t("review.prepare")}
        variant="primary"
        width="min(100%, var(--brew-submit-width))"
        onClick={() => navigate(`/timer?recipe=${recipe.id}`)}
      />
      <List hasDividers>
        {data.brand && <Item as="li" label={t("settings.water-brands")} endContent={data.brand.name} />}
        <Item as="li" label={t("common.beans")} endContent={`${recipe.doseG ?? "—"} g`} />
        <Item
          as="li"
          label={recipe.isIced ? t("recipes.total-water-including-ice") : t("tasting.water")}
          endContent={`${recipe.waterG ?? "—"} g`}
        />
        {recipe.isIced ? (
          <>
            <Item as="li" label={t("recipes.ice")} endContent={`${recipe.iceG ?? "—"} g`} />
            <Item as="li" label={t("recipes.hot-water")} endContent={`${hotWater ?? "—"} g`} />
          </>
        ) : null}
        <Item as="li" label={t("log.target")} endContent={`${recipe.targetCupMl ?? "—"} ml`} />
        <Item as="li" label={t("logs.ratio")} endContent={ratio(recipe.doseG, recipe.waterG) ?? "—"} />
        <Item as="li" label={t("logs.temperature")} endContent={`${recipe.waterTempC ?? "—"}°C`} />
        <Item as="li" label={t("logs.grind")} endContent={recipe.grindSetting ?? "—"} />
      </List>

      {supportsPour(recipe.brewMethod)&&steps.length>0&&<GuideDisclosure trigger={t("pour.preview")}><Preview recipe={recipe} steps={steps}/></GuideDisclosure>}
      <Heading level={2}>{t("recipes.steps")}</Heading>
      <List hasDividers>
        {steps.map((step) => (
          <Item
            key={step.id}
            as="li"
            label={`${step.stepOrder + 1}. ${step.title ?? t("recipes.steps")}`}
            description={step.instruction ?? undefined}
            endContent={`${step.targetWaterG ?? "—"} g · ${step.durationS ?? "—"}s`}
          />
        ))}
        {steps.length === 0 ? (
          <Item as="li" label={t("recipes.no-steps-yet")} />
        ) : null}
      </List>

      <Button label={t("recipes.log-this-recipe")} onClick={() => navigate(`/logs/new?recipe=${recipe.id}`)} />
      <Button
        label={t("common.edit")}
        variant="ghost"
        onClick={() => navigate(`/recipes/${recipe.id}/edit`)}
      />
      <ConfirmDeleteButton subject={recipe.name} onConfirm={handleDelete} />
    </VStack>
  );
}

export function RecipeFormScreen() {
  const showToast = useToast();
  const { id } = useParams();
  const navigate = useNavigate();
  const {data: grinders}=useAsyncData(async()=>(await equipmentRepo.list()).filter(g=>g.type==="grinder"));
  const {data: brands} = useAsyncData(() => waterBrandsRepo.list());
  const loadedRecipe = useRef<Recipe | null>(null);
  const loadedSteps = useRef(new Map<string, RecipeStep>());
  const isNew = id === undefined;
  const [editForm, setEditForm] = useState({
    name: "",
    brewMethod: "v60" as BrewMethod,
    isIced: false,
    doseG: "",
    waterG: "",
    targetCupMl: "",
    iceG: "",
    waterBrandId: "",
    grinderId:"",
    customGrinder:null as string|null,
    customWater:null as string|null,
    waterTempC: "",
    grindSetting: "",
    notes: "",
  });
  const [draftForm, setDraftForm, clearDraftForm] = useDraft("recipe-form:new", {
    name: "",
    brewMethod: "v60" as BrewMethod,
    isIced: false,
    doseG: "",
    waterG: "",
    targetCupMl: "",
    iceG: "",
    waterBrandId: "",
    grinderId:"",
    customGrinder:null as string|null,
    customWater:null as string|null,
    waterTempC: "",
    grindSetting: "",
    notes: "",
  });
  const form = isNew ? draftForm : editForm;
  const setForm = isNew ? setDraftForm : setEditForm;
  const [editSteps, setEditSteps] = useState<StepForm[]>([]);
  const [draftSteps, setDraftSteps, clearDraftSteps] =
    useDraft<StepForm[]>("recipe-form:new-steps", []);
  const steps = isNew ? draftSteps : editSteps;
  const setSteps = isNew ? setDraftSteps : setEditSteps;
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(id === undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    Promise.all([recipesRepo.get(id), recipeStepsRepo.list()]).then(
      ([recipe, allSteps]) => {
        if (cancelled) return;
        if (!recipe || recipe.deletedAt) {
          setUnavailable(true);
          return;
        }
        loadedRecipe.current = recipe;
        const localized = displayRecipe(recipe);
        setForm({
          name: localized.name,
          brewMethod: recipe.brewMethod,
          isIced: recipe.isIced,
          doseG: recipe.doseG === null ? "" : String(recipe.doseG),
          targetCupMl: String(recipe.targetCupMl ?? ""),
          waterG: recipe.waterG === null ? "" : String(recipe.waterG),
          iceG: recipe.iceG === null ? "" : String(recipe.iceG),
          grinderId:recipe.grinderId??"",customGrinder:null,customWater:null,
          waterBrandId: recipe.waterBrandId ?? "",
          waterTempC: recipe.waterTempC === null ? "" : String(recipe.waterTempC),
          grindSetting: localized.grindSetting ?? "",
          notes: recipe.notes ?? "",
        });
        const mine = allSteps
          .filter((step) => step.recipeId === id)
          .sort((a, b) => a.stepOrder - b.stepOrder);
        mine.forEach((step) => loadedSteps.current.set(step.id, step));
        setSteps(
          mine.map((step) => ({
            id: step.id,
            pourPattern:step.pourPattern,
            pourSeconds:String(step.pourSeconds??""),
            title: displayStep(recipe, step).title ?? "",
            targetWaterG: step.targetWaterG === null ? "" : String(step.targetWaterG),
            durationS: step.durationS === null ? "" : String(step.durationS),
            removed: false,
          })),
        );
        setReady(true);
      },
    ).catch(() => {
      if (!cancelled) setUnavailable(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  function update(key: keyof typeof form, value: string | boolean) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function updateStep(index: number, patch: Partial<StepForm>) {
    setSteps((previous) =>
      previous.map((step, i) => (i === index ? { ...step, ...patch } : step)),
    );
  }

  const iceError = form.isIced && form.iceG && Number(form.iceG) >= Number(form.waterG)
    ? t("recipes.invalidIce") : undefined;
  const validSeconds = (raw: string) => !raw || (/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) && Number(raw)>0);
  const validPour=(step:StepForm)=>!step.pourSeconds||(/^\d+$/.test(step.pourSeconds)&&Number(step.pourSeconds)>0&&Number(step.pourSeconds)<=Number(step.durationS));
  const canSave = [form.customWater,form.customGrinder].every(name=>name==null||name.trim()) && steps.every(step => step.removed || (validWeight(step.targetWaterG) && validSeconds(step.durationS)&&validPour(step)))
    && validWeight(form.targetCupMl ?? "") && validWeight(form.waterTempC) && !!form.name.trim() && validWeight(form.doseG) && validWeight(form.waterG)
    && (!form.isIced || (validWeight(form.iceG) && !iceError));

  async function handleSave() {
    if (!canSave || isSaving) return;
    setIsSaving(true);
    let savedId: string;
    try {
      const existing = id ? loadedRecipe.current : null;
      const localized = existing && displayRecipe(existing);
      const now = new Date().toISOString();
      const supplies:Write[]=[];
      const recipe: Recipe = {
        ...(existing ?? newSyncFields(undefined, "guest", now)),
        name: existing && form.name === localized?.name ? existing.name : form.name.trim(),
        brewMethod: form.brewMethod,
        doseG: toNumber(form.doseG),
        waterG: toNumber(form.waterG),
        targetCupMl: toNumber(form.targetCupMl ?? ""),
        isIced: form.isIced,
        iceG: form.isIced ? toNumber(form.iceG) : null,
        waterTempC: toNumber(form.waterTempC),
        grinderId: resolveSupply("grinder",grinders??[],form.grinderId,form.customGrinder,supplies),
        grindSetting: existing && form.grindSetting === localized?.grindSetting ? existing.grindSetting : form.grindSetting || null,
        grindUnit: existing?.grindUnit ?? null,
        waterBrandId: resolveSupply("water",brands??[],form.waterBrandId,form.customWater,supplies),
        bypassG: existing?.bypassG ?? null,
        attribution: existing?.attribution ?? null,
        sourceUrl: existing?.sourceUrl ?? null,
        seedKey: existing?.seedKey ?? null,
        parentRecipeId: existing?.parentRecipeId ?? null,
        notes: form.notes || null,
      };
      if (recipe.iceG !== null && (recipe.waterG === null || recipe.iceG >= recipe.waterG)) {
        setIsSaving(false);
        showToast({ body: t("recipes.invalidIce") });
        return;
      }
      const writes: Write[] = [...supplies,put("recipes", recipe)];

      let order = 0;
      for (const step of steps) {
        if (step.removed) {
          if (step.id) writes.push(remove("recipe_steps", step.id,loadedSteps.current.get(step.id)?.version));
          continue;
        }
        const original = step.id ? loadedSteps.current.get(step.id) : undefined;
        const entity: RecipeStep = {
          ...(original ?? newSyncFields(undefined, "guest", now)),
          recipeId: recipe.id,
          stepOrder: order,
          pourPattern:step.pourPattern??null,
          pourSeconds:step.pourSeconds?Number(step.pourSeconds):null,
          title: original && existing && step.title === displayStep(existing, original).title
            ? original.title : step.title || null,
          instruction: original?.instruction ?? null,
          targetWaterG: toNumber(step.targetWaterG),
          durationS: Number.isSafeInteger(Number(step.durationS)) ? toNumber(step.durationS) : null,
          temperatureC: original?.temperatureC ?? null,
        };
        writes.push(put("recipe_steps", entity));
        order += 1;
      }
      await saveTogether(writes);
      savedId = recipe.id;
    } catch {
      setIsSaving(false);
      showToast({ body: t("log.failed") });
      return;
    }
    setIsSaving(false);
    if (isNew) { clearDraftForm(); clearDraftSteps(); }
    navigate(`/recipes/${savedId}`);
  }

  if (unavailable) return (
    <VStack gap={2}>
      <Heading level={1}>{t("v2.missing")}</Heading>
      <Button label={t("common.back-to-list")} onClick={() => navigate("/recipes")} />
    </VStack>
  );
  if (!ready) return <Text type="supporting">{t("common.loading")}</Text>;

  return (
    <VStack gap={3}>
      <Heading level={1}>{id ? t("recipes.edit-recipe") : t("recipes.create-recipe")}</Heading>

      <TextInput
        label={t("common.name")}
        value={form.name}
        onChange={(value) => update("name", value)}
        isRequired
      />
      <Selector
        placeholder={t("common.choose")}
        searchPlaceholder={t("common.search")}
        emptyText={t("common.no-options")}
        emptySearchText={t("common.no-results-alt")}
        label={t("recipes.brew-method")}
        options={BREW_METHODS.map((method) => ({
          value: method,
          label: METHOD_LABELS[method],
        }))}
        value={form.brewMethod}
        onChange={(value) => update("brewMethod", toBrewMethod(value))}
      />
      <CheckboxInput
        label={t("recipes.brew-over-ice")}
        value={form.isIced}
        onChange={(checked) => update("isIced", checked)}
      />

      <WeightInput label={t("logs.dose-g")} value={form.doseG} onChange={(value) => update("doseG", value)} />
      <TextInput
        label={`${t("log.target")} (ml)`}
        status={!validWeight(form.targetCupMl ?? "") ? {type:"error",message:t("review.invalid")} : undefined}
        value={form.targetCupMl ?? ""}
        onChange={(value) => update("targetCupMl", value)}
        inputMode="decimal"
      />
      <WeightInput label={t("recipes.total-water-g")} value={form.waterG} onChange={(value) => update("waterG", value)} />
      {form.isIced ? (
        <WeightInput error={iceError} label={t("recipes.ice-g")} value={form.iceG} onChange={(value) => update("iceG", value)} />
      ) : null}
      <Text type="supporting" color="secondary">
        {t("logs.ratio")} {ratio(toNumber(form.doseG), toNumber(form.waterG)) ?? "—"}
        {form.isIced
          ? t("recipes.hot-water-0-g", hotWaterG(toNumber(form.waterG), toNumber(form.iceG)) ?? "—")
          : ""}
      </Text>
      <Collapsible defaultIsOpen={false} trigger={t("recipes.conditions")}>
        <VStack gap={2}>
          <TextInput label={t("logs.water-temperature-c")} value={form.waterTempC} status={!validWeight(form.waterTempC) ? {type:"error",message:t("review.invalid")} : undefined} onChange={(value) => update("waterTempC", value)} inputMode="decimal" />
          <TextInput label={t("recipes.grind-setting")} value={form.grindSetting} onChange={(value) => update("grindSetting", value)} />
          {grinders&&<SupplyPicker kind="grinder" items={grinders} id={form.grinderId} custom={form.customGrinder} onChange={(grinderId,customGrinder)=>setForm(prev=>({...prev,grinderId,customGrinder}))}/>}
          {brands&&<SupplyPicker kind="water" items={brands} id={form.waterBrandId} custom={form.customWater} onChange={(waterBrandId,customWater)=>setForm(prev=>({...prev,waterBrandId,customWater}))}/>}
        </VStack>
      </Collapsible>

      <Heading level={2}>{t("recipes.steps")}</Heading>
      {steps.map((step, index) => step.removed ? <Button key={step.id ?? `new-${index}`} label={t("review.undo")} onClick={() => updateStep(index,{removed:false})} /> : (
        <VStack key={step.id ?? `new-${index}`} gap={1}>
          <TextInput
            label={t("recipes.step-0-title", steps.slice(0,index+1).filter(s => !s.removed).length)}
            value={step.title}
            onChange={(value) => updateStep(index, { title: value })}
          />
          <TextInput
            label={t("recipes.cumulative-water-g")}
            value={step.targetWaterG}
            status={!validWeight(step.targetWaterG) ? {type:"error",message:t("review.invalid")} : undefined}
            onChange={(value) => updateStep(index, { targetWaterG: value })}
            inputMode="decimal"
          />
          <TextInput
            label={t("recipes.time-seconds")}
            value={step.durationS}
            status={!validSeconds(step.durationS) ? {type:"error",message:t("review.seconds")} : undefined}
            onChange={(value) => updateStep(index, { durationS: value })}
            inputMode="numeric"
          />
          {(supportsPour(form.brewMethod)||!validPour(step))&&<GuideDisclosure trigger={t("pour.pattern")+" · "+t(`pour.${step.pourPattern??"auto"}`)}>
          <Selector label={t("pour.pattern")} value={step.pourPattern??"auto"} options={[{value:"auto",label:t("pour.auto")},...POUR_PATTERNS.map(value=>({value,label:t(`pour.${value}`)}))]} onChange={value=>updateStep(index,{pourPattern:POUR_PATTERNS.find(p=>p===value)??null})}/>
          <TextInput label={t("pour.seconds")} value={step.pourSeconds??""} placeholder={t("pour.auto")} inputMode="numeric" onChange={pourSeconds=>updateStep(index,{pourSeconds})}/>
          </GuideDisclosure>}
          {!validPour(step)&&<Text role="alert">{t("pour.error")}</Text>}
          <Button label={t("review.duplicate")} variant="ghost"
            onClick={() => setSteps(prev => [...prev.slice(0,index+1), {...step,id:null}, ...prev.slice(index+1)])} />
          <Button
            label={t("recipes.remove-step")}
            size="sm"
            onClick={() => updateStep(index, { removed: true })}
          />
        </VStack>
      ))}
      <Button
        label={t("recipes.add-step")}
        size="sm"
        onClick={() =>
          setSteps((previous) => [
            ...previous,
            { id: null, title: "", targetWaterG: "", durationS: "", removed: false },
          ])
        }
      />

      <TextInput label={t("common.notes")} value={form.notes} onChange={(value) => update("notes", value)} />

      <HStack className="action-bar">
        <Button
          label={isSaving ? t("common.saving") : t("common.save")}
          variant="primary"
          width="min(100%, var(--brew-submit-width))"
          isLoading={isSaving}
          isDisabled={!canSave}
          onClick={handleSave}
        />
      </HStack>
      <Button
        label={t("common.cancel")}
        variant="ghost"
        onClick={() => navigate(id ? `/recipes/${id}` : "/recipes")}
      />
    </VStack>
  );
}
