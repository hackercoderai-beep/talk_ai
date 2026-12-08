"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ErrorView } from "@/components/helpers/error-view";
import { LoadingView } from "@/components/helpers/loading-view";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTRPC } from "@/trpc/client";

export function MeetingsView() {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(trpc.meetings.getMany.queryOptions({}));

  return (
    <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
      {data.items.map((meeting) => (
        <Link href={`/dashboard/meetings/${meeting.id}`} key={meeting.id}>
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <CardTitle>{meeting.name}</CardTitle>
              <CardDescription>Meeting ID: {meeting.id}</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="secondary">
                {meeting.status.replace("_", " ")}
              </Badge>
            </CardContent>
          </Card>
        </Link>
      ))}
      {data.items.length === 0 ? (
        <div className="col-span-full rounded-lg border border-dashed p-12 text-center">
          <p className="font-medium">No meetings yet</p>
          <p className="mt-1 text-muted-foreground text-sm">
            Create a meeting to start a conversation with one of your agents.
          </p>
        </div>
      ) : null}
    </div>
  );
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
