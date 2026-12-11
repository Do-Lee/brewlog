import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";

import { supabase } from "../../services/supabase/client";

const NOT_CONFIGURED =
  "로컬 Supabase가 설정되지 않았어요. .env.local에 VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 넣어 주세요.";
const GENERIC_SIGN_IN_ERROR = "이메일 또는 비밀번호가 맞지 않아요.";

/** Auth error codes we can explain without revealing whether an account exists. */
function signUpErrorText(code: string | undefined): string {
  switch (code) {
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "요청이 너무 잦아요. 잠시 후 다시 시도해 주세요.";
    case "weak_password":
      return "비밀번호가 너무 약해요. 8자 이상으로 더 길고 복잡하게 입력해 주세요.";
    case "email_address_invalid":
      return "이메일 주소를 확인해 주세요.";
    default:
      return "가입을 완료하지 못했어요. 입력한 이메일을 확인하거나 로그인해 보세요.";
  }
}

function SetupNotice() {
  return (
    <Text type="supporting" color="secondary">
      {NOT_CONFIGURED}
    </Text>
  );
}

export function SignInScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit() {
    if (!supabase) {
      setError(NOT_CONFIGURED);
      return;
    }
    setBusy(true);
    setError(null);
    setNeedsConfirmation(false);
    setNotice(null);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (authError) {
      // Only reachable with the correct password, so it reveals nothing extra.
      setNeedsConfirmation(authError.code === "email_not_confirmed");
      // Never reveal whether the account exists.
      setError(GENERIC_SIGN_IN_ERROR);
      return;
    }
    navigate("/");
  }

  async function resendConfirmation() {
    if (!supabase) {
      return;
    }
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
    });
    setNotice(
      resendError
        ? "메일을 다시 보내지 못했어요. 잠시 후 다시 시도해 주세요."
        : "확인 메일을 다시 보냈어요. 받은 편지함을 확인해 주세요.",
    );
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>로그인</Heading>
      <Text type="supporting">기록을 영구 보관하고 여러 기기에서 이어 쓰세요.</Text>
      {!supabase ? <SetupNotice /> : null}
      <TextInput
        label="이메일"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
      />
      <TextInput
        label="비밀번호"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
      />
      {error ? (
        <Text type="supporting" color="secondary">
          {error}
        </Text>
      ) : null}
      {needsConfirmation ? (
        <>
          <Text type="supporting" color="secondary">
            메일 확인이 아직 안 됐어요. 받은 편지함의 확인 링크를 열어 주세요.
          </Text>
          <Button
            label="확인 메일 다시 보내기"
            variant="ghost"
            isDisabled={!email}
            onClick={resendConfirmation}
          />
        </>
      ) : null}
      {notice ? <Text type="supporting">{notice}</Text> : null}
      <Button
        label={busy ? "로그인 중…" : "로그인"}
        variant="primary"
        isLoading={busy}
        isDisabled={!email || !password}
        onClick={submit}
      />
      <Button
        label="비밀번호 재설정"
        variant="ghost"
        onClick={() => navigate("/auth/reset")}
      />
      <Button
        label="계정 만들기"
        variant="ghost"
        onClick={() => navigate("/auth/sign-up")}
      />
      <Button label="게스트로 계속" variant="ghost" onClick={() => navigate("/")} />
    </VStack>
  );
}

export function SignUpScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit() {
    if (!supabase) {
      setError(NOT_CONFIGURED);
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });
    setBusy(false);
    if (authError) {
      setError(signUpErrorText(authError.code));
      return;
    }
    if (data.session) {
      // Email confirmation is off: the account is signed in right away.
      navigate("/");
      return;
    }
    // Confirmation is on (or the project asks for it): fall back to the email step.
    setSent(true);
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>계정 만들기</Heading>
      <Text type="supporting">
        가입하면 이 기기의 기록을 계정으로 옮길 수 있어요.
      </Text>
      {!supabase ? <SetupNotice /> : null}
      {sent ? (
        <Text>확인 메일을 보냈어요. 메일의 링크를 열어 주세요.</Text>
      ) : (
        <>
          <TextInput
            label="이메일"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
          />
          <TextInput
            label="비밀번호 (8자 이상)"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
          />
          {error ? (
            <Text type="supporting" color="secondary">
              {error}
            </Text>
          ) : null}
          <Button
            label={busy ? "가입 중…" : "가입하기"}
            variant="primary"
            isLoading={busy}
            isDisabled={!email || password.length < 8}
            onClick={submit}
          />
        </>
      )}
      <Button
        label="이미 계정이 있나요? 로그인"
        variant="ghost"
        onClick={() => navigate("/auth/sign-in")}
      />
    </VStack>
  );
}

export function PasswordResetScreen() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function request() {
    if (!supabase) {
      setMessage(NOT_CONFIGURED);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset`,
    });
    setBusy(false);
    setSent(true);
    setMessage(
      error
        ? "메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요."
        : "메일을 보냈어요. 받은 편지함을 확인해 주세요.",
    );
  }

  async function update() {
    if (!supabase) {
      setMessage(NOT_CONFIGURED);
      return;
    }
    if (password !== confirm) {
      setMessage("두 비밀번호가 달라요.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    setMessage(
      error ? "비밀번호를 바꾸지 못했어요. 링크가 만료됐을 수 있어요." : "비밀번호를 바꿨어요.",
    );
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>비밀번호 재설정</Heading>
      {!supabase ? <SetupNotice /> : null}

      <Heading level={2}>1) 재설정 메일 요청</Heading>
      <TextInput
        label="이메일"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
      />
      <Button
        label={busy ? "보내는 중…" : "재설정 메일 보내기"}
        isLoading={busy}
        isDisabled={!email}
        onClick={request}
      />
      {sent ? (
        <Text type="supporting" color="secondary">
          가입 여부와 무관하게 같은 안내를 보여줘요.
        </Text>
      ) : null}

      <Heading level={2}>2) 메일 링크로 돌아온 뒤</Heading>
      <TextInput
        label="새 비밀번호"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
      />
      <TextInput
        label="새 비밀번호 확인"
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={setConfirm}
      />
      <Button
        label="비밀번호 변경"
        variant="primary"
        isDisabled={password.length < 8 || !confirm}
        onClick={update}
      />

      {message ? <Text type="supporting">{message}</Text> : null}
      <Button label="로그인으로" variant="ghost" onClick={() => navigate("/auth/sign-in")} />
    </VStack>
  );
}
