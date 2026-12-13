import { TRPCError } from "@trpc/server";
import {
  and,
  count,
  countDistinct,
  desc,
  eq,
  ilike,
  isNotNull,
  or,
} from "drizzle-orm";
import type { z } from "zod";
import { session, sessionActivity, user } from "@/db/schema";
import { db } from "@/lib/db";
import type {
  developerSessionActivityInputSchema,
  SessionTrackingTrigger,
} from "@/modules/session-tracking/schemas";
import type { SessionRequestMetadata } from "./metadata";

type DeveloperSessionActivityInput = z.infer<
  typeof developerSessionActivityInputSchema
>;

export async function captureSessionActivity(input: {
  metadata: SessionRequestMetadata;
  sessionId: string;
  trigger: SessionTrackingTrigger;
  userId: string;
}) {
  const lastSeenAt = new Date();
  const values = {
    ...input.metadata,
    lastSeenAt,
    sessionId: input.sessionId,
    trigger: input.trigger,
    userId: input.userId,
  };

  await db
    .insert(sessionActivity)
    .values(values)
    .onConflictDoUpdate({
      set: {
        ...input.metadata,
        lastSeenAt,
        trigger: input.trigger,
      },
      target: sessionActivity.sessionId,
    });

  return values;
}

export function getSessionActivityForUser(userId: string, limit: number) {
  return db
    .select({
      browser: sessionActivity.browser,
      capturedAt: sessionActivity.capturedAt,
      city: sessionActivity.city,
      country: sessionActivity.country,
      deviceType: sessionActivity.deviceType,
      lastSeenAt: sessionActivity.lastSeenAt,
      referrerDomain: sessionActivity.referrerDomain,
      region: sessionActivity.region,
      sessionId: sessionActivity.sessionId,
      timezone: sessionActivity.timezone,
      trigger: sessionActivity.trigger,
      userAgent: sessionActivity.userAgent,
    })
    .from(sessionActivity)
    .where(eq(sessionActivity.userId, userId))
    .orderBy(desc(sessionActivity.lastSeenAt))
    .limit(limit);
}

export async function getDeveloperSessionActivity(
  input: DeveloperSessionActivityInput
) {
  const search = input.search ? `%${input.search}%` : undefined;
  const filters = and(
    input.country ? eq(sessionActivity.country, input.country) : undefined,
    input.trigger ? eq(sessionActivity.trigger, input.trigger) : undefined,
    search
      ? or(
          ilike(user.email, search),
          ilike(user.name, search),
          ilike(sessionActivity.userId, search),
          ilike(sessionActivity.sessionId, search),
          ilike(sessionActivity.ipAddress, search),
          ilike(sessionActivity.country, search),
          ilike(sessionActivity.region, search),
          ilike(sessionActivity.city, search),
          ilike(sessionActivity.timezone, search),
          ilike(sessionActivity.browser, search),
          ilike(sessionActivity.deviceType, search),
          ilike(sessionActivity.userAgent, search),
          ilike(sessionActivity.referrerDomain, search)
        )
      : undefined
  );

  const offset = (input.page - 1) * input.pageSize;
  const [items, [filtered], [overview], countryRows] = await Promise.all([
    db
      .select({
        browser: sessionActivity.browser,
        capturedAt: sessionActivity.capturedAt,
        city: sessionActivity.city,
        country: sessionActivity.country,
        deviceType: sessionActivity.deviceType,
        email: user.email,
        ipAddress: sessionActivity.ipAddress,
        lastSeenAt: sessionActivity.lastSeenAt,
        name: user.name,
        referrerDomain: sessionActivity.referrerDomain,
        region: sessionActivity.region,
        sessionId: sessionActivity.sessionId,
        timezone: sessionActivity.timezone,
        trigger: sessionActivity.trigger,
        userAgent: sessionActivity.userAgent,
        userId: sessionActivity.userId,
      })
      .from(sessionActivity)
      .innerJoin(user, eq(sessionActivity.userId, user.id))
      .where(filters)
      .orderBy(desc(sessionActivity.lastSeenAt))
      .limit(input.pageSize)
      .offset(offset),
    db
      .select({ value: count() })
      .from(sessionActivity)
      .innerJoin(user, eq(sessionActivity.userId, user.id))
      .where(filters),
    db
      .select({
        countries: countDistinct(sessionActivity.country),
        sessions: count(),
        users: countDistinct(sessionActivity.userId),
      })
      .from(sessionActivity),
    db
      .selectDistinct({ country: sessionActivity.country })
      .from(sessionActivity)
      .where(isNotNull(sessionActivity.country))
      .orderBy(sessionActivity.country),
  ]);

  const total = filtered.value;

  return {
    countries: countryRows.flatMap((row) => (row.country ? [row.country] : [])),
    items,
    overview,
    page: input.page,
    pageSize: input.pageSize,
    total,
    totalPages: Math.ceil(total / input.pageSize),
  };
}

export async function revokeDeveloperSession(
  sessionId: string,
  currentSessionId: string
) {
  if (sessionId === currentSessionId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "You cannot revoke your current session from this dashboard.",
    });
  }

  const [revokedSessions, removedActivities] = await db.batch([
    db
      .delete(session)
      .where(eq(session.id, sessionId))
      .returning({ id: session.id }),
    db
      .delete(sessionActivity)
      .where(eq(sessionActivity.sessionId, sessionId))
      .returning({ sessionId: sessionActivity.sessionId }),
  ]);
  const sessionRevoked = revokedSessions.length > 0;
  const activityRemoved = removedActivities.length > 0;

  if (!(sessionRevoked || activityRemoved)) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "The session or its activity record no longer exists.",
    });
  }

  return {
    activityRemoved,
    sessionId,
    sessionRevoked,
  };
}