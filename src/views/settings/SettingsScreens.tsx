import { Selector } from "@astryxdesign/core/Selector";
import { brewPreferences, saveBrewPreferences } from "../../services/preferences";
import {Presets} from "../../components/SupplyPicker";
import {waterOptions} from "../../services/supply-options";
import { validWeight } from "../../services/weight";
import { version } from "../../../package.json";
import { getLocale, setLocale, t } from "../../i18n";
import { useState } from "react";
import type { ChangeEvent } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Field } from "@astryxdesign/core/Field";
import { Banner } from "@astryxdesign/core/Banner";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Section } from "@astryxdesign/core/Section";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { VStack } from "@astryxdesign/core/VStack";

import {
  importBackup,
  beansRepo,
  equipmentRepo,
  flavorNotesRepo,
  logEventsRepo,
  logsRepo,
  recipesRepo,
  recipeStepsRepo,
  tastingsRepo,
  waterBrandsRepo,
} from "../../data/repositories";
import { useAsyncData } from "../../hooks/use-async-data";
import { useAuthSession } from "../../hooks/use-auth-session";
import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import { newSyncFields } from "../../models/entity";
import {
  buildBackup,
  parseBackup,
  previewImport,
  restoreTarget,
  type BackupPayload,
  type ImportCounts,
} from "../../services/backup-service";
import { accountAuth } from "../../services/supabase/auth";

export function MyScreen() {
  const [defaults, update] = useState(brewPreferences);
  const [failed, setFailed] = useState(false);
  function select(key: "water" | "grinder", value: string | null) {
    const next = saveBrewPreferences({[key]:value ?? ""});
    if (next) update(next);
    setFailed(!next);
  }
  const { data, status } = useAsyncData(async () => {
    const [equipment, water] = await Promise.all([equipmentRepo.list(), waterBrandsRepo.list()]);
    return { equipment, water };
  });
  return (
    <VStack gap={3}>
      <Heading level={1}>{t("nav.my")}</Heading>
      <List hasDividers>
        <Item as="li" href="/equipment" label={t("nav.equipment")}
          description={data?.equipment.find(item => item.isPrimary)?.name ?? data?.equipment[0]?.name ?? t("my.gear")}
          endContent={data ? String(data.equipment.length) : undefined} />
        <Item as="li" href="/settings/water-brands" label={t("settings.water-brands")}
          description={data?.water[0]?.name ?? t("my.water")}
          endContent={data ? String(data.water.length) : undefined} />
      </List>
      {data && (data.equipment.some(e => e.type === "grinder") || data.water.length > 0) && <>
        <Heading level={2}>{t("next.supplies")}</Heading>
        <Text type="supporting">{t("next.defaults")}</Text>
        {(["grinder","water"] as const).map(key => {
          const items = key === "grinder" ? data.equipment.filter(e => e.type === "grinder") : data.water;
          return items.length ? <Selector key={key} hasClear label={t(key === "grinder" ? "next.gear" : "next.water")}
            options={items.map(row => ({label:row.name,value:row.id}))} placeholder={t("next.choose")}
            value={items.some(row => row.id === defaults[key]) ? defaults[key] : null}
            onChange={value => select(key,value)} /> : null;
        })}
        {failed && <Text role="alert">{t("next.prefsFailed")}</Text>}
      </>}
      {status === "error" && <Text role="alert">{t("my.error")}</Text>}
    </VStack>
  );
}

