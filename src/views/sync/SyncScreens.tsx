import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";

/**
 * Step-framed screens (form-wizard-dialog). Static structure only: the real
 * sync and account-deletion behavior lands in Phase 6-7 with Supabase.
 */
export function SyncConflictScreen() {
  const navigate = useNavigate();
  return (
    <VStack gap={3}>
      <Heading level={1}>동기화 충돌</Heading>
      <Text type="supporting" color="secondary">
        이 기기와 서버에 같은 기록의 다른 값이 있어요. 남길 쪽을 고르세요.
      </Text>
      <List hasDividers>
        <Item
          as="li"
          label="원두 에티오피아 구지"
          description="이 기기: 에티오피아 구지 · 서버: 구지 워시드"
          endContent="충돌"
        />
        <Item
          as="li"
          label="레시피 Hoffmann V60"
          description="이 기기 수온 92°C · 서버 100°C"
          endContent="충돌"
        />
      </List>
      <Button label="이 기기 값 유지" onClick={() => navigate("/settings")} />
      <Button label="서버 값 유지" onClick={() => navigate("/settings")} />
      <Button label="나중에" variant="ghost" onClick={() => navigate("/settings")} />
    </VStack>
  );
}

export function DeleteAccountScreen() {
  const navigate = useNavigate();
  return (
    <VStack gap={3}>
      <Heading level={1}>계정 삭제</Heading>
      <Text type="supporting" color="secondary">
        계정과 모든 기록이 서버와 이 기기에서 삭제되고 되돌릴 수 없어요.
      </Text>
      <Text type="supporting" color="secondary">
        1) 내보내기 → 2) 확인 → 3) 삭제 순서로 진행해요.
      </Text>
      <Button
        label="먼저 JSON으로 내보내기"
        variant="primary"
        onClick={() => navigate("/settings/data")}
      />
      <Button
        label="취소"
        variant="ghost"
        onClick={() => navigate("/settings")}
      />
      <Button
        label="계정 삭제"
        variant="destructive"
        onClick={() => navigate("/settings")}
      />
    </VStack>
  );
}
