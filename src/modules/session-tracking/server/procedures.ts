import {
  developerSessionActivityInputSchema,
  developerSessionActivityPageSchema,
  revokeDeveloperSessionInputSchema,
  revokeDeveloperSessionResultSchema,
  sessionTrackingListInputSchema,
  sessionTrackingListSchema,
} from "@/modules/session-tracking/schemas";
import {
  createTRPCRouter,
  developerProcedure,
  protectedProcedure,
} from "@/trpc/init";
import {
  getDeveloperSessionActivity,
  getSessionActivityForUser,
  revokeDeveloperSession,
} from "./service";

export const sessionTrackingRouter = createTRPCRouter({
  getAll: developerProcedure
    .input(developerSessionActivityInputSchema)
    .output(developerSessionActivityPageSchema)
    .query(({ input }) => getDeveloperSessionActivity(input)),
  getMany: protectedProcedure
    .input(sessionTrackingListInputSchema)
    .output(sessionTrackingListSchema)
    .query(({ ctx, input }) =>
      getSessionActivityForUser(ctx.auth.user.id, input.limit)
    ),
  revoke: developerProcedure
    .input(revokeDeveloperSessionInputSchema)
    .output(revokeDeveloperSessionResultSchema)
    .mutation(({ ctx, input }) =>
      revokeDeveloperSession(input.sessionId, ctx.auth.session.id)
    ),
});