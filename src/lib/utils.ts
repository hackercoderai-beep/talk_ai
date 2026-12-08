import { isTRPCClientError, type TRPCClientErrorLike } from "@trpc/client";

export { cn } from "cn";

export interface TRPCErrorHandlerResult {
  errorCode: string | undefined;
  userMessage: string;
  shouldRedirectToSignIn: boolean;
  shouldRedirectToUpgrade: boolean;
  shouldShow404: boolean;
}

export function handleTRPCError(
  error: TRPCClientErrorLike<any>,
  options?: { onDevelopment?: (err: any) => void }
): TRPCErrorHandlerResult {
  if (process.env.NODE_ENV === "development") {
    options?.onDevelopment?.(error);
  }

  const errorCode = error.data?.code;
  const userMessage =
    errorCode === "BAD_REQUEST" || errorCode === "FORBIDDEN"
      ? error.message
      : "Something went wrong. Please try again.";

  return {
    errorCode,
    userMessage,
    shouldRedirectToSignIn: errorCode === "UNAUTHORIZED",
    shouldRedirectToUpgrade: errorCode === "FORBIDDEN",
    shouldShow404: errorCode === "NOT_FOUND",
  };
}

export function getTRPCErrorResult(
  error: unknown
): TRPCErrorHandlerResult | undefined {
  if (!isTRPCClientError(error)) {
    return undefined;
  }

  return handleTRPCError(error);
}
