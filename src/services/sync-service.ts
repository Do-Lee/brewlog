/**
 * Pure sync core: outbox planning and conflict decisions.
 * The network half (Supabase push/pull) lives behind the repositories in
 * Phase 6 and needs a running local Supabase to verify.
 */

export interface SyncRow {
  id: string;
  version: number;
  updatedAt: string;
  deletedAt: string | null;
}

export type SyncDecision =
  | { kind: "applyRemote"; reason: "server-only" | "server-newer" }
  | { kind: "keepLocal"; reason: "local-newer" }
  | { kind: "conflict"; local: SyncRow; remote: SyncRow };

/**
 * Optimistic concurrency. A server tombstone facing a live local row is always
 * a conflict: a deletion never silently discards a local copy.
 */
export function decideSync(
  local: SyncRow | undefined,
  remote: SyncRow,
): SyncDecision {
  if (!local) return { kind: "applyRemote", reason: "server-only" };
  if (remote.deletedAt !== null && local.deletedAt === null) {
    return { kind: "conflict", local, remote };
  }
  if (remote.version > local.version) {
    return { kind: "applyRemote", reason: "server-newer" };
  }
  if (remote.version < local.version) {
    return { kind: "keepLocal", reason: "local-newer" };
  }
  return { kind: "conflict", local, remote };
}

export interface OutboxItem {
  seq: number;
  table: string;
  recordId: string;
  op: "upsert" | "delete";
  queuedAt: string;
}

export interface OutboxPlan {
  /** One item per record: its latest operation, in queue order. */
  toSend: OutboxItem[];
  /** Older entries for the same record that this plan folds away. */
  superseded: number;
}

export function planOutbox(items: OutboxItem[]): OutboxPlan {
  const latest = new Map<string, OutboxItem>();
  for (const item of [...items].sort((a, b) => a.seq - b.seq)) {
    latest.set(`${item.table}:${item.recordId}`, item);
  }
  const toSend = [...latest.values()].sort((a, b) => a.seq - b.seq);
  return { toSend, superseded: items.length - toSend.length };
}

export type ConflictChoice = "local" | "server" | "both";

export function resolveConflict(
  choice: ConflictChoice,
): "keepLocal" | "applyRemote" | "keepBoth" {
  if (choice === "local") return "keepLocal";
  if (choice === "server") return "applyRemote";
  return "keepBoth";
}
