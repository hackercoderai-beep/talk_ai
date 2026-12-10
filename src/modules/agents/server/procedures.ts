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
  agentsBulkCreateSchema,
  agentsBulkEditSchema,
  agentsBulkRemoveSchema,
  agentsInsertSchema,
  agentsUpdateSchema,
} from "@/modules/agents/schemas";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const normalizedName = (name: string) => name.trim().toLowerCase();

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

function databaseErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown database error";
}

const agentSelect = {
  meetingCount: sql<number>`cast((select count(*) from ${meetings} where ${meetings.agentId} = ${agents.id}) as integer)`,
  ...getTableColumns(agents),
};

type AgentSelector = { id: string; name: string };
type AgentActionError = {
  code: "DUPLICATE_NAME" | "INVALID_TARGET" | "NOT_FOUND" | "OPERATION_FAILED";
  message: string;
  target: AgentSelector;
};

function selectorForInput(input: {
  id?: string;
  name?: string;
}): AgentSelector {
  return { id: input.id ?? "", name: input.name ?? "" };
}

async function findAgentBySelector(
  userId: string,
  selector: { id?: string; name?: string }
) {
  const [agent] = await db
    .select()
    .from(agents)
    .where(
      and(
        eq(agents.userId, userId),
        selector.id
          ? eq(agents.id, selector.id)
          : sql`lower(trim(${agents.name})) = ${normalizedName(selector.name ?? "")}`
      )
    )
    .limit(1);

  return agent;
}

async function assertNameAvailable(userId: string, name: string, id?: string) {
  const [existing] = await db
    .select({ id: agents.id })
    .from(agents)
    .where(
      and(
        eq(agents.userId, userId),
        id ? sql`${agents.id} <> ${id}` : undefined,
        sql`lower(trim(${agents.name})) = ${normalizedName(name)}`
      )
    )
    .limit(1);

  if (existing) {
    throw new TRPCError({
      code: "CONFLICT",
      message: `An agent named "${name}" already exists. Agent names must be unique after trimming and ignoring case.`,
    });
  }
}

