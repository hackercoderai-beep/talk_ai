"use client";

import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { EditAgentDialog } from "@/modules/agents/ui/components/edit-agent-dialog";
import { GeneratedAvatar } from "@/components/generated-avatar";
import { toast } from "@/components/ui/toast";
import { useConfirm } from "@/hooks/use-confirm";
import { handleTRPCError } from "@/lib/utils";
import {
  AGENT_DETAIL_GC_TIME,
  AGENT_DETAIL_STALE_TIME,
} from "@/modules/agents/constants";
import { AgentIdViewHeader } from "@/modules/agents/ui/components/agent-id-view-header";
import { useTRPC } from "@/trpc/client";

type Props = {
  agentId: string;
};

/** Render the detail panel for an agent while preserving the query cache and loading state. */
export function AgentDetailQueryView(props: Props) {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: agent } = useSuspenseQuery(
    trpc.agents.getOne.queryOptions(
      { id: props.agentId },
      {
        gcTime: AGENT_DETAIL_GC_TIME,
        staleTime: AGENT_DETAIL_STALE_TIME,
      },
    ),
  );

  const removeAgent = useMutation(
    trpc.agents.remove.mutationOptions({
      onError: (error) => {
        const result = handleTRPCError(error, {
          onDevelopment: console.error,
        });
        toast.add({
          description: result.userMessage,
          title: "Error",
          type: "error",
        });
      },
      onSuccess: async () => {
        await queryClient.invalidateQueries(
          trpc.agents.getMany.queryOptions({}),
        );
        // TODO: Invalidate free tier usage
        router.replace("/dashboard/agents");
      },
    }),
  );

  const [RemoveConfirmationDialog, confirmRemoveAgent] = useConfirm({
    description: `The following action will permanently delete ${agent.meetingCount} meetings.`,
    title: "Are you sure?",
  });

  const handleRemoveAgent = useCallback(async () => {
    const confirmed = await confirmRemoveAgent();

    if (!confirmed) {
      return;
    }

    await removeAgent.mutateAsync({ id: props.agentId });
  }, [confirmRemoveAgent, props.agentId, removeAgent]);

  const [editOpen, setEditOpen] = useState(false);

  return (
    <>
      {RemoveConfirmationDialog}
      <EditAgentDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initialValues={agent}
      />
      <div className="flex flex-1 flex-col gap-y-4 px-4 py-4 md:px-8">
        <AgentIdViewHeader
          agentId={props.agentId}
          agentName={agent.name}
          onDelete={handleRemoveAgent}
          onEdit={() => setEditOpen(true)}
        />
        <div className="rounded-lg border bg-background">
          <div className="col-span-5 flex flex-col gap-y-5 px-4 py-5">
            <div className="flex items-center gap-x-3">
              <GeneratedAvatar
                className="size-10 rounded-full"
                seed={agent.name}
                variant="botttsNeutral"
              />
              <h2 className="font-semibold text-2xl">{agent.name}</h2>
            </div>

            <div className="flex flex-col gap-y-4">
              <p className="font-semibold text-lg">Instructions</p>
              <p className="whitespace-pre-wrap">{agent.instructions}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
