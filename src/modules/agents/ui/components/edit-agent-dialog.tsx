"use client";

import { useCallback } from "react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { AgentForm } from "@/modules/agents/ui/components/agent-form";
import type { AgentType } from "@/modules/agents/types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialValues: AgentType;
};

export function EditAgentDialog(props: Props) {
  const handleClose = useCallback(
    () => props.onOpenChange(false),
    [props.onOpenChange]
  );

  return (
    <ResponsiveDialog
      description="Edit your agent's name and instructions. Its avatar updates as you type."
      onOpenChange={props.onOpenChange}
      open={props.open}
      title="Edit agent"
    >
      <AgentForm
        onCancel={handleClose}
        onSuccess={handleClose}
        initialValues={props.initialValues}
      />
    </ResponsiveDialog>
  );
}
