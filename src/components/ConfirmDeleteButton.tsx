import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

interface ConfirmDeleteButtonProps {
  label?: string;
  onConfirm: () => void | Promise<void>;
}

/**
 * Agency: an irreversible delete asks once, inline, before it acts.
 * A slip gets an easy way out (Cancel); the destructive action is never default.
 */
export function ConfirmDeleteButton({
  label = "삭제",
  onConfirm,
}: ConfirmDeleteButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  if (!isConfirming) {
    return (
      <Button
        label={label}
        variant="destructive"
        onClick={() => setIsConfirming(true)}
      />
    );
  }

  return (
    <VStack gap={1}>
      <Text type="supporting" color="secondary">
        삭제하면 되돌릴 수 없어요.
      </Text>
      <Button label="취소" onClick={() => setIsConfirming(false)} />
      <Button
        label="정말 삭제"
        variant="destructive"
        onClick={() => void onConfirm()}
      />
    </VStack>
  );
}