export function SettingsScreen() {
  const session = useAuthSession();
  const showToast = useToast();

  async function signOut() {
    const result = await accountAuth?.signOut().catch(() => null);
    showToast({ body: t(result && !result.error ? "auth.out" : "auth.failed") });
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("settings.settings")}</Heading>

      <Section>
        <VStack gap={2}>
          <Heading level={2}>{t("settings.account")}</Heading>
          <Text type="supporting" color="secondary">{t("auth.local")}</Text>
          {session ? (
            <List hasDividers>
              <Item
                as="li"
                label={session.user.email ?? t("settings.signed-in")}
                endContent={
                  <Button label={t("settings.sign-out")} size="sm" onClick={signOut} />
                }
              />
            </List>
          ) : (
            <List hasDividers>
              <Item
                as="li"
                label={t("account.sign-in")}
                href="/auth/sign-in"
              />
              <Item as="li" label={t("account.create-account")} href="/auth/sign-up" />
            </List>
          )}
        </VStack>
      </Section>

      <Section>
        <VStack gap={2}>
          <Heading level={2}>{t("settings.manage")}</Heading>
          <List hasDividers>
            <Item as="li" label={t("equipment.equipment")} href="/equipment" />
            <Item as="li" label={t("settings.water-brands")} href="/settings/water-brands" />
            <Item as="li" label={t("settings.data-management")} href="/settings/data" />
          </List>
        </VStack>
      </Section>

      <Section>
        <VStack gap={2}>
          <Heading level={2}>{t("settings.preferences")}</Heading>
          <List hasDividers>
            <Item
              as="li"
              label={t("settings.language")}
              endContent={
                <Button
                  label={t("settings.otherLocale")}
                  size="sm"
                  onClick={() => setLocale(getLocale() === "ko" ? "en" : "ko")}
                />
              }
            />
            <Item as="li" label={t("settings.version")} endContent={version} />
          </List>
        </VStack>
      </Section>


    </VStack>
  );
}

