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
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";

import {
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
import {
  getShowAdvancedParameters,
  setShowAdvancedParameters,
} from "../../services/preferences";
import { ConfirmDeleteButton } from "../../components/ConfirmDeleteButton";
import { newSyncFields } from "../../models/entity";
import {
  applyImport,
  parseBackup,
  previewImport,
  restoreTarget,
  type BackupPayload,
  type ImportCounts,
} from "../../services/backup-service";
import { supabase } from "../../services/supabase/client";

export function SettingsScreen() {
  const session = useAuthSession();
  const showToast = useToast();
  const navigate = useNavigate();
  const [showAdvanced, setShowAdvanced] = useState(getShowAdvancedParameters);

  async function signOut() {
    await supabase?.auth.signOut();
    showToast({ body: "로그아웃했어요." });
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>설정</Heading>

      <Section>
        <VStack gap={2}>
          <Heading level={2}>계정</Heading>
          {session ? (
            <List hasDividers>
              <Item
                as="li"
                label={session.user.email ?? "로그인됨"}
                description="로그인됨"
                endContent={
                  <Button label="로그아웃" size="sm" onClick={signOut} />
                }
              />
            </List>
          ) : (
            <List hasDividers>
              <Item
                as="li"
                label="로그인"
                description="기록을 계정에 보관하고 여러 기기에서 이어 쓰기"
                href="/auth/sign-in"
              />
              <Item as="li" label="계정 만들기" href="/auth/sign-up" />
            </List>
          )}
        </VStack>
      </Section>

      <Section>
        <VStack gap={2}>
          <Heading level={2}>관리</Heading>
          <List hasDividers>
            <Item as="li" label="장비" endContent="관리" href="/equipment" />
            <Item as="li" label="물 브랜드" endContent="관리" href="/settings/water-brands" />
            <Item as="li" label="데이터 관리" endContent="내보내기" href="/settings/data" />
          </List>
        </VStack>
      </Section>

      <Section>
        <VStack gap={2}>
          <Heading level={2}>환경</Heading>
          <List hasDividers>
            <Item
              as="li"
              label="고급 파라미터 표시"
              endContent={
                <Switch
                  label="고급 파라미터 표시"
                  isLabelHidden
                  value={showAdvanced}
                  onChange={(checked) => {
                    setShowAdvanced(checked);
                    setShowAdvancedParameters(checked);
                  }}
                />
              }
            />
            <Item as="li" label="버전" endContent="0.1.0" />
          </List>
        </VStack>
      </Section>

      <Section>
        <VStack gap={2}>
          <Heading level={2}>위험 구역</Heading>
          <Text type="supporting" color="secondary">
            계정을 삭제하면 되돌릴 수 없어요.
          </Text>
          <Button
            label="계정 삭제"
            variant="destructive"
            onClick={() => navigate("/settings/account/delete")}
          />
        </VStack>
      </Section>
    </VStack>
  );
}

export function DataManagementScreen() {
  const navigate = useNavigate();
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
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      tables: {
        beans: data.beans,
        recipes: data.recipes,
        recipe_steps: data.recipeSteps,
        brew_logs: data.logs,
        brew_log_events: data.events,
        tastings: data.tastings,
        flavor_notes: data.flavors,
        equipment: data.equipment,
        water_brands: data.water,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `brewlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("JSON으로 내보냈어요.");
  }

  if (status === "loading") return <Text type="supporting">불러오는 중…</Text>;
  if (status === "error" || !data) {
    return (
      <VStack gap={2}>
        <Heading level={1}>데이터 관리</Heading>
        <Banner status="error" title="데이터를 읽지 못했어요." />
      </VStack>
    );
  }

  const counts: Array<[string, number]> = [
    ["원두", data.beans.length],
    ["레시피", data.recipes.length],
    ["레시피 단계", data.recipeSteps.length],
    ["기록", data.logs.length],
    ["푸어 이벤트", data.events.length],
    ["테이스팅", data.tastings.length],
    ["향미 노트", data.flavors.length],
    ["장비", data.equipment.length],
    ["물 브랜드", data.water.length],
  ];

  return (
    <VStack gap={3}>
      <Heading level={1}>데이터 관리</Heading>

      <Collapsible trigger="데이터 현황">
        <List hasDividers>
        {counts.map(([label, count]) => (
          <Item key={label} as="li" label={label} endContent={count} />
        ))}
        </List>
      </Collapsible>

      <Heading level={2}>내보내기</Heading>
      <Text type="supporting" color="secondary">
        백업을 JSON 파일로 내려받아요. 동기화 대기열과 커서는 포함하지 않아요.
      </Text>
      <Button label="JSON으로 내보내기" onClick={handleExport} />
      {message ? <Text type="supporting">{message}</Text> : null}

      <ImportPanel
        onImported={() => setRefreshKey((key) => key + 1)}
        message={importMessage}
        setMessage={setImportMessage}
      />

      <Heading level={2}>위험 구역</Heading>
      <Button
        label="계정 삭제"
        variant="destructive"
        onClick={() => navigate("/settings/account/delete")}
      />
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

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const parsed = parseBackup(await file.text());
    setConfirmed(false);
    setMessage(null);
    if (!parsed.ok) {
      setError(parsed.error);
      setPayload(null);
      setCounts(null);
      return;
    }
    setError(null);
    setPayload(parsed.payload);
    setCounts(await previewImport(parsed.payload, targets));
  }

  async function handleApply() {
    if (!payload) return;
    const result = await applyImport(payload, targets);
    setMessage(`${result.applied}개를 가져왔어요.`);
    setPayload(null);
    setCounts(null);
    setConfirmed(false);
    onImported();
  }

  return (
    <VStack gap={3}>
      <Heading level={2}>가져오기</Heading>
      <Field label="백업 파일" inputID="import-file">
        <input
          id="import-file"
          type="file"
          accept="application/json,.json"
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
              label={table}
              description={`추가 ${count.added} · 갱신 ${count.updated} · 충돌 ${count.conflicts}`}
            />
          ))}
        </List>
      ) : null}
      {payload ? (
        <>
          <CheckboxInput
            label="덮어쓰기를 이해했어요"
            value={confirmed}
            onChange={(checked) => setConfirmed(checked)}
          />
          <Button
            label="가져오기"
            variant="primary"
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
  const [editingId, setEditingId] = useState<string | null>(null);

  async function handleSave() {
    if (!form.name.trim()) return;
    const existing = editingId ? await waterBrandsRepo.get(editingId) : undefined;
    const now = new Date().toISOString();
    await waterBrandsRepo.save({
      ...(existing ?? newSyncFields(undefined, "guest", now)),
      name: form.name.trim(),
      tdsPpm: (() => {
        const parsed = Number(form.tds);
        return form.tds && Number.isFinite(parsed) && parsed > 0
          ? parsed
          : null;
      })(),
      notes: form.notes || null,
    });
    setForm({ name: "", tds: "", notes: "" });
    setEditingId(null);
    setRefreshKey((key) => key + 1);
  }

  async function handleDelete(id: string) {
    await waterBrandsRepo.remove(id);
    setRefreshKey((key) => key + 1);
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>물 브랜드</Heading>
      <Text type="supporting" color="secondary">
        레시피의 기본 물과 기록의 실제 물에 사용돼요.
      </Text>

      <TextInput
        label="이름"
        value={form.name}
        onChange={(value) => setForm((previous) => ({ ...previous, name: value }))}
        isRequired
      />
      <TextInput
        label="TDS (ppm)"
        value={form.tds}
        onChange={(value) => setForm((previous) => ({ ...previous, tds: value }))}
        inputMode="decimal"
      />
      <TextInput
        label="메모"
        value={form.notes}
        onChange={(value) => setForm((previous) => ({ ...previous, notes: value }))}
      />
      <Button
        label={editingId ? "수정 저장" : "브랜드 추가"}
        variant="primary"
        width="min(100%, 360px)"
        isDisabled={!form.name.trim()}
        onClick={handleSave}
      />
      {editingId ? (
        <Button
          label="편집 취소"
          variant="ghost"
          onClick={() => {
            setEditingId(null);
            setForm({ name: "", tds: "", notes: "" });
          }}
        />
      ) : null}

      <Heading level={2}>등록된 브랜드</Heading>
      {status === "loading" ? <Text type="supporting">불러오는 중…</Text> : null}
      {status === "ready" && data.length === 0 ? (
        <Text type="supporting" color="secondary">
          아직 등록된 브랜드가 없어요.
        </Text>
      ) : null}
      {status === "ready" && data.length > 0 ? (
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
                    label="편집"
                    size="sm"
                    onClick={() => {
                      setEditingId(brand.id);
                      setForm({
                        name: brand.name,
                        tds: brand.tdsPpm === null ? "" : String(brand.tdsPpm),
                        notes: brand.notes ?? "",
                      });
                    }}
                  />
                  <ConfirmDeleteButton
                    label="삭제"
                    onConfirm={() => handleDelete(brand.id)}
                  />
                </>
              }
            />
          ))}
        </List>
      ) : null}
    </VStack>
  );
}
