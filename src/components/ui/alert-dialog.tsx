import type { ComponentProps } from "react";
import * as Primitive from "@radix-ui/react-alert-dialog";

export const AlertDialog = Primitive.Root;
export const AlertDialogTrigger = Primitive.Trigger;
export const AlertDialogCancel = Primitive.Cancel;
export const AlertDialogTitle = Primitive.Title;
export const AlertDialogDescription = Primitive.Description;

export function AlertDialogContent(props: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal container={document.querySelector<HTMLElement>('[data-astryx-theme="brewlog"]')}>
      <Primitive.Overlay data-slot="alert-dialog-overlay" className="brew-dialog-overlay" />
      <Primitive.Content data-slot="alert-dialog-content" className="brew-dialog" {...props} />
    </Primitive.Portal>
  );
}
