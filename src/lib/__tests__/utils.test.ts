import { describe, expect, test } from "bun:test";
import { TRPCClientError } from "@trpc/client";
import { getTRPCErrorResult } from "@/lib/utils";

describe("getTRPCErrorResult", () => {
  test("returns undefined for non-tRPC errors", () => {
    expect(getTRPCErrorResult(new Error("Unexpected error"))).toBeUndefined();
  });

  test("classifies tRPC errors with shared policy flags", () => {
    const error = TRPCClientError.from({
      error: {
        code: -32_001,
        data: { code: "UNAUTHORIZED" },
        message: "Unauthorized",
      },
    });

    expect(getTRPCErrorResult(error)).toMatchObject({
      errorCode: "UNAUTHORIZED",
      shouldRedirectToSignIn: true,
      shouldShow404: false,
    });
  });

  test("preserves actionable messages for expected client errors", () => {
    const error = TRPCClientError.from({
      error: {
        code: -32_600,
        data: { code: "BAD_REQUEST" },
        message: "Meeting name is required",
      },
    });

    expect(getTRPCErrorResult(error)).toMatchObject({
      userMessage: "Meeting name is required",
    });
  });
});
