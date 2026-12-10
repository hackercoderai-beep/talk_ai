import { z } from "zod";

const agentNameSchema = z.string().refine((value) => value.trim().length > 0, {
  message: "Name is required",
});

export const agentsInsertSchema = z.object({
  instructions: z.string().min(1, { message: "Instructions are required" }),
  name: agentNameSchema,
});

export const agentsUpdateSchema = agentsInsertSchema.extend({
  id: z.string().min(1, { message: "Id is required" }),
});

export const agentsBulkCreateSchema = z.object({
  agents: z
    .array(
      z.object({
        instruction: z.string().min(1, { message: "Instruction is required" }),
        name: agentNameSchema,
      })
    )
    .min(1, { message: "At least one agent is required" }),
});

const agentSelectorSchema = z
  .object({
    id: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
  })
  .refine((selector) => Boolean(selector.id) !== Boolean(selector.name), {
    message: "Provide exactly one agent id or name",
  });

export const agentsBulkEditSchema = z.object({
  agents: z
    .array(
      agentSelectorSchema.extend({
        newName: agentNameSchema,
      })
    )
    .min(1, { message: "At least one agent is required" }),
});

export const agentsBulkRemoveSchema = z.object({
  agents: z.array(agentSelectorSchema).min(1, {
    message: "At least one agent is required",
  }),
});