export const agentsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(agentsInsertSchema)
    .mutation(async ({ input, ctx }) => {
      await assertNameAvailable(ctx.auth.user.id, input.name);

      try {
        const [createdAgent] = await db
          .insert(agents)
          .values({ ...input, userId: ctx.auth.user.id })
          .returning();

        return createdAgent;
      } catch (error) {
        // biome-ignore lint/style/useErrorCause: TRPCError exposes a sanitized client message.
        throw new TRPCError({
          cause: error,
          code: isUniqueViolation(error) ? "CONFLICT" : "INTERNAL_SERVER_ERROR",
          message: isUniqueViolation(error)
            ? `An agent named "${input.name}" already exists.`
            : `Agent creation failed: ${databaseErrorMessage(error)}`,
        });
      }
    }),
  createMany: protectedProcedure
    .input(agentsBulkCreateSchema)
    .mutation(async ({ input, ctx }) => {
      const seenNames = new Set<string>();
      for (const agent of input.agents) {
        const key = normalizedName(agent.name);
        if (seenNames.has(key)) {
          throw new TRPCError({
            code: "CONFLICT",
            message: `The batch contains duplicate agent name "${agent.name}".`,
          });
        }
        seenNames.add(key);
      }
      const existingAgents = await db
        .select({ name: agents.name })
        .from(agents)
        .where(eq(agents.userId, ctx.auth.user.id));
      const existingNames = new Set(
        existingAgents.map((agent) => normalizedName(agent.name))
      );
      for (const agent of input.agents) {
        if (existingNames.has(normalizedName(agent.name))) {
          throw new TRPCError({
            code: "CONFLICT",
            message: `An agent named "${agent.name}" already exists.`,
          });
        }
      }

      try {
        return await db
          .insert(agents)
          .values(
            input.agents.map((agent) => ({
              instructions: agent.instruction,
              name: agent.name,
              userId: ctx.auth.user.id,
            }))
          )
          .returning();
      } catch (error) {
        // biome-ignore lint/style/useErrorCause: TRPCError exposes a sanitized client message.
        throw new TRPCError({
          cause: error,
          code: isUniqueViolation(error) ? "CONFLICT" : "INTERNAL_SERVER_ERROR",
          message: isUniqueViolation(error)
            ? "The agents could not be created because one or more names conflict with existing agents."
            : `Bulk agent creation failed: ${databaseErrorMessage(error)}`,
        });
      }
    }),
  getMany: protectedProcedure
    .input(
      z.object({
        page: z.number().default(DEFAULT_PAGE),
        pageSize: z
          .number()
          .min(MIN_PAGE_SIZE)
          .max(MAX_PAGE_SIZE)
          .default(DEFAULT_PAGE_SIZE),
        search: z.string().nullish(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { search, page, pageSize } = input;
      const data = await db
        .select(agentSelect)
        .from(agents)
        .where(
          and(
            eq(agents.userId, ctx.auth.user.id),
            search ? ilike(agents.name, `%${search}%`) : undefined
          )
        )
        .orderBy(desc(agents.createdAt), desc(agents.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize);
      const [totalEntriesCount] = await db
        .select({ count: count() })
        .from(agents)
        .where(
          and(
            eq(agents.userId, ctx.auth.user.id),
            search ? ilike(agents.name, `%${search}%`) : undefined
          )
        );

      return {
        items: data,
        totalEntriesCount: totalEntriesCount.count,
        totalPages: Math.ceil(totalEntriesCount.count / pageSize),
      };
    }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const [existingAgent] = await db
        .select(agentSelect)
        .from(agents)
        .where(
          and(eq(agents.id, input.id), eq(agents.userId, ctx.auth.user.id))
        );

      if (!existingAgent) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Agent not found" });
      }

      return existingAgent;
    }),
  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const [removedAgent] = await db
        .delete(agents)
        .where(
          and(eq(agents.id, input.id), eq(agents.userId, ctx.auth.user.id))
        )
        .returning();

      if (!removedAgent) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Agent not found" });
      }

      return removedAgent;
    }),
  removeMany: protectedProcedure
    .input(agentsBulkRemoveSchema)
    .mutation(async ({ input, ctx }) => {
      const succeeded: AgentSelector[] = [];
      const errors: AgentActionError[] = [];

      for (const inputSelector of input.agents) {
        // Sequential processing preserves per-item partial success and clear duplicate results.
        // biome-ignore lint/performance/noAwaitInLoops: Each result depends on the previous deletion.
        const existingAgent = await findAgentBySelector(
          ctx.auth.user.id,
          inputSelector
        );
        const target = selectorForInput(inputSelector);

        if (!existingAgent) {
          errors.push({
            code: "NOT_FOUND",
            message: `No agent matched id or name "${inputSelector.id ?? inputSelector.name}".`,
            target,
          });
          continue;
        }

        try {
          await db
            .delete(agents)
            .where(
              and(
                eq(agents.id, existingAgent.id),
                eq(agents.userId, ctx.auth.user.id)
              )
            );
          succeeded.push({ id: existingAgent.id, name: existingAgent.name });
        } catch {
          errors.push({
            code: "OPERATION_FAILED",
            message: `Agent "${existingAgent.name}" could not be deleted.`,
            target: { id: existingAgent.id, name: existingAgent.name },
          });
        }
      }

      return { errors, succeeded };
    }),
  update: protectedProcedure
    .input(agentsUpdateSchema)
    .mutation(async ({ input, ctx }) => {
      await assertNameAvailable(ctx.auth.user.id, input.name, input.id);
      const [updatedAgent] = await db
        .update(agents)
        .set({
          instructions: input.instructions,
          name: input.name,
          updatedAt: new Date(),
        })
        .where(
          and(eq(agents.id, input.id), eq(agents.userId, ctx.auth.user.id))
        )
        .returning();

      if (!updatedAgent) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Agent not found" });
      }

      return updatedAgent;
    }),
  updateNames: protectedProcedure
    .input(agentsBulkEditSchema)
    .mutation(async ({ input, ctx }) => {
      const succeeded: AgentSelector[] = [];
      const errors: AgentActionError[] = [];

      for (const inputSelector of input.agents) {
        // Sequential processing makes duplicate names in the same batch deterministic.
        // biome-ignore lint/performance/noAwaitInLoops: Each rename changes the next conflict check.
        const existingAgent = await findAgentBySelector(
          ctx.auth.user.id,
          inputSelector
        );
        const target = selectorForInput(inputSelector);

        if (!existingAgent) {
          errors.push({
            code: "NOT_FOUND",
            message: `No agent matched id or name "${inputSelector.id ?? inputSelector.name}".`,
            target,
          });
          continue;
        }

        try {
          await assertNameAvailable(
            ctx.auth.user.id,
            inputSelector.newName,
            existingAgent.id
          );
          const [updatedAgent] = await db
            .update(agents)
            .set({ name: inputSelector.newName, updatedAt: new Date() })
            .where(
              and(
                eq(agents.id, existingAgent.id),
                eq(agents.userId, ctx.auth.user.id)
              )
            )
            .returning({ id: agents.id, name: agents.name });

          if (!updatedAgent) {
            throw new Error("Agent disappeared before it could be updated.");
          }

          succeeded.push(updatedAgent);
        } catch (error) {
          const isConflict =
            error instanceof TRPCError && error.code === "CONFLICT";
          errors.push({
            code: isConflict ? "DUPLICATE_NAME" : "OPERATION_FAILED",
            message: isConflict
              ? error.message
              : `Agent "${existingAgent.name}" could not be renamed to "${inputSelector.newName}".`,
            target: { id: existingAgent.id, name: existingAgent.name },
          });
        }
      }

      return { errors, succeeded };
    }),
});
