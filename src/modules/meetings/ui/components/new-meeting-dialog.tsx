"use client";

import { useCallback } from "react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { MeetingForm } from "@/modules/meetings/ui/components/meeting-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function NewMeetingDialog(props: Props) {
  const handleClose = useCallback(
    () => props.onOpenChange(false),
    [props.onOpenChange],
  );

  return (
    <ResponsiveDialog
      description="Start a new one on one conversation with your agent"
      onOpenChange={props.onOpenChange}
      open={props.open}
      title="Create a meeting"
    >
      <MeetingForm onCancel={handleClose} onSuccess={handleClose} />
    </ResponsiveDialog>
  );
}
