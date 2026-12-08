"use client";

import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { ErrorBoundary, type FallbackProps } from "react-error-boundary";
import AgentNotFound from "@/app/dashboard/(quick-actions)/agents/[agentId]/not-found";
import { ErrorView } from "@/components/helpers/error-view";
import { LoadingView } from "@/components/helpers/loading-view";
import { handleTRPCError } from "@/lib/utils";

type Props = {
  agentId: string;
};

const ClientOnlyAgentQuery = dynamic(
  () =>
    import("@/modules/agents/ui/components/agent-detail-query-view").then(
      (module) => module.AgentDetailQueryView
    ),
  {
    loading: () => <LoadingView />,
    ssr: false,
  }
);

function AgentDetailErrorFallback({
  error,
  resetErrorBoundary,
}: FallbackProps) {
  const router = useRouter();

  const errorCode = (() => {
    if (error instanceof TRPCClientError) {
      const result = handleTRPCError(error);
      return result.errorCode;
    }
  })();

  useEffect(() => {
    if (errorCode === "UNAUTHORIZED") {
      router.replace("/sign-in");
    }
  }, [errorCode, router]);

  if (errorCode === "NOT_FOUND") {
    return <AgentNotFound />;
  }

  if (errorCode === "UNAUTHORIZED") {
    return null;
  }

  return <ErrorView onRetry={resetErrorBoundary} />;
}

export function AgentIdView({ agentId }: Props) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          FallbackComponent={AgentDetailErrorFallback}
          onReset={reset}
        >
          <Suspense fallback={<LoadingView />}>
            <ClientOnlyAgentQuery agentId={agentId} />
          </Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
