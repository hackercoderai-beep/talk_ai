import { beforeEach, expect, mock, test } from "bun:test";
import { session, sessionActivity } from "@/db/schema";

let batchResults: [Array<{ id: string }>, Array<{ sessionId: string }>] = [
  [],
  [],
];
let deleteTables: unknown[] = [];
let lastBatch: unknown[] = [];
let batchCalls = 0;

const database = {
  batch: mock((queries: unknown[]) => {
    batchCalls += 1;
    lastBatch = queries;
    return batchResults;
  }),
  delete: (table: unknown) => {
    deleteTables.push(table);
    return {
      where: (condition: unknown) => ({
        returning: (projection: unknown) => ({ condition, projection, table }),
      }),
    };
  },
};

mock.module("@/lib/db", () => ({ db: database }));

const { revokeDeveloperSession } = await import("../server/service");

beforeEach(() => {
  batchResults = [[], []];
  deleteTables = [];
  lastBatch = [];
  batchCalls = 0;
  database.batch.mockClear();
});

test("revokes the auth session and removes activity in one batch", async () => {
  batchResults = [[{ id: "session-1" }], [{ sessionId: "session-1" }]];

  const result = await revokeDeveloperSession("session-1", "current-session");

  expect(result).toEqual({
    activityRemoved: true,
    sessionId: "session-1",
    sessionRevoked: true,
  });
  expect(batchCalls).toBe(1);
  expect(lastBatch).toHaveLength(2);
  expect(deleteTables[0]).toBe(session);
  expect(deleteTables[1]).toBe(sessionActivity);
});

test("removes orphaned activity when the auth session is already gone", async () => {
  batchResults = [[], [{ sessionId: "session-1" }]];

  const result = await revokeDeveloperSession("session-1", "current-session");

  expect(result).toEqual({
    activityRemoved: true,
    sessionId: "session-1",
    sessionRevoked: false,
  });
});

test("does not allow revoking the current session", async () => {
  await expect(
    revokeDeveloperSession("current-session", "current-session")
  ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  expect(batchCalls).toBe(0);
});

test("reports when neither the session nor activity record exists", async () => {
  await expect(
    revokeDeveloperSession("missing-session", "current-session")
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
});