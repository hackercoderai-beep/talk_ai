"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useWebMCP } from "use-webmcp-tool";
import { AGENTS_PAGE_PATH, DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "@/constants";
import type { AgentType } from "@/modules/agents/types";
import { useTRPC } from "@/trpc/client";

type AgentOutput = {
  id: string;
  name: string;
  instructions: string;
  meetingCount: number;
  createdAt: string;
  updatedAt: string;
};

type SearchArgs = { page?: number; search?: string };
type CreateArgs = {
  agents: Array<{ instruction: string; name: string }>;
};
type EditArgs = {
  agents: Array<{ id?: string; name?: string; newName: string }>;
};
type RemoveArgs = {
  agents: Array<{ id?: string; name?: string }>;
};

type ActionResult = {
  errors: Array<{
    code: string;
    message: string;
    target: { id: string; name: string };
  }>;
  succeeded: Array<{ id: string; name: string }>;
};

const selectorItems = {
  items: {
    additionalProperties: false,
    properties: {
      id: { description: "The agent ID.", type: "string" },
      name: { description: "The agent name.", type: "string" },
    },
    type: "object",
  },
  type: "array",
} as const;

const searchInputSchema = {
  additionalProperties: false,
  properties: {
    page: {
      description: "One-based result page to display.",
      minimum: 1,
      type: "integer",
    },
    search: {
      description:
        "Text to match against agent names. Use an empty string for all agents.",
      type: "string",
    },
  },
  type: "object",
} as const;

const createInputSchema = {
  additionalProperties: false,
  properties: {
    agents: {
      items: {
        additionalProperties: false,
        properties: {
          instruction: {
            description: "Instructions for this agent.",
            type: "string",
          },
          name: { description: "The new agent name.", type: "string" },
        },
        required: ["name", "instruction"],
        type: "object",
      },
      type: "array",
    },
  },
  required: ["agents"],
  type: "object",
} as const;

const editInputSchema = {
  additionalProperties: false,
  properties: {
    agents: {
      items: {
        additionalProperties: false,
        properties: {
          id: { description: "The ID of the agent to rename.", type: "string" },
          name: {
            description: "The current name of the agent to rename.",
            type: "string",
          },
          newName: {
            description: "The replacement agent name.",
            type: "string",
          },
        },
        required: ["newName"],
        type: "object",
      },
      type: "array",
    },
  },
  required: ["agents"],
  type: "object",
} as const;

const removeInputSchema = {
  additionalProperties: false,
  properties: { agents: selectorItems },
  required: ["agents"],
  type: "object",
} as const;

function serializeAgent(agent: AgentType | Omit<AgentType, "meetingCount">) {
  return {
    createdAt: agent.createdAt.toISOString(),
    id: agent.id,
    instructions: agent.instructions,
    meetingCount: "meetingCount" in agent ? agent.meetingCount : 0,
    name: agent.name,
    updatedAt: agent.updatedAt.toISOString(),
  };
}

function resultOutputSchema() {
  return {
    properties: {
      errors: {
        items: {
          properties: {
            code: { type: "string" },
            message: { type: "string" },
            target: {
              properties: {
                id: { type: "string" },
                name: { type: "string" },
              },
              required: ["id", "name"],
              type: "object",
            },
          },
          required: ["code", "message", "target"],
          type: "object",
        },
        type: "array",
      },
      succeeded: {
        items: {
          properties: {
            id: { type: "string" },
            name: { type: "string" },
          },
          required: ["id", "name"],
          type: "object",
        },
        type: "array",
      },
    },
    required: ["succeeded", "errors"],
    type: "object",
  } as const;
}

export function AgentsWebMCPTools() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const trpc = useTRPC();
  const createMany = useMutation(trpc.agents.createMany.mutationOptions());
  const updateNames = useMutation(trpc.agents.updateNames.mutationOptions());
  const removeMany = useMutation(trpc.agents.removeMany.mutationOptions());

  const invalidateAgents = async () => {
    await queryClient.invalidateQueries(trpc.agents.getMany.queryOptions({}));
  };

  useWebMCP<SearchArgs, Record<string, unknown>>({
    annotations: { readOnlyHint: true },
    description:
      "Search the signed-in user's agents and update the visible My Agents table with the results.",
    execute: async ({ page = DEFAULT_PAGE, search = "" }) => {
      const normalizedSearch = search.trim();
      const result = await queryClient.fetchQuery(
        trpc.agents.getMany.queryOptions({
          page,
          pageSize: DEFAULT_PAGE_SIZE,
          search: normalizedSearch,
        })
      );
      const params = new URLSearchParams();
      if (normalizedSearch) {
        params.set("search", normalizedSearch);
      }
      if (page !== DEFAULT_PAGE) {
        params.set("page", String(page));
      }
      router.push(
        params.size ? `${AGENTS_PAGE_PATH}?${params}` : AGENTS_PAGE_PATH
      );

      return {
        items: result.items.map(serializeAgent),
        page,
        pageSize: DEFAULT_PAGE_SIZE,
        search: normalizedSearch,
        totalEntriesCount: result.totalEntriesCount,
        totalPages: result.totalPages,
      };
    },
    inputSchema: searchInputSchema,
    name: "search-my-agents",
  });

  useWebMCP<{ id: string }, { agent: AgentOutput; path: string }>({
    annotations: { readOnlyHint: true },
    description:
      "Load a signed-in user's agent details, show that agent's page, and return the loaded context.",
    execute: async ({ id }) => {
      const agentQueryOptions = trpc.agents.getOne.queryOptions({ id });
      const agent = await queryClient.fetchQuery(agentQueryOptions);
      const path = `${AGENTS_PAGE_PATH}/${agent.id}`;
      queryClient.setQueryData(agentQueryOptions.queryKey, agent);
      router.push(path);
      return { agent: serializeAgent(agent), path };
    },
    inputSchema: {
      additionalProperties: false,
      properties: { id: { description: "The agent ID.", type: "string" } },
      required: ["id"],
      type: "object",
    },
    name: "view-my-agent",
  });

  useWebMCP<CreateArgs, AgentOutput[]>({
    annotations: { readOnlyHint: false },
    description:
      "Create multiple agents for the signed-in user from name and instruction objects. Rejects the entire batch if any name conflicts.",
    execute: async (input) => {
      const created = await createMany.mutateAsync(input);
      await invalidateAgents();
      return created.map(serializeAgent);
    },
    inputSchema: createInputSchema,
    name: "create-my-agents",
  });

  useWebMCP<EditArgs, ActionResult>({
    annotations: { readOnlyHint: false },
    description:
      "Rename multiple agents by ID or current name. Successful renames are applied while conflicts and failures are returned per item.",
    execute: async (input) => {
      const result = await updateNames.mutateAsync(input);
      await invalidateAgents();
      return result;
    },
    inputSchema: editInputSchema,
    name: "rename-my-agents",
    outputSchema: resultOutputSchema(),
  });

  useWebMCP<RemoveArgs, ActionResult>({
    annotations: { consequentialHint: true, readOnlyHint: false },
    description:
      "Permanently delete multiple agents by ID or name and return per-item success or error results.",
    execute: async (input) => {
      const result = await removeMany.mutateAsync(input);
      await invalidateAgents();
      return result;
    },
    inputSchema: removeInputSchema,
    name: "delete-my-agents",
    outputSchema: resultOutputSchema(),
  });

  return null;
}
