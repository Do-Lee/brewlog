import { useState } from "react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { t } from "../i18n";
import { validWeight, weightRange } from "../services/weight";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export function WeightInput({ label, value, onChange, error }: Props) {
  const [fine, setFine] = useState(false);
  const [anchor, setAnchor] = useState(() => weightRange(value));
  const range = weightRange(value);
  const bounds = anchor ?? range;
  const tick = Math.round(Number(value) * 10);
  const message = validWeight(value) ? error : t("weight.invalid");
  return (
    <section className="weight-field">
      <TextInput label={label} value={value} inputMode="decimal"
        status={message ? { type: "error", message } : undefined}
        onChange={raw => {
          setAnchor(weightRange(raw));
          onChange(raw);
        }}
      />
      {bounds && range && (
        <section className="weight-adjust" aria-label={t("weight.adjust", label)}>
          <button type="button" aria-label={t("brew.minus", label)} disabled={tick <= Math.round(bounds.min * 10)}
            onClick={() => onChange(((tick - 1) / 10).toFixed(1))}>−</button>
          <button type="button" className="fine-toggle" aria-expanded={fine}
            aria-label={t("weight.adjust", label)} onClick={() => setFine(!fine)}>{t("journal.tune")}</button>
          {fine && <input type="range" aria-label={t("weight.adjust", label)}
          aria-valuetext={value + " g"} step="0.1" {...bounds}
          value={Number(value)}
          onChange={event => onChange((Math.round(event.target.valueAsNumber * 10) / 10).toFixed(1))}
        />}
          <button type="button" aria-label={t("brew.plus", label)} disabled={tick >= Math.round(bounds.max * 10)}
            onClick={() => onChange(((tick + 1) / 10).toFixed(1))}>+</button>
          {fine && <output>{t("brew.range", bounds.min.toFixed(1), bounds.max.toFixed(1))}</output>}
        </section>
      )}
    </section>
  );
}
