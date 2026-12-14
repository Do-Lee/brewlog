import { BrewDescription } from "../../components/BrewDescription";
import { HStack } from "@astryxdesign/core/HStack";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";
import { beansRepo, ensureOnboardingRecipes, logsRepo, recipesRepo } from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { localeTag, t } from "../../i18n";
import { captures, loadClock } from "../../repositories/session";
import { brewPreferences } from "../../services/preferences";
import { brewLink, daysSince, orderedRecipes } from "../../services/brew-workflow";
import { displayPlan, displayRecipe } from "../../services/recipe-display";
import { formatDuration } from "../../services/timer-service";

export function HomeScreen() {
  const navigate = useNavigate();
  const clock = loadClock();
  const drafts = captures();
  const draft = drafts.find(d => d.id === clock?.id) ?? drafts[0];
  const showTimer = clock && (clock.since !== null || draft?.id !== clock.id);
  const { data, status } = useAsyncData(async () => {
    await ensureOnboardingRecipes();
    const [logs, beans, recipes] = await Promise.all([
      logsRepo.list(), beansRepo.list(), recipesRepo.list(),
    ]);
    const last = [...logs].sort((a,b) => b.brewedAt.localeCompare(a.brewedAt))[0];
    const active = beans.filter(b => b.status === "active").sort((a,b) => Number(b.isPrimary)-Number(a.isPrimary));
    const pins = brewPreferences().favorites;
    const ordered = orderedRecipes(recipes, logs, pins);
    const favorites = ordered.filter(r => pins.includes(r.id));
    const shortcuts = favorites.length ? favorites : [...new Set([
      ordered[0], recipes.find(r => !r.seedKey), recipes.find(r => r.isIced), ...ordered,
    ])].filter(r => r !== undefined);
    return {
      last, active, count: logs.length,
      bean: beans.find(b => b.id === last?.beanId),
      recipe: recipes.find(r => r.id === last?.recipeId),
      pinned: favorites.length > 0,
      shortcuts: shortcuts.slice(0,3).map(displayRecipe),
    };
  });
  const last = data?.last;
  const bean = data?.bean;
  const available = bean?.status === "active";
  const recipe = data?.recipe;
  const rebrew = last && available && recipe;
  const changed = last && recipe && (recipe.updatedAt > last.brewedAt ||
    (last.plannedSnapshot && (last.plannedSnapshot.waterG !== recipe.waterG || last.plannedSnapshot.doseG !== recipe.doseG)));
  const draftName = data?.active.find(b => b.id === draft?.beanId)?.name ?? draft?.timer?.recipe.name;
  return (
    <VStack gap={3} className="brew-home">
      <HStack className="list-search-row" gap={2}>
        <Heading level={1}>{t("nav.home")}</Heading>
        {last && <Button variant="ghost" label={t("home.see-all-stats")} onClick={() => navigate("/stats")} />}
      </HStack>
      {data && data.count > 0 && <Text type="supporting">{t("home.summary", data.count, data.active.length)}</Text>}
      {showTimer && <Button variant="primary" label={t(clock.done ? "brew.viewResult" : "brew.continue", displayRecipe(clock.recipe).name)}
        onClick={() => navigate("/timer")} />}
      {draft && (!showTimer || draft.id !== clock?.id) && (
        <Button variant={showTimer ? "secondary" : "primary"} label={[t("v2.resume"),draftName].filter(Boolean).join(" · ")}
          onClick={() => navigate("/logs/new?draft="+draft.id)} />
      )}
      {status === "error" && <Text role="alert">{t("home.could-not-load-your-logs")}</Text>}
      {last && <>
        <HStack className="list-search-row" gap={1}>
          <Heading level={2}>{t("next.last")}</Heading>
          {!draft && <Button variant="ghost" label={t("logs.quick-log")} onClick={() => navigate("/logs/new?fresh=1")} />}
        </HStack>
        <List>
          <Item as="li" href={`/logs/${last.id}`} label={bean?.name ?? t("home.brew-log")}
            labelLines={2}
            description={<BrewDescription notes={last.notes} summary={[displayPlan(last.plannedSnapshot)?.name,
              new Date(last.brewedAt).toLocaleString(localeTag(), {month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})].filter(Boolean).join(" · ")} />}
            endContent={last.rating ? t("home.rating-0",last.rating) : undefined} />
        </List>
        {last.plannedSnapshot && !last.doseG && !last.waterG && last.plannedSnapshot.doseG && last.plannedSnapshot.waterG && (
          <Text type="supporting">{t("log.plan")} · {t("brew.coffee",last.plannedSnapshot.doseG)} · {t("brew.water",last.plannedSnapshot.waterG)}</Text>
        )}
        {(last.doseG || last.waterG || last.waterTempC || last.brewTimeS || last.grindSetting) &&
          <Text>{[last.doseG && t("brew.coffee",last.doseG), last.waterG && t("brew.water",last.waterG),
            last.waterTempC && last.waterTempC+" °C", last.grindSetting, last.brewTimeS && formatDuration(last.brewTimeS*1000)].filter(Boolean).join(" · ")}</Text>}
        {!showTimer && !draft && rebrew && changed && rebrew.doseG && rebrew.waterG &&
          <Text type="supporting">{t("next.now")} · {t("brew.coffee",rebrew.doseG)} · {t("brew.water",rebrew.waterG)}</Text>}
        {!showTimer && !draft && rebrew && <Button variant="primary"
          label={changed ? t("next.updated",displayRecipe(rebrew).name) : t("next.again")}
          onClick={() => navigate(brewLink(rebrew.id,last.beanId))} />}
        {!showTimer && !draft && available && <Button variant={rebrew ? "secondary" : "primary"}
          label={t("review.same")} onClick={() => navigate("/logs/new?from="+last.id+"&same=1")} />}
      </>}
      {!showTimer && !draft && !rebrew && <Button variant={available ? "secondary" : "primary"}
        label={t("home.choose-a-recipe")} onClick={() => navigate("/brew")} />}
      {!last && !draft && <Button variant="secondary" label={t("logs.quick-log")} onClick={() => navigate(data?.active.length ? "/logs/new?fresh=1" : "/logs")} />}
      {!!data?.shortcuts.length && <>
        <Heading level={2}>{t(data.pinned ? "next.pinned" : "home.starters")}</Heading>
        <List hasDividers>
          {data.shortcuts.map(r => <Item key={r.id} as="li" href={brewLink(r.id)} label={r.name}
            description={[r.doseG && t("brew.coffee",r.doseG),r.waterG && t("brew.water",r.waterG)].filter(Boolean).join(" · ")}
            labelLines={2} descriptionLines={2} endContent={t("home.prepare")} />)}
        </List>
      </>}
      {!!data?.active.length && <>
        <Heading level={2}>{t("next.beanStart")}</Heading>
        {data.active.slice(0,3).map(b => {
          const age = daysSince(b.roastDate);
          return <Button key={b.id} variant="ghost" label={[b.name,age != null && t("common.roasted-0-days-ago",age)].filter(Boolean).join(" · ")}
            onClick={() => navigate("/brew?bean="+b.id)} />;
        })}
      </>}
    </VStack>
  );
}
