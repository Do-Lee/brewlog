import { describe, expect, test } from "vitest";

import { deleteAccount, type Purgeable } from "./account-service";

function fakeRepo(
  count: number,
  calls: string[],
  name: string,
): Purgeable {
  return {
    async purgeOwner() {
      calls.push(name);
      return count;
    },
  };
}

describe("deleteAccount", () => {
  test("purges every repo and clears meta after the RPC succeeds", async () => {
    const calls: string[] = [];
    const result = await deleteAccount({
      backend: {
        async deleteRemoteAccount() {
          return { error: null };
        },
      },
      repos: [fakeRepo(2, calls, "beans"), fakeRepo(3, calls, "logs")],
      clearMeta: async () => {
        calls.push("meta");
      },
    });

    expect(result).toEqual({ ok: true, removed: 5, error: null });
    expect(calls).toEqual(["beans", "logs", "meta"]);
  });

  test("leaves everything untouched when the RPC fails", async () => {
    const calls: string[] = [];
    const result = await deleteAccount({
      backend: {
        async deleteRemoteAccount() {
          return { error: "network" };
        },
      },
      repos: [fakeRepo(2, calls, "beans")],
      clearMeta: async () => {
        calls.push("meta");
      },
    });

    expect(result).toEqual({ ok: false, removed: 0, error: "network" });
    expect(calls).toEqual([]);
  });
});
