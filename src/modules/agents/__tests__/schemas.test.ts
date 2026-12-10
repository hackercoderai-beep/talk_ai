import { describe, expect, test } from "bun:test";
import {
  agentsBulkCreateSchema,
  agentsBulkEditSchema,
  agentsBulkRemoveSchema,
} from "@/modules/agents/schemas";

describe("agent batch schemas", () => {
  test("accepts typed bulk-create objects", () => {
    const result = agentsBulkCreateSchema.safeParse({
      agents: [
        { instruction: "Teach algebra", name: "Math Tutor" },
        { instruction: "Coach sales calls", name: "Sales Coach" },
      ],
    });

    expect(result.success).toBe(true);
  });

  test("rejects bulk-create entries without an instruction", () => {
    const result = agentsBulkCreateSchema.safeParse({
      agents: [{ name: "Math Tutor" }],
    });

    expect(result.success).toBe(false);
  });

  test("requires exactly one edit or delete selector", () => {
    expect(
      agentsBulkEditSchema.safeParse({
        agents: [{ id: "agent-1", name: "Math Tutor", newName: "Algebra" }],
      }).success
    ).toBe(false);
    expect(agentsBulkRemoveSchema.safeParse({ agents: [{}] }).success).toBe(
      false
    );
    expect(
      agentsBulkRemoveSchema.safeParse({
        agents: [{ name: "Math Tutor" }],
      }).success
    ).toBe(true);
  });
});
