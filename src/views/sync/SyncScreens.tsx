import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";

import { t } from "../../i18n";

function LocalRecordsNotice({ title, reason }: { title: string; reason: string }) {
  const navigate = useNavigate();
  return (
    <VStack gap={3}>
      <Heading level={1}>{title}</Heading>
      <Text>{reason}</Text>
      <Text type="supporting">{t("auth.local")}</Text>
      <Button label={t("auth.manage")} onClick={() => navigate("/settings/data")} />
      <Button label={t("nav.settings")} variant="ghost" onClick={() => navigate("/settings")} />
    </VStack>
  );
}

export function GuestMigrationScreen() {
  return <LocalRecordsNotice title={t("auth.move")} reason={t("auth.noMove")} />;
}

export function SyncConflictScreen() {
  return <LocalRecordsNotice title={t("auth.conflict")} reason={t("auth.noSync")} />;
}

export function DeleteAccountScreen() {
  return <LocalRecordsNotice title={t("auth.delete")} reason={t("auth.noDelete")} />;
}
