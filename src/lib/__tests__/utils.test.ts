import { TRPCClientError } from "@trpc/client";
import { describe, expect, test } from "bun:test";
import { getTRPCErrorResult } from "@/lib/utils";

describe("getTRPCErrorResult", () => {
  test("returns undefined for non-tRPC errors", () => {
    expect(getTRPCErrorResult(new Error("Unexpected error"))).toBeUndefined();
  });

  test("classifies tRPC errors with shared policy flags", () => {
    const error = TRPCClientError.from({
      error: {
        code: -32001,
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
});
