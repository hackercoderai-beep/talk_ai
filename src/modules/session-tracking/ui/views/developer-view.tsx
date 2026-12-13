"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import type { SessionTrackingTrigger } from "@/modules/session-tracking/schemas";
import { DeveloperDashboard } from "@/modules/session-tracking/ui/components/developer-dashboard";
import { useTRPC } from "@/trpc/client";

const pageSize = 25;
const searchDebounceMs = 300;

function getRevokeSuccessToast(result: {
  activityRemoved: boolean;
  sessionRevoked: boolean;
}) {
  if (!result.sessionRevoked) {
    return {
      description:
        "The session was already inactive; its activity record was removed.",
      title: "Record cleaned up",
    };
  }

  if (!result.activityRemoved) {
    return {
      description: "The user was signed out; no activity record remained.",
      title: "Session revoked",
    };
  }

  return {
    description: "The user was signed out and the activity record was removed.",
    title: "Session revoked",
  };
}

export function DeveloperView({
  currentSessionId,
}: {
  currentSessionId: string;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [country, setCountry] = useState("all");
  const [trigger, setTrigger] = useState<"all" | SessionTrackingTrigger>("all");
  const [page, setPage] = useState(1);
  const revokeSession = useMutation(
    trpc.sessionTracking.revoke.mutationOptions()
  );
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (search !== debouncedSearch) {
        setDebouncedSearch(search);
        setPage(1);
      }
    }, searchDebounceMs);
    return () => window.clearTimeout(timeout);
  }, [debouncedSearch, search]);

  const query = trpc.sessionTracking.getAll.queryOptions({
    country: country === "all" ? undefined : country,
    page,
    pageSize,
    search: debouncedSearch,
    trigger: trigger === "all" ? undefined : trigger,
  });
  const { data, isFetching, refetch } = useQuery({
    ...query,
    placeholderData: keepPreviousData,
  });
  const handleCountryChange = useCallback((value: string) => {
    setCountry(value);
    setPage(1);
  }, []);
  const handlePageChange = useCallback((value: number) => {
    setPage(value);
  }, []);
  const handleRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);
  const handleCopy = useCallback(
    async (value: string, label: "IP address" | "Session ID") => {
      try {
        await navigator.clipboard.writeText(value);
        toast.add({
          description: `${label} copied to clipboard.`,
          title: "Copied",
          type: "success",
        });
      } catch (error) {
        toast.add({
          description:
            error instanceof Error
              ? error.message
              : "Clipboard access was denied.",
          title: `Unable to copy ${label.toLowerCase()}`,
          type: "error",
        });
      }
    },
    []
  );
  const handleRevoke = useCallback(
    async (sessionId: string) => {
      try {
        const result = await revokeSession.mutateAsync({ sessionId });
        const nextPage = data?.items.length === 1 && page > 1 ? page - 1 : page;
        if (nextPage !== page) {
          setPage(nextPage);
        }
        await queryClient.invalidateQueries(
          trpc.sessionTracking.getAll.queryOptions({
            country: country === "all" ? undefined : country,
            page: nextPage,
            pageSize,
            search: debouncedSearch,
            trigger: trigger === "all" ? undefined : trigger,
          })
        );
        const successToast = getRevokeSuccessToast(result);
        toast.add({
          description: successToast.description,
          title: successToast.title,
          type: "success",
        });
      } catch (error) {
        toast.add({
          description:
            error instanceof Error ? error.message : "Please try again.",
          title: "Unable to revoke session",
          type: "error",
        });
      }
    },
    [
      country,
      data,
      debouncedSearch,
      page,
      queryClient,
      revokeSession,
      trpc,
      trigger,
    ]
  );
  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);
  const handleTriggerChange = useCallback(
    (value: "all" | SessionTrackingTrigger) => {
      setTrigger(value);
      setPage(1);
    },
    []
  );

  if (!data) {
    return (
      <div className="flex-1 p-6 text-muted-foreground">
        Loading session activity…
      </div>
    );
  }

  return (
    <DeveloperDashboard
      currentSessionId={currentSessionId}
      data={data}
      filters={{ country, page, search, trigger }}
      isRevoking={revokeSession.isPending}
      isUpdatingItems={isFetching || search !== debouncedSearch}
      onCopy={handleCopy}
      onCountryChange={handleCountryChange}
      onPageChange={handlePageChange}
      onRefresh={handleRefresh}
      onRevoke={handleRevoke}
      onSearchChange={handleSearchChange}
      onTriggerChange={handleTriggerChange}
    />
  );
}