export function DataManagementScreen() {
  const [message, setMessage] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const { status, data } = useAsyncData(async () => {
    const [beans, recipes, recipeSteps, logs, events, tastings, flavors, equipment, water] =
      await Promise.all([
        beansRepo.list(),
        recipesRepo.list(),
        recipeStepsRepo.list(),
        logsRepo.list(),
        logEventsRepo.list(),
        tastingsRepo.list(),
        flavorNotesRepo.list(),
        equipmentRepo.list(),
        waterBrandsRepo.list(),
      ]);
    return { beans, recipes, recipeSteps, logs, events, tastings, flavors, equipment, water };
  }, [refreshKey]);

  async function handleExport() {
    if (!data) return;
    // outbox and meta are deliberately excluded from a backup.
    const payload = buildBackup(data);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `brewlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage(t("settings.exported-as-json"));
  }

  if (status === "loading") return <Text type="supporting">{t("common.loading")}</Text>;
  if (status === "error" || !data) {
    return (
      <VStack gap={2}>
        <Heading level={1}>{t("settings.data-management")}</Heading>
        <Banner status="error" title={t("settings.could-not-read-the-data")} />
        <Button label={t("v2.retry")} onClick={()=>setRefreshKey(v=>v+1)}/>
      </VStack>
    );
  }

  const counts: Array<[string, number]> = [
    [t("common.beans"), data.beans.length],
    [t("logs.recipes"), data.recipes.length],
    [t("settings.recipe-steps"), data.recipeSteps.length],
    [t("logs.logs"), data.logs.length],
    [t("settings.pour-events"), data.events.length],
    [t("tasting.tasting"), data.tastings.length],
    [t("settings.flavor-notes"), data.flavors.length],
    [t("equipment.equipment"), data.equipment.length],
    [t("settings.water-brands"), data.water.length],
  ];

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("settings.data-management")}</Heading>

      <Heading level={2}>{t("settings.export")}</Heading>
      <Text type="supporting" color="secondary">
        {t("settings.download-a-json-backup-the-sync-queue")}
      </Text>
      <Button label={t("settings.export-json")} onClick={handleExport} />
      {message ? <Text type="supporting">{message}</Text> : null}

      <ImportPanel
        onImported={() => setRefreshKey((key) => key + 1)}
        message={importMessage}
        setMessage={setImportMessage}
      />

      <Collapsible defaultIsOpen={false} trigger={t("settings.data-overview")}>
        <List hasDividers>
        {counts.filter(([,count])=>count>0).map(([label, count]) => (
          <Item key={label} as="li" label={label} endContent={count} />
        ))}
        </List>
      </Collapsible>


    </VStack>
  );
}

function ImportPanel({
  onImported,
  message,
  setMessage,
}: {
  onImported: () => void;
  message: string | null;
  setMessage: (value: string | null) => void;
}) {
  const [payload, setPayload] = useState<BackupPayload | null>(null);
  const [counts, setCounts] = useState<Record<string, ImportCounts> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const tableLabels: Record<string, string> = {
    beans: t("common.beans"), equipment: t("equipment.equipment"), water_brands: t("settings.water-brands"),
    recipes: t("logs.recipes"), recipe_steps: t("settings.recipe-steps"), brew_logs: t("logs.logs"),
    brew_log_events: t("settings.pour-events"), tastings: t("tasting.tasting"), flavor_notes: t("settings.flavor-notes"),
  };
  const targets = {
    beans: restoreTarget(beansRepo),
    equipment: restoreTarget(equipmentRepo),
    water_brands: restoreTarget(waterBrandsRepo),
    recipes: restoreTarget(recipesRepo),
    recipe_steps: restoreTarget(recipeStepsRepo),
    brew_logs: restoreTarget(logsRepo),
    brew_log_events: restoreTarget(logEventsRepo),
    tastings: restoreTarget(tastingsRepo),
    flavor_notes: restoreTarget(flavorNotesRepo),
  };

  const [busy, setBusy] = useState(false);
  const blocked = counts && Object.values(counts).some((count) => count.conflicts > 0);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || busy) return;
    event.target.value = "";
    setBusy(true);
    setConfirmed(false);
    setMessage(null);
    setError(null);
    setPayload(null);
    setCounts(null);
    try {
      const parsed = parseBackup(await file.text());
      if (!parsed.ok) {
        setError(parsed.error === "invalidRow" ? t("backup.row") : parsed.error);
        return;
      }
      setCounts(await previewImport(parsed.payload, targets));
      setPayload(parsed.payload);
    } catch {
      setError(t("backup.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function handleApply() {
    if (!payload || busy || !confirmed || blocked) return;
    setBusy(true);
    try {
      const result = await importBackup(payload);
      setMessage(t("settings.imported-0-records", result.applied));
      onImported();
    } catch (error) {
      setError(t(error instanceof Error && error.message === "Backup conflict" ? "review.conflict" : "backup.failed"));
    } finally {
      setPayload(null);
      setCounts(null);
      setConfirmed(false);
      setBusy(false);
    }
  }

  return (
    <VStack gap={3}>
      <Heading level={2}>{t("settings.import")}</Heading>
      <Field label={t("settings.backup-file")} inputID="import-file">
        <input
          id="import-file"
          type="file"
          accept="application/json,.json"
          disabled={busy}
          onChange={handleFile}
        />
      </Field>
      {error ? (
        <Text type="supporting" color="secondary">
          {error}
        </Text>
      ) : null}
      {counts ? (
        <List hasDividers>
          {Object.entries(counts).map(([table, count]) => (
            <Item
              key={table}
              as="li"
              label={tableLabels[table]}
              description={t("settings.add-0-update-1-conflicts-2", count.added, count.updated, count.conflicts)}
            />
          ))}
        </List>
      ) : null}
      {blocked ? <Banner status="warning" title={t("backup.conflict")} /> : null}
      {payload && !blocked ? (
        <>
          <CheckboxInput
            label={t("settings.i-understand-that-records-may-be-overwritten")}
            value={confirmed}
            onChange={(checked) => setConfirmed(checked)}
          />
          <Button
            label={t("settings.import")}
            variant="primary"
            isLoading={busy}
            isDisabled={!confirmed}
            onClick={handleApply}
          />
        </>
      ) : null}
      {message ? <Text type="supporting">{message}</Text> : null}
    </VStack>
  );
}

export function WaterBrandsScreen() {
  const [refreshKey, setRefreshKey] = useState(0);
  const { status, data } = useAsyncData(
    () => waterBrandsRepo.list(),
    [refreshKey],
  );
  const [form, setForm] = useState({ name: "", tds: "", notes: "" });
  const [editing, setEditing] = useState<Awaited<ReturnType<typeof waterBrandsRepo.get>>>();
  const editingId = editing?.id;
  const invalidTds = !validWeight(form.tds.trim());
  const [saving, setSaving] = useState(false);
  const showToast = useToast();

  async function handleSave() {
    if (saving || invalidTds || !form.name.trim()) return;
    setSaving(true);
    const existing = editing;
    const now = new Date().toISOString();
    try {
      await waterBrandsRepo.save({
        ...(existing ?? newSyncFields(undefined, "guest", now)),
        name: form.name.trim(),
        tdsPpm: form.tds.trim() ? Number(form.tds) : null,
        notes: form.notes || null,
      });
    } catch {
      showToast({ body: t("log.failed") });
      return;
    } finally {
      setSaving(false);
    }
    setForm({ name: "", tds: "", notes: "" });
    setEditing(undefined);
    setRefreshKey((key) => key + 1);
  }

  async function handleDelete(id: string, version:number) {
    await waterBrandsRepo.remove(id,version);
    if (id === editingId) {
      setEditing(undefined);
      setForm({ name: "", tds: "", notes: "" });
    }
    setRefreshKey((key) => key + 1);
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("settings.water-brands")}</Heading>
      {status === "loading" && <Text role="status">{t("common.loading")}</Text>}
      {status === "error" && <Button label={t("v2.retry")} onClick={()=>setRefreshKey(v=>v+1)}/>}
      {!editing && data && data.length>0 && <>
        <Heading level={2}>{t("settings.saved-brands")}</Heading>
        <List hasDividers>
          {data.map((brand) => (
            <Item
              key={brand.id}
              as="li"
              label={brand.name}
              description={
                brand.tdsPpm === null ? undefined : `TDS ${brand.tdsPpm} ppm`
              }
              endContent={
                <>
                  <Button
                    label={t("common.edit")}
                    size="sm"
                    onClick={() => {
                      setEditing(brand);
                      setForm({
                        name: brand.name,
                        tds: brand.tdsPpm === null ? "" : String(brand.tdsPpm),
                        notes: brand.notes ?? "",
                      });
                    }}
                  />
                  <ConfirmDeleteButton subject={brand.name}
                    label={t("settings.delete")}
                    onConfirm={() => handleDelete(brand.id,brand.version)}
                  />
                </>
              }
            />
          ))}
        </List>
      </>}

      <Presets label={t("supply.water")} names={waterOptions} value={form.name}
        choose={name=>setForm(prev=>({...prev,name:name||(!waterOptions.includes(prev.name)?prev.name:"")}))}/>
      <TextInput
        label={t("common.name")}
        value={form.name}
        onChange={(value) => setForm((previous) => ({ ...previous, name: value }))}
        isRequired
      />
      <TextInput
        label="TDS (ppm)"
        status={invalidTds ? {type:"error",message:t("review.invalid")} : undefined}
        value={form.tds}
        onChange={(value) => setForm((previous) => ({ ...previous, tds: value }))}
        inputMode="decimal"
      />
      <TextInput
        label={t("common.notes")}
        value={form.notes}
        onChange={(value) => setForm((previous) => ({ ...previous, notes: value }))}
      />
      <VStack className="action-bar">
        <Button
          label={editingId ? t("settings.save-changes") : t("settings.add-brand")}
          variant="primary"
          width="min(100%, var(--brew-submit-width))"
          isLoading={saving}
          isDisabled={saving || invalidTds || !form.name.trim()}
          onClick={handleSave}
        />
      </VStack>
      {editingId ? (
        <Button
          label={t("settings.cancel-editing")}
          variant="ghost"
          onClick={() => {
            setEditing(undefined);
            setForm({ name: "", tds: "", notes: "" });
          }}
        />
      ) : null}

    </VStack>
  );
}
