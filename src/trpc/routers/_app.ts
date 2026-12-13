import { agentsRouter } from "@/modules/agents/server/procedures";
import { meetingsRouter } from "@/modules/meetings/server/procedures";
import { sessionTrackingRouter } from "@/modules/session-tracking/server/procedures";
import { createTRPCRouter } from "@/trpc/init";

export const appRouter = createTRPCRouter({
  agents: agentsRouter,
  meetings: meetingsRouter,
  sessionTracking: sessionTrackingRouter,
});

export type AppRouter = typeof appRouter;