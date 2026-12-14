import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { t } from "../i18n";
import { brewPreferences, saveBrewPreferences } from "../services/preferences";

export function RecipePin({ id }: { id: string }) {
  const [pinned, setPinned] = useState(() => brewPreferences().favorites.includes(id));
  const [error, setError] = useState(false);
  function toggle() {
    const current = brewPreferences().favorites.filter(value => value !== id);
    const saved = saveBrewPreferences({ favorites: pinned ? current : [id, ...current] });
    setError(!saved);
    if (saved) setPinned(!pinned);
  }
  return <>
    <Button variant="ghost" label={t(pinned ? "next.unpin" : "next.pin")} onClick={toggle} />
    {error && <Text role="alert">{t("next.prefsFailed")}</Text>}
  </>;
}
