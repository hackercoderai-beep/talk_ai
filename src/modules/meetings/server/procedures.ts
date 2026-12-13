import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, getTableColumns, ilike, sql } from "drizzle-orm";
import { z } from "zod";
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
} from "@/constants";
import { agents, meetings } from "@/db/schema";
import { db } from "@/lib/db";
import {
  meetingsInsertSchema,
  meetingsUpdateSchema,
} from "@/modules/meetings/schemas";
import { MeetingStatus } from "@/modules/meetings/types";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const meetingStatusMap = {
  [MeetingStatus.Upcoming]: "scheduled",
  [MeetingStatus.Active]: "in_progress",
  [MeetingStatus.Completed]: "completed",
  [MeetingStatus.Processing]: "processing",
  [MeetingStatus.Cancelled]: "cancelled",
} as const;

const meetingStatusSchema = z.enum([
  MeetingStatus.Upcoming,
  MeetingStatus.Active,
  MeetingStatus.Completed,
  MeetingStatus.Processing,
  MeetingStatus.Cancelled,
]);

export const meetingsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(meetingsInsertSchema)
    .mutation(async ({ ctx, input }) => {
      const [agent] = await db
        .select({ id: agents.id })
        .from(agents)
        .where(
          and(eq(agents.id, input.agentId), eq(agents.userId, ctx.auth.user.id))
        );

      if (!agent) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Agent not found" });
      }

      const [createdMeeting] = await db
        .insert(meetings)
        .values({ ...input, userId: ctx.auth.user.id })
        .returning();

      return createdMeeting;
    }),
  getMany: protectedProcedure
    .input(
      z.object({
        agentId: z.string().nullish(),
        page: z.number().int().min(1).default(DEFAULT_PAGE),
        pageSize: z
          .number()
          .min(MIN_PAGE_SIZE)
          .max(MAX_PAGE_SIZE)
          .default(DEFAULT_PAGE_SIZE),
        search: z.string().nullish(),
        status: meetingStatusSchema.nullish(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { agentId, page, pageSize, search, status } = input;
      const databaseStatus = status ? meetingStatusMap[status] : undefined;
      const filters = and(
        eq(meetings.userId, ctx.auth.user.id),
        search ? ilike(meetings.name, `%${search}%`) : undefined,
        databaseStatus ? eq(meetings.status, databaseStatus) : undefined,
        agentId ? eq(meetings.agentId, agentId) : undefined
      );

      const data = await db
        .select({
          ...getTableColumns(meetings),
          agent: agents,
          duration: sql<number>`EXTRACT(EPOCH FROM (ended_at - started_at))`.as(
            "duration"
          ),
        })
        .from(meetings)
        .innerJoin(agents, eq(meetings.agentId, agents.id)) // left join won't work here because we need to get the agent for each meeting
        .where(filters)
        .orderBy(desc(meetings.createdAt), desc(meetings.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize);

      const [total] = await db
        .select({ count: count() })
        .from(meetings)
        .innerJoin(agents, eq(meetings.agentId, agents.id)) // left join won't work here because agents are required for the count
        .where(filters);

      return {
        items: data,
        total: total.count,
        totalPages: Math.ceil(total.count / pageSize),
      };
    }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const [existingMeeting] = await db
        .select({
          ...getTableColumns(meetings),
          agent: agents,
          duration: sql<number>`EXTRACT(EPOCH FROM (ended_at - started_at))`.as(
            "duration"
          ),
        })
        .from(meetings)
        .innerJoin(agents, eq(meetings.agentId, agents.id)) // left join won't work here because agents are required for the meeting for duration
        .where(
          and(eq(meetings.id, input.id), eq(meetings.userId, ctx.auth.user.id))
        );

      if (!existingMeeting) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Meeting not found",
        });
      }

      return existingMeeting;
    }),
  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const [removedMeeting] = await db
        .delete(meetings)
        .where(
          and(eq(meetings.id, input.id), eq(meetings.userId, ctx.auth.user.id))
        )
        .returning();

      if (!removedMeeting) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Meeting not found",
        });
      }

      return removedMeeting;
    }),
  update: protectedProcedure
    .input(meetingsUpdateSchema)
    .mutation(async ({ ctx, input }) => {
      const [updatedMeeting] = await db
        .update(meetings)
        .set({ agentId: input.agentId, name: input.name })
        .where(
          and(eq(meetings.id, input.id), eq(meetings.userId, ctx.auth.user.id))
        )
        .returning();

      if (!updatedMeeting) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Meeting not found",
        });
      }

      return updatedMeeting;
    }),
});
