import { Collapsible } from "@astryxdesign/core/Collapsible";
import { t } from "../../i18n";
import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { VStack } from "@astryxdesign/core/VStack";
import { useNavigate } from "react-router-dom";

import { accountAuth } from "../../services/supabase/auth";



/** Auth error codes we can explain without revealing whether an account exists. */
function signUpErrorText(code: string | undefined): string {
  switch (code) {
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return t("account.too-many-requests-try-again-shortly");
    case "weak_password":
      return t("account.use-a-stronger-password-with-at-least");
    case "email_address_invalid":
      return t("account.check-your-email-address");
    default:
      return t("account.could-not-create-an-account-check-your");
  }
}

function SetupNotice() {
  return (
    <Banner
      status="warning"
      title={t("auth.unavailable")}
    />
  );
}

export function SignInScreen() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!accountAuth) {
      setError(t("auth.unavailable"));
      return;
    }
    setBusy(true);
    setError(null);
    const { error: authError } = await accountAuth.signIn(email, password);
    setBusy(false);
    if (authError) {
      // Never reveal whether the account exists.
      setError(t("account.the-email-or-password-is-incorrect"));
      return;
    }
    showToast({ body: t("account.signed-in") });
    navigate("/");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("account.sign-in")}</Heading>
      <Card>
        <VStack gap={3}>
          <Text type="supporting">{t("auth.local")}</Text>
      {!accountAuth ? <SetupNotice /> : null}
      <TextInput
        label={t("account.email")}
        type="email"
        htmlName="email"
        hasSpellCheck={false}
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
      />
      <TextInput
        label={t("account.password")}
        type="password"
        htmlName="password"
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
      />
      {error ? (
        <Text type="supporting" color="secondary">
          {error}
        </Text>
      ) : null}
      <Button
        label={busy ? t("account.signing-in") : t("account.sign-in")}
        variant="primary"
        width="min(100%, var(--brew-submit-width))"
        isLoading={busy}
        isDisabled={!accountAuth || !email || !password}
        onClick={submit}
      />
      <Button
        label={t("account.reset-password")}
        variant="ghost"
        onClick={() => navigate("/auth/reset")}
      />
      <Button
        label={t("account.create-account")}
        variant="ghost"
        onClick={() => navigate("/auth/sign-up")}
      />
      <Button label={t("account.continue-as-guest")} variant="ghost" onClick={() => navigate("/")} />
        </VStack>
      </Card>
    </VStack>
  );
}

export function SignUpScreen() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!accountAuth) {
      setError(t("auth.unavailable"));
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: authError } = await accountAuth.signUp(email, password);
    setBusy(false);
    if (authError) {
      setError(signUpErrorText(authError.code));
      return;
    }
    if (data.session) {
      // Email confirmation is off: the account is signed in right away.
      showToast({ body: t("account.account-created-youre-signed-in") });
      navigate("/");
      return;
    }
    // No session (confirmation required): the account exists, so send them to sign in.
    showToast({ body: t("account.account-created-please-sign-in") });
    navigate("/auth/sign-in");
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("account.create-account")}</Heading>
      <Card>
        <VStack gap={3}>
      <Text type="supporting">
        {t("auth.local")}
      </Text>
      {!accountAuth ? <SetupNotice /> : null}
      <TextInput
        label={t("account.email")}
        type="email"
        htmlName="email"
        hasSpellCheck={false}
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
      />
      <TextInput
        label={t("account.password-8-characters-or-more")}
        type="password"
        htmlName="password"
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
        label={busy ? t("account.creating-account") : t("account.sign-up")}
        variant="primary"
        width="min(100%, var(--brew-submit-width))"
        isLoading={busy}
        isDisabled={!accountAuth || !email || password.length < 8}
        onClick={submit}
      />
      <Button
        label={t("account.already-have-an-account-sign-in")}
        variant="ghost"
        onClick={() => navigate("/auth/sign-in")}
      />
        </VStack>
      </Card>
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
    if (!accountAuth) {
      setMessage(t("auth.unavailable"));
      return;
    }
    setBusy(true);
    const { error } = await accountAuth.reset(email);
    setBusy(false);
    setSent(true);
    setMessage(
      error
        ? t("account.could-not-send-the-email-try-again")
        : t("account.email-sent-check-your-inbox"),
    );
  }

  async function update() {
    if (!accountAuth) {
      setMessage(t("auth.unavailable"));
      return;
    }
    if (password !== confirm) {
      setMessage(t("account.the-passwords-dont-match"));
      return;
    }
    setBusy(true);
    const { error } = await accountAuth.changePassword(password);
    setBusy(false);
    setMessage(
      error ? t("account.could-not-change-the-password-the-link") : t("account.password-changed"),
    );
  }

  return (
    <VStack gap={3}>
      <Heading level={1}>{t("account.reset-password")}</Heading>
      <Card>
        <VStack gap={3}>
      {!accountAuth ? <SetupNotice /> : null}

      <Heading level={2}>{t("account.1-request-a-reset-email")}</Heading>
      <TextInput
        label={t("account.email")}
        type="email"
        htmlName="email"
        hasSpellCheck={false}
        inputMode="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
      />
      <Button
        label={busy ? t("account.sending") : t("account.send-reset-email")}
        isLoading={busy}
        isDisabled={!accountAuth || !email}
        onClick={request}
      />
      {sent ? (
        <Text type="supporting" color="secondary">
          {t("account.youll-see-the-same-message-whether-or")}
        </Text>
      ) : null}

      <Collapsible defaultIsOpen={new URLSearchParams(window.location.search).has("code") || window.location.hash.includes("type=recovery")} trigger={t("account.2-after-following-the-email-link")}>
      <VStack gap={2}>
      <TextInput
        label={t("account.new-password")}
        type="password"
        htmlName="password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
      />
      <TextInput
        label={t("account.confirm-new-password")}
        type="password"
        htmlName="confirmPassword"
        autoComplete="new-password"
        value={confirm}
        onChange={setConfirm}
      />
      <Button
        label={t("account.change-password")}
        variant="primary"
        width="min(100%, var(--brew-submit-width))"
        isDisabled={!accountAuth || password.length < 8 || !confirm}
        onClick={update}
      />
      </VStack></Collapsible>

      {message ? <Text type="supporting">{message}</Text> : null}
      <Button label={t("account.back-to-sign-in")} variant="ghost" onClick={() => navigate("/auth/sign-in")} />
        </VStack>
      </Card>
    </VStack>
  );
}
