"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { ErrorView } from "@/components/helpers/error-view";
import { LoadingView } from "@/components/helpers/loading-view";
import { useTRPC } from "@/trpc/client";

export function MeetingsView() {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(trpc.meetings.getMany.queryOptions({}));
  const formatedData = JSON.stringify(data, null, 2);

  return <pre className="ml-4 md:ml-8">{formatedData}</pre>;
}

export function MeetingsLoadingView() {
  return <LoadingView />;
}
export function MeetingsErrorView() {
  return (
    <ErrorView
      description="Please try again later."
      title="Failed to load meetings"
    />
  );
}
