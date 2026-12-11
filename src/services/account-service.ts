export interface Purgeable {
  purgeOwner: () => Promise<number>;
}

export interface AccountBackend {
  deleteRemoteAccount: () => Promise<{ error: string | null }>;
}

export interface DeleteAccountInput {
  backend: AccountBackend;
  repos: Purgeable[];
  clearMeta: () => Promise<void>;
}

export interface DeleteAccountResult {
  ok: boolean;
  removed: number;
  error: string | null;
}

/**
 * Server first, then local. A failed RPC leaves this device untouched so the
 * user can retry; a success removes only this account's local rows, outbox
 * entries and sync cursors (guest and other accounts stay).
 */
export async function deleteAccount(
  input: DeleteAccountInput,
): Promise<DeleteAccountResult> {
  const remote = await input.backend.deleteRemoteAccount();
  if (remote.error) {
    return { ok: false, removed: 0, error: remote.error };
  }

  let removed = 0;
  for (const repo of input.repos) {
    removed += await repo.purgeOwner();
  }
  await input.clearMeta();

  return { ok: true, removed, error: null };
}
