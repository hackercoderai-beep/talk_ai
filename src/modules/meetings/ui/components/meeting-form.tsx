"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  createComboboxItems,
} from "@/components/ui/combobox";
import { handleTRPCError } from "@/lib/utils";
import { meetingsInsertSchema } from "@/modules/meetings/schemas";
import { useTRPC } from "@/trpc/client";

type Props = {
  onCancel: () => void;
  onSuccess: () => void;
};

function selectSubmitButtonState(state: {
  canSubmit: boolean;
  isSubmitting: boolean;
}) {
  return [state.canSubmit, state.isSubmitting] as const;
}

export function MeetingForm({ onCancel, onSuccess }: Props) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const agentsQuery = useQuery(trpc.agents.getMany.queryOptions({}));
  const [agentInputValue, setAgentInputValue] = useState("");
  const agentItems = useMemo(
    () =>
      createComboboxItems(agentsQuery.data?.items ?? [], {
        getValue: (agent) => agent.id,
        getLabel: (agent) => agent.name,
      }),
    [agentsQuery.data?.items]
  );
  const createMeeting = useMutation(
    trpc.meetings.create.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(
          trpc.meetings.getMany.queryOptions({})
        );
        onSuccess();
      },
    })
  );

  const form = useForm({
    defaultValues: {
      agentId: "",
      name: "",
    },
    onSubmit: async ({ value }) => {
      await createMeeting.mutateAsync(value);
    },
    validators: {
      onSubmit: meetingsInsertSchema,
    },
  });

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      event.stopPropagation();
      await form.handleSubmit();
    },
    [form]
  );

  return (
    <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
      <form.Field name="name">
        {(field) => (
          <Field data-invalid={field.state.meta.errors.length > 0}>
            <FieldLabel htmlFor={field.name}>Meeting name</FieldLabel>
            <Input
              aria-invalid={field.state.meta.errors.length > 0}
              autoComplete="off"
              id={field.name}
              name={field.name}
              onBlur={field.handleBlur}
              // biome-ignore lint/performance/noJsxPropsBind: This adapts the input event to the field's value.
              onChange={(event) => field.handleChange(event.target.value)}
              placeholder="e.g. Weekly product sync"
              value={field.state.value}
            />
            <FieldDescription>
              Give this conversation a name you will recognize later.
            </FieldDescription>
            {!field.state.meta.isValid && (
              <FieldError role="alert">
                {field.state.meta.errors
                  .map((error) =>
                    typeof error === "string" ? error : error?.message
                  )
                  .filter((message): message is string => Boolean(message))
                  .join(", ")}
              </FieldError>
            )}
          </Field>
        )}
      </form.Field>

      <form.Field name="agentId">
        {(field) => (
          <Field data-invalid={field.state.meta.errors.length > 0}>
            <FieldLabel htmlFor={field.name}>Agent</FieldLabel>
            <Combobox
              items={agentItems}
              inputValue={agentInputValue}
              value={field.state.value || null}
              // biome-ignore lint/performance/noJsxPropsBind: This adapts the select event to the field's value.
                onValueChange={(value) => {
                field.handleChange(value ?? "");
                setAgentInputValue(
                  agentsQuery.data?.items.find((agent) => agent.id === value)
                    ?.name ?? ""
                );
              }}
              onInputValueChange={(value, eventDetails) => {
                if (!eventDetails.isItemPress) {
                  setAgentInputValue(value);
                }
              }}
            >
              <ComboboxInput
                aria-invalid={field.state.meta.errors.length > 0}
                id={field.name}
                name={field.name}
                onBlur={field.handleBlur}
                placeholder="Select an agent"
                showTrigger
                className="w-full"
              />
              <ComboboxContent>
                <ComboboxList>
                  {(agent) => (
                    <ComboboxItem key={agent.id} value={agent.id}>
                      {agent.name}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
            <FieldDescription>
              Choose which agent will participate in this meeting.
            </FieldDescription>
            {!field.state.meta.isValid && (
              <FieldError role="alert">
                {field.state.meta.errors
                  .map((error) =>
                    typeof error === "string" ? error : error?.message
                  )
                  .filter((message): message is string => Boolean(message))
                  .join(", ")}
              </FieldError>
            )}
          </Field>
        )}
      </form.Field>

      {agentsQuery.isError ? (
        <p className="text-destructive text-sm" role="alert">
          {handleTRPCError(agentsQuery.error).userMessage}
        </p>
      ) : null}
      {createMeeting.error ? (
        <p className="text-destructive text-sm" role="alert">
          {handleTRPCError(createMeeting.error).userMessage}
        </p>
      ) : null}

      <form.Subscribe selector={selectSubmitButtonState}>
        {([canSubmit, isSubmitting]) => {
          const isPending = createMeeting.isPending || isSubmitting;
          const noAgents = agentsQuery.data?.items.length === 0;

          return (
            <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
              <Button
                disabled={isPending}
                onClick={onCancel}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                disabled={
                  !canSubmit ||
                  isPending ||
                  agentsQuery.isError ||
                  agentsQuery.isLoading ||
                  noAgents
                }
                type="submit"
              >
                {isPending ? "Creating meeting..." : "Create meeting"}
              </Button>
            </div>
          );
        }}
      </form.Subscribe>
    </form>
  );
}
