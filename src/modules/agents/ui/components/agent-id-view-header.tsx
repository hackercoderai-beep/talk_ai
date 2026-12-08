import Link from "next/link";
import { type ComponentProps, useCallback } from "react";
import { MoreVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { AGENTS_PAGE_PATH } from "@/constants";

type Props = {
  agentId: string;
  agentName: string;
  onEdit?: () => void;
  onDelete?: () => void;
};

/** Render the breadcrumb header for a single agent without any dead action menu items. */
export function AgentIdViewHeader(props: Props) {
  const renderAgentsLink = useCallback(
    (linkProps: ComponentProps<"a">) => (
      <Link href={AGENTS_PAGE_PATH} {...linkProps}>
        My Agents
      </Link>
    ),
    [],
  );

  return (
    <div className="flex items-center justify-between">
      <Breadcrumb>
        <BreadcrumbList className="flex items-center gap-x-2">
          <BreadcrumbItem>
            <BreadcrumbLink
              className="font-medium text-xl"
              render={renderAgentsLink}
            />
          </BreadcrumbItem>
          <BreadcrumbSeparator className="size-xl font-medium" />
          <BreadcrumbItem>
            <span className="font-medium text-xl">{props.agentName}</span>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      {(props.onEdit || props.onDelete) && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                aria-label="Agent actions"
              />
            }
          >
            <MoreVerticalIcon className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {props.onEdit && (
              <>
                <DropdownMenuItem
                  onClick={props.onEdit}
                  className="cursor-pointer"
                >
                  <PencilIcon className="mr-2 h-4 w-4" />
                  <span>Edit agent</span>
                </DropdownMenuItem>
                {props.onDelete && <DropdownMenuSeparator />}
              </>
            )}
            {props.onDelete && (
              <DropdownMenuItem
                onClick={props.onDelete}
                variant="destructive"
                className="cursor-pointer"
              >
                <Trash2Icon className="mr-2 h-4 w-4" />
                <span>Delete agent</span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
