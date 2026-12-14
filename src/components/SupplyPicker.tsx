import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Text } from "@astryxdesign/core/Text";
import { t } from "../i18n";
import {
  equipmentOptions,
  waterOptions,
  type SupplyKind,
} from "../services/supply-options";

export function Presets({
  label,
  names,
  value,
  choose,
}: {
  label: string;
  names: string[];
  value: string;
  choose: (name: string) => void;
}) {
  if (!names.length) return null;
  return (
    <Selector
      hasClear
      label={label}
      placeholder={t("supply.choose")}
      value={names.includes(value) ? value : null}
      options={[
        ...names.map((name) => ({ value: name, label: name })),
        { value: "manual", label: t("supply.manual") },
      ]}
      onChange={(name) => choose(name === "manual" ? "" : (name ?? ""))}
    />
  );
}

export function SupplyPicker({
  kind,
  items,
  id,
  custom,
  onChange,
}: {
  kind: SupplyKind;
  items: { id: string; name: string }[];
  id: string;
  custom?: string | null;
  onChange: (id: string, name: string | null) => void;
}) {
  const names =
    kind === "water"
      ? waterOptions
      : equipmentOptions("grinder").map((p) => p.name);
  const presets = names.filter(
    (name) =>
      !items.some(
        (item) => item.name.trim().toLowerCase() === name.toLowerCase(),
      ),
  );
  const options = [
    ...items.map((item) => ({ label: item.name, value: "id:" + item.id })),
    { label: t("supply.manual"), value: "custom" },
    ...presets.map((name) => ({ label: name, value: "new:" + name })),
  ];
  const selection = id
    ? "id:" + id
    : custom == null
      ? null
      : presets.includes(custom)
        ? "new:" + custom
        : "custom";
  return (
    <>
      <Selector
        label={t(
          kind === "water" ? "settings.water-brands" : "equipment.grinder",
        )}
        hasClear
        placeholder={t("common.choose")}
        value={selection}
        options={options}
        onChange={(value) => {
          if (value?.startsWith("id:")) onChange(value.slice(3), null);
          else
            onChange(
              "",
              value === null ? null : value === "custom" ? "" : value.slice(4),
            );
        }}
      />
      {custom != null && (
        <>
          <TextInput
            isRequired
            label={t(
              kind === "water" ? "supply.waterName" : "supply.grinderName",
            )}
            value={custom}
            onChange={(name) => onChange("", name)}
          />
          <Text type="supporting">{t("supply.saved")}</Text>
        </>
      )}
    </>
  );
}
