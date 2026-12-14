import { t } from "../i18n";
import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent,
  AlertDialogCancel, AlertDialogTitle, AlertDialogDescription,
} from "./ui/alert-dialog";
import { VStack } from "@astryxdesign/core/VStack";

interface ConfirmDeleteButtonProps {
  label?: string;
  subject: string;
  description?: string;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDeleteButton({
  subject,
  description = t("controls.deletion-is-permanent"),
  label = t("settings.delete"),
  onConfirm,
}: ConfirmDeleteButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");

  async function remove() {
    if (busy) return;
    setBusy(true);
    setFailed("");
    try {
      await onConfirm();
      setOpen(false);
    } catch (error) {
      setFailed(t(error instanceof Error && error.message==="Record changed since it was loaded" ? "review.stale" : "review.removeFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={next => {
      if (!busy) {
        setOpen(next);
        setFailed("");
      }
    }}>
      <AlertDialogTrigger asChild>
        <Button label={label} variant="destructive" />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <VStack gap={3}>
          <AlertDialogTitle>{t("review.remove",subject)}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
          {failed && <p role="alert">{failed}</p>}
          <AlertDialogCancel asChild>
            <Button label={t("common.cancel")} isDisabled={busy} />
          </AlertDialogCancel>
          <Button label={t("controls.confirm-deletion")} variant="destructive"
            isLoading={busy} isDisabled={busy} onClick={remove} />
        </VStack>
      </AlertDialogContent>
    </AlertDialog>
  );
}
