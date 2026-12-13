import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { isDeveloperEmail } from "@/lib/developer-access";
import { DashboardLayout } from "@/modules/dashboard/ui/dashboard-layout";
import { DeveloperView } from "@/modules/session-tracking/ui/views/developer-view";
import { getQueryClient, trpc } from "@/trpc/server";

const initialInput = {
  page: 1,
  pageSize: 25,
  search: "",
};

async function DeveloperPageContent() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/sign-in");
  }

  if (!isDeveloperEmail(session.user.email)) {
    redirect("/dashboard");
  }

  const queryClient = getQueryClient();
  await queryClient.fetchQuery(
    trpc.sessionTracking.getAll.queryOptions(initialInput)
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DeveloperView currentSessionId={session.session.id} />
    </HydrationBoundary>
  );
}

export default function DeveloperPage() {
  return (
    <DashboardLayout>
      <Suspense
        fallback={
          <div className="flex-1 p-6 text-muted-foreground">
            Loading session activity…
          </div>
        }
      >
        <DeveloperPageContent />
      </Suspense>
    </DashboardLayout>
  );
}