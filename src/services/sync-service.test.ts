import { describe, expect, test } from "vitest";

import {
  decideSync,
  planOutbox,
  resolveConflict,
  type OutboxItem,
  type SyncRow,
} from "./sync-service";

const NOW = "2026-12-11T10:00:00.000Z";

function row(overrides: Partial<SyncRow> = {}): SyncRow {
  return { id: "bean-1", version: 1, updatedAt: NOW, deletedAt: null, ...overrides };
}

describe("decideSync", () => {
  test("applies a row the client has never seen", () => {
    expect(decideSync(undefined, row())).toEqual({
      kind: "applyRemote",
      reason: "server-only",
    });
  });

  test("applies the server row when it is newer", () => {
    expect(decideSync(row({ version: 1 }), row({ version: 2 }))).toEqual({
      kind: "applyRemote",
      reason: "server-newer",
    });
  });

  test("keeps the local row when it is newer", () => {
    expect(decideSync(row({ version: 3 }), row({ version: 2 }))).toEqual({
      kind: "keepLocal",
      reason: "local-newer",
    });
  });

  test("surfaces a same-version conflict instead of overwriting", () => {
    const decision = decideSync(row(), row({ updatedAt: "2026-12-11T11:00:00.000Z" }));
    expect(decision.kind).toBe("conflict");
  });

  test("a server tombstone against a live local row is a conflict", () => {
    const decision = decideSync(row({ version: 2 }), row({ version: 5, deletedAt: NOW }));
    expect(decision.kind).toBe("conflict");
  });
});

describe("planOutbox", () => {
  test("keeps only the latest operation per record, in queue order", () => {
    const items: OutboxItem[] = [
      { seq: 1, table: "beans", recordId: "a", op: "upsert", queuedAt: NOW },
      { seq: 2, table: "beans", recordId: "b", op: "upsert", queuedAt: NOW },
      { seq: 3, table: "beans", recordId: "a", op: "delete", queuedAt: NOW },
      { seq: 4, table: "recipes", recordId: "a", op: "upsert", queuedAt: NOW },
    ];
    const plan = planOutbox(items);
    expect(plan.superseded).toBe(1);
    expect(plan.toSend.map((item) => `${item.table}:${item.recordId}:${item.op}`)).toEqual([
      "beans:b:upsert",
      "beans:a:delete",
      "recipes:a:upsert",
    ]);
  });
});

describe("resolveConflict", () => {
  test("maps the user's choice to an action", () => {
    expect(resolveConflict("local")).toBe("keepLocal");
    expect(resolveConflict("server")).toBe("applyRemote");
    expect(resolveConflict("both")).toBe("keepBoth");
  });
});
