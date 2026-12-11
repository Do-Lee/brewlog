import type { ComponentType } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

/**
 * Route stubs for Phase 2. Each one is replaced by its real feature screen in
 * Phase 4-7. They exist so every route is reachable and testable now.
 */
function stub(title: string, job: string, phase: string): ComponentType {
  return function StubScreen() {
    return (
      <VStack gap={2}>
        <Heading level={1}>{title}</Heading>
        <Text type="supporting">{job}</Text>
        <Text type="supporting" color="secondary">
          Phase {phase}에서 구현됩니다.
        </Text>
      </VStack>
    );
  };
}

export const HomeScreen = stub("홈", "지금 무엇을 하면 다음 브루가 좋아지는지 안내한다.", "4");
export const BeansListScreen = stub("원두", "원두 라이브러리를 탐색한다.", "4");
export const BeanDetailScreen = stub("원두 상세", "원두 상태와 향미 맥락을 관리한다.", "4");
export const BeanFormScreen = stub("원두 편집", "원두를 등록하거나 수정한다.", "4");
export const RecipesListScreen = stub("레시피", "레시피를 찾고 기본 레시피에서 시작한다.", "4");
export const RecipeDetailScreen = stub("레시피 상세", "레시피 의도와 추출 순서를 확인한다.", "4");
export const RecipeFormScreen = stub("레시피 편집", "레시피와 단계를 설계한다.", "4");
export const LogsListScreen = stub("기록", "지난 브루를 훑고 비교할 대상을 고른다.", "4");
export const QuickLogScreen = stub("빠른 기록", "핵심 결과와 바꾼 변수 1개를 남긴다.", "4");
export const LogDetailScreen = stub("기록 상세", "결과를 이해하고 다음 행동을 정한다.", "4");
export const TastingFormScreen = stub("테이스팅", "감각 회고와 향미 평가를 남긴다.", "4");
export const TimerScreen = stub("브루 타이머", "현재 단계와 남은 시간을 조작한다.", "4");
export const StatsScreen = stub("통계", "다음 브루에서 무엇을 바꿀지 알려준다.", "4");
export const ComparisonScreen = stub("비교", "레시피와 로그의 차이를 판단한다.", "4");
export const EquipmentListScreen = stub("장비", "장비와 대표 장비를 관리한다.", "4");
export const EquipmentFormScreen = stub("장비 편집", "장비를 등록하거나 수정한다.", "4");
export const SettingsScreen = stub("설정", "계정, 동기화, 환경 설정을 관리한다.", "4");
export const DataManagementScreen = stub("데이터 관리", "기록을 내보내고 가져온다.", "7");
export const DeleteAccountScreen = stub("계정 삭제", "되돌릴 수 없는 삭제를 확인한다.", "7");
export const SignInScreen = stub("로그인", "계정으로 들어온다.", "5");
export const SignUpScreen = stub("가입", "계정을 만든다.", "5");
export const PasswordResetScreen = stub("비밀번호 재설정", "비밀번호를 안전하게 되찾는다.", "5");
export const GuestMigrationScreen = stub("데이터 옮기기", "이 기기의 기록을 계정으로 옮긴다.", "6");
export const SyncConflictScreen = stub("동기화 충돌", "어떤 기록을 남길지 고른다.", "6");
export const WaterBrandsScreen = stub("물 브랜드", "물 브랜드를 등록하고 TDS를 관리한다.", "4");
