import { initTRPC, TRPCError } from "@trpc/server";
import { headers } from "next/headers";
import { cache } from "react";
import superjson from "superjson";
import { auth } from "@/lib/auth";
import { isDeveloperEmail } from "@/lib/developer-access";

export const createTRPCContext = cache(async () => ({ userId: "user_123" }));

const t = initTRPC.create({
  transformer: superjson,
});

const {
  router: createTRPCRouter,
  createCallerFactory,
  procedure: baseProcedure,
} = t;

export const protectedProcedure = baseProcedure.use(async ({ ctx, next }) => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "You're unauthorized to access this resource",
    });
  }

  return next({
    ctx: { ...ctx, auth: session },
  });
});

export const developerProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!isDeveloperEmail(ctx.auth.user.email)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Developer access is required to view this data.",
    });
  }

  return next({ ctx });
});

export { baseProcedure, createCallerFactory, createTRPCRouter };