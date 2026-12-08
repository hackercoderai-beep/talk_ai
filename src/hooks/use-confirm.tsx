import { type JSX, useCallback, useState } from "react";

import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  title: string;
  description: string;
};

export function useConfirm({
  title,
  description,
}: Props): [JSX.Element, () => Promise<boolean>] {
  const [promise, setPromise] = useState<{
    resolve: (value: boolean) => void;
  } | null>(null);

  const confirm = useCallback(
    (): Promise<boolean> =>
      new Promise<boolean>((resolve) => {
        setPromise({ resolve });
      }),
    []
  );

  const handleClose = useCallback(() => {
    setPromise(null);
  }, []);

  const handleConfirm = useCallback(() => {
    promise?.resolve(true);
    handleClose();
  }, [handleClose, promise]);

  const handleCancel = useCallback(() => {
    promise?.resolve(false);
    handleClose();
  }, [handleClose, promise]);

  function RemoveConfirmationDialog() {
    return (
      <ResponsiveDialog
        description={description}
        onOpenChange={handleCancel}
        open={promise !== null}
        title={title}
      >
        <div className="flex w-full flex-col-reverse items-center justify-end gap-2 pt-4 lg:flex-row">
          <Button
            className="w-full lg:w-auto"
            onClick={handleCancel}
            variant="outline"
          >
            Cancel
          </Button>
          <Button className="w-full lg:w-auto" onClick={handleConfirm}>
            Confirm
          </Button>
        </div>
      </ResponsiveDialog>
    );
  }

  return [RemoveConfirmationDialog(), confirm];
}
