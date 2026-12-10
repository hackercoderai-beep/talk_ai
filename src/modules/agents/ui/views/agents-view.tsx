"use client";

import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { EmptyList } from "@/components/helpers/empty-view";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useConfirm } from "@/hooks/use-confirm";
import {
  AGENT_DETAIL_GC_TIME,
  AGENT_DETAIL_STALE_TIME,
} from "@/modules/agents/constants";
import { useAgentsFilters } from "@/modules/agents/hooks/use-agents-filters";
import type { AgentType } from "@/modules/agents/types";
import { columns } from "@/modules/agents/ui/components/columns";
import { SelectableDataTable } from "@/modules/agents/ui/components/selectable-data-table";
import { DataPagination } from "@/modules/agents/ui/components/table-pagination";
import { useTRPC } from "@/trpc/client";

const getAgentId = (agent: AgentType) => agent.id;
const getAgentName = (agent: AgentType) => agent.name;

function AgentSelectionActions({
  clearSelection,
  disabled,
  onDelete,
  selectedRows,
}: {
  clearSelection: () => void;
  disabled: boolean;
  onDelete: (selectedRows: AgentType[], clearSelection: () => void) => void;
  selectedRows: AgentType[];
}) {
  const handleDelete = useCallback(
    () => onDelete(selectedRows, clearSelection),
    [clearSelection, onDelete, selectedRows]
  );

  return (
    <Button
      className="h-8"
      disabled={disabled}
      onClick={handleDelete}
      size="sm"
      variant="destructive"
    >
      <Trash2Icon />
      Delete selected
    </Button>
  );
}

export function AgentView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useAgentsFilters();
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.agents.getMany.queryOptions({
      ...filters,
    })
  );
  const removeMany = useMutation(
    trpc.agents.removeMany.mutationOptions({
      onError: (error) => {
        toast.add({
          description: error.message,
          title: "Unable to delete agents",
          type: "error",
        });
      },
    })
  );
  const [RemoveConfirmationDialog, confirmRemoveAgents] = useConfirm({
    description:
      "The selected agents and their associated meetings will be permanently deleted.",
    title: "Delete selected agents?",
  });
  const handleAgentClick = useCallback(
    (agent: AgentType) => {
      const agentQueryOptions = trpc.agents.getOne.queryOptions(
        { id: agent.id },
        {
          gcTime: AGENT_DETAIL_GC_TIME,
          staleTime: AGENT_DETAIL_STALE_TIME,
        }
      );
      queryClient.setQueryData(agentQueryOptions.queryKey, agent);
      router.push(`/dashboard/agents/${agent.id}`);
    },
    [queryClient, router, trpc]
  );
  const handlePageChange = useCallback(
    (page: number) => setFilters({ page }),
    [setFilters]
  );
  const handleDeleteSelected = useCallback(
    async (selectedRows: AgentType[], clearSelection: () => void) => {
      const confirmed = await confirmRemoveAgents();
      if (!confirmed) {
        return;
      }

      const result = await removeMany.mutateAsync({
        agents: selectedRows.map((agent) => ({ id: agent.id })),
      });
      await queryClient.invalidateQueries(trpc.agents.getMany.queryOptions({}));
      clearSelection();

      if (result.errors.length > 0) {
        toast.add({
          description: result.errors.map((error) => error.message).join(" "),
          title: `${result.errors.length} agent deletion failed`,
          type: "error",
        });
        return;
      }

      toast.add({
        description: `${result.succeeded.length} agent${result.succeeded.length === 1 ? "" : "s"} deleted.`,
        title: "Agents deleted",
        type: "success",
      });
    },
    [confirmRemoveAgents, queryClient, removeMany, trpc]
  );
  const renderSelectionActions = useCallback(
    ({
      clearSelection,
      selectedRows,
    }: {
      clearSelection: () => void;
      selectedRows: AgentType[];
    }) => (
      <AgentSelectionActions
        clearSelection={clearSelection}
        disabled={removeMany.isPending}
        onDelete={handleDeleteSelected}
        selectedRows={selectedRows}
      />
    ),
    [handleDeleteSelected, removeMany.isPending]
  );

  return (
    <div className="p-6">
      {RemoveConfirmationDialog}
      <SelectableDataTable
        columns={columns}
        data={data.items}
        getRowId={getAgentId}
        getRowLabel={getAgentName}
        onRowClick={handleAgentClick}
        renderSelectionActions={renderSelectionActions}
      />
      <DataPagination
        onPageChange={handlePageChange}
        page={filters.page}
        totalPages={data.totalPages}
      />
      {data.items.length === 0 ? (
        <EmptyList
          description="Create an agent to join your meetings. Each agent will follow your instructions and can interact with participants during the call."
          title="Create your first agent"
        />
      ) : null}
    </div>
  );
}
