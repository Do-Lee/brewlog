import { useState } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export default function App() {
  const [hasDraft, setHasDraft] = useState(false);

  return (
    <AppShell contentPadding={4}>
      <VStack gap={3}>
        <Heading level={1}>BrewLog</Heading>
        <Text type="supporting">
          브루 기록, 레시피, 통계를 한 곳에서. 이 화면은 Phase 1 스캐폴드 확인용입니다.
        </Text>
        <Button
          label={hasDraft ? "초안 저장됨" : "초안 저장"}
          variant={hasDraft ? "secondary" : "primary"}
          onClick={() => setHasDraft(true)}
        />
        {hasDraft ? (
          <Text type="supporting" color="secondary">
            저장 상태가 화면에 반영되었습니다.
          </Text>
        ) : null}
      </VStack>
    </AppShell>
  );
}
