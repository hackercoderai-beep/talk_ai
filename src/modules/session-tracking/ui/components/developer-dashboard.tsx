"use client";

import type { inferRouterOutputs } from "@trpc/server";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  createConfirm,
} from "@ui-sdk/react/alert-dialog";
import { Button, type ButtonActionDetails } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input, InputGroup } from "@ui-sdk/react/input";
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@ui-sdk/react/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import {
  ActivityIcon,
  BanIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  Globe2Icon,
  MapPinIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { useCallback, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SessionTrackingTrigger } from "@/modules/session-tracking/schemas";
import type { AppRouter } from "@/trpc/routers/_app";

type DeveloperActivityPage =
  inferRouterOutputs<AppRouter>["sessionTracking"]["getAll"];

type Props = {
  currentSessionId: string;
  data: DeveloperActivityPage;
  filters: {
    country: string;
    page: number;
    search: string;
    trigger: string;
  };
  isRevoking: boolean;
  isUpdatingItems: boolean;
  onCopy: (value: string, label: "IP address" | "Session ID") => Promise<void>;
  onCountryChange: (country: string) => void;
  onPageChange: (page: number) => void;
  onRefresh: () => Promise<unknown>;
  onRevoke: (sessionId: string) => Promise<void>;
  onSearchChange: (search: string) => void;
  onTriggerChange: (trigger: "all" | SessionTrackingTrigger) => void;
};

const triggerOptions: {
  label: string;
  value: "all" | SessionTrackingTrigger;
}[] = [
  { label: "All events", value: "all" },
  { label: "Sign in", value: "sign_in" },
  { label: "Sign up", value: "sign_up" },
  { label: "OAuth callback", value: "oauth_callback" },
  { label: "Capture route", value: "capture_route" },
] as const;

export function DeveloperDashboard({
  currentSessionId,
  data,
  filters,
  isRevoking,
  isUpdatingItems,
  onCopy,
  onCountryChange,
  onPageChange,
  onRefresh,
  onRevoke,
  onSearchChange,
  onTriggerChange,
}: Props) {
  const [confirmRevoke] = useState(() =>
    createConfirm<{ email: string; sessionId: string }>()
  );
  const handleCountryChange = useCallback(
    (value: string | null) => onCountryChange(value ?? "all"),
    [onCountryChange]
  );
  const handleTriggerChange = useCallback(
    (value: string | null) => {
      if (value === "all" || !value) {
        onTriggerChange("all");
        return;
      }
      const trigger = triggerOptions.find((option) => option.value === value);
      onTriggerChange(trigger?.value ?? "all");
    },
    [onTriggerChange]
  );
  const handleRevoke = useCallback(
    async (
      sessionId: string,
      email: string,
      source: ButtonActionDetails["source"]
    ) => {
      if (source === "agent" || (await confirmRevoke({ email, sessionId }))) {
        await onRevoke(sessionId);
      }
    },
    [confirmRevoke, onRevoke]
  );
  const countryOptions = [
    { label: "All countries", value: "all" },
    ...data.countries.map((country) => ({
      label: country,
      value: country,
    })),
  ];

  return (
    <div className="flex-1 p-4 sm:p-5">
      <div className="mx-auto max-w-screen-2xl space-y-4">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h1 className="font-semibold text-2xl tracking-tight">
              Session activity
            </h1>
            <p className="text-muted-foreground text-sm">
              Review sign-in sessions, client details, and access locations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:justify-end">
            <Badge
              className="h-8 gap-2 px-3 text-muted-foreground text-xs"
              variant="outline"
            >
              <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
              Developer access
            </Badge>
            <Button
              className={buttonVariants({
                className: "h-8 px-3",
                variant: "outline",
              })}
              onClick={onRefresh}
              pendingAnnouncement="Refreshing session data"
            >
              <RefreshCwIcon aria-hidden="true" className="size-4" />
              Refresh data
            </Button>
          </div>
        </header>

        <section
          aria-label="Session data overview"
          className="grid gap-2 sm:grid-cols-3"
        >
          <OverviewCard
            icon={<ActivityIcon aria-hidden="true" />}
            label="Total sessions"
            supportingText="Recorded authentication sessions"
            value={data.overview.sessions}
          />
          <OverviewCard
            icon={<UsersIcon aria-hidden="true" />}
            label="Unique users"
            supportingText="Accounts with captured activity"
            value={data.overview.users}
          />
          <OverviewCard
            icon={<Globe2Icon aria-hidden="true" />}
            label="Countries reached"
            supportingText="Distinct locations in session data"
            value={data.overview.countries}
          />
        </section>

        <Card>
          <CardHeader className="flex flex-col justify-between gap-2 border-b px-4 py-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="font-semibold text-base">
                Session records
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                Search and inspect collected authentication activity.
              </CardDescription>
            </div>
            <Badge className="w-fit px-2.5 font-mono text-xs" variant="outline">
              {data.total.toLocaleString()}{" "}
              {data.total === 1 ? "record" : "records"}
            </Badge>
            {isUpdatingItems ? (
              <span
                aria-live="polite"
                className="inline-flex items-center gap-2 text-muted-foreground text-xs"
              >
                <RefreshCwIcon
                  aria-hidden="true"
                  className="size-3 animate-spin"
                />
                Updating results
              </span>
            ) : null}
          </CardHeader>
          <CardContent className="gap-0 px-0 py-0">
            <div className="grid gap-2 border-b px-4 py-3 md:grid-cols-[minmax(16rem,1fr)_12rem_12rem]">
              <Field className="flex flex-col gap-1.5">
                <FieldLabel className="font-medium text-muted-foreground text-xs">
                  Search session data
                </FieldLabel>
                <InputGroup className="relative flex h-9 items-center overflow-hidden rounded-md border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring">
                  <SearchIcon
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
                  />
                  <Input
                    className="h-full w-full border-0 bg-transparent py-2 pr-3 pl-10 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-0"
                    onValueChange={onSearchChange}
                    placeholder="Email, IP, location, session ID…"
                    type="search"
                    value={filters.search}
                  />
                </InputGroup>
              </Field>

              <Field className="flex flex-col gap-1.5">
                <FieldLabel className="font-medium text-muted-foreground text-xs">
                  Country
                </FieldLabel>
                <Select
                  items={countryOptions}
                  onValueChange={handleCountryChange}
                  value={filters.country}
                >
                  <SelectTrigger className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-foreground text-sm shadow-xs outline-none transition-colors hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring data-[open]:border-ring">
                    <SelectValue />
                    <ChevronDownIcon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                  </SelectTrigger>
                  <SelectContent className="z-50 max-h-72 min-w-48 overflow-y-auto rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-xl">
                    {countryOptions.map((option) => (
                      <SelectItem
                        className="flex min-h-9 cursor-default select-none items-center rounded-md px-2.5 text-sm outline-none data-[highlighted]:bg-accent data-[selected]:font-medium"
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field className="flex flex-col gap-1.5">
                <FieldLabel className="font-medium text-muted-foreground text-xs">
                  Auth event
                </FieldLabel>
                <Select
                  items={triggerOptions}
                  onValueChange={handleTriggerChange}
                  value={filters.trigger}
                >
                  <SelectTrigger className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-foreground text-sm shadow-xs outline-none transition-colors hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring data-[open]:border-ring">
                    <SelectValue />
                    <ChevronDownIcon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                  </SelectTrigger>
                  <SelectContent className="z-50 max-h-72 min-w-48 overflow-y-auto rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-xl">
                    {triggerOptions.map((option) => (
                      <SelectItem
                        className="flex min-h-9 cursor-default select-none items-center rounded-md px-2.5 text-sm outline-none data-[highlighted]:bg-accent data-[selected]:font-medium"
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div
              aria-busy={isUpdatingItems}
              className={
                isUpdatingItems
                  ? "overflow-hidden opacity-60 transition-opacity"
                  : "overflow-hidden transition-opacity"
              }
            >
              <Table className="min-w-[1240px]">
                <TableHeader>
                  <TableRow className="border-border/60 bg-muted/15 hover:bg-muted/15">
                    <TableHead className="h-10 px-4 text-muted-foreground text-xs">
                      Account
                    </TableHead>
                    <TableHead className="h-10 px-4 text-muted-foreground text-xs">
                      Location
                    </TableHead>
                    <TableHead className="h-10 px-4 text-muted-foreground text-xs">
                      Client
                    </TableHead>
                    <TableHead className="h-10 px-4 text-muted-foreground text-xs">
                      IP address
                    </TableHead>
                    <TableHead className="h-10 px-4 text-muted-foreground text-xs">
                      Referrer
                    </TableHead>
                    <TableHead className="h-10 px-4 text-muted-foreground text-xs">
                      Event
                    </TableHead>
                    <TableHead className="h-10 px-4 text-muted-foreground text-xs">
                      Session
                    </TableHead>
                    <TableHead className="h-10 w-24 px-3 text-right text-muted-foreground text-xs">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.length > 0 ? (
                    data.items.map((item) => (
                      <TableRow
                        className="border-border/50 transition-colors hover:bg-muted/20"
                        key={item.sessionId}
                      >
                        <TableCell className="px-4 py-2">
                          <div className="flex min-w-52 items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/20 bg-primary/10 font-mono font-semibold text-primary text-xs"
                            >
                              {getInitials(item.name)}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-medium text-foreground">
                                {item.name}
                              </div>
                              <div className="truncate text-muted-foreground text-xs">
                                {item.email}
                              </div>
                              <div
                                className="truncate font-mono text-[10px] text-muted-foreground/80"
                                title={item.userId}
                              >
                                ID {item.userId}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-2">
                          <div className="flex min-w-40 items-start gap-2">
                            <MapPinIcon
                              aria-hidden="true"
                              className="mt-0.5 size-3.5 shrink-0 text-primary"
                            />
                            <div>
                              <div className="font-medium text-foreground">
                                {formatLocation(item)}
                              </div>
                              <div className="text-muted-foreground text-xs">
                                {item.timezone ?? "Timezone unavailable"}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-64 px-4 py-2">
                          <div className="font-medium text-foreground">
                            {item.browser ?? "Unknown browser"}
                            <span className="px-1 text-muted-foreground">
                              ·
                            </span>
                            {item.deviceType ?? "Unknown device"}
                          </div>
                          <div
                            className="mt-1 max-w-56 truncate font-mono text-[10px] text-muted-foreground"
                            title={item.userAgent ?? undefined}
                          >
                            {item.userAgent ?? "User agent unavailable"}
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-2">
                          <div className="flex items-center gap-1">
                            <span className="inline-flex whitespace-nowrap rounded-md border border-border bg-muted/40 px-1.5 py-1 font-mono text-muted-foreground text-xs">
                              {item.ipAddress ?? "Unavailable"}
                            </span>
                            <CopyAction
                              label="IP address"
                              onCopy={onCopy}
                              sessionId={item.sessionId}
                              value={item.ipAddress}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-2">
                          <span className="block max-w-36 truncate text-muted-foreground text-sm">
                            {item.referrerDomain ?? "Direct"}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-2">
                          <Badge
                            className="border-primary/30 bg-primary/10 text-foreground"
                            variant="outline"
                          >
                            {formatTrigger(item.trigger)}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-2">
                          <div className="flex items-center gap-1">
                            <div
                              className="max-w-48 break-all font-mono text-[11px] text-foreground/80"
                              title={item.sessionId}
                            >
                              {item.sessionId}
                            </div>
                            <CopyAction
                              label="Session ID"
                              onCopy={onCopy}
                              sessionId={item.sessionId}
                              value={item.sessionId}
                            />
                          </div>
                          <div className="mt-0.5 whitespace-nowrap text-[10px] text-muted-foreground">
                            {formatDate(item.capturedAt)}
                          </div>
                          <div className="whitespace-nowrap text-[10px] text-muted-foreground">
                            Seen {formatDate(item.lastSeenAt)}
                          </div>
                        </TableCell>
                        <TableCell className="px-3 py-2 text-right">
                          <RevokeAction
                            disabled={
                              isRevoking || item.sessionId === currentSessionId
                            }
                            email={item.email}
                            handleRevoke={handleRevoke}
                            isCurrentSession={
                              item.sessionId === currentSessionId
                            }
                            sessionId={item.sessionId}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell className="h-44 px-4 text-center" colSpan={8}>
                        <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-muted-foreground">
                          <SearchIcon
                            aria-hidden="true"
                            className="size-5 opacity-60"
                          />
                          <span className="font-medium text-foreground">
                            No matching sessions
                          </span>
                          <span className="text-xs">
                            Try another search or clear one of the filters.
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-border/60 border-t px-5 py-4 sm:flex-row">
              <p className="text-muted-foreground text-xs">
                Page{" "}
                <span className="font-mono text-foreground">
                  {filters.page}
                </span>{" "}
                of{" "}
                <span className="font-mono text-foreground">
                  {Math.max(data.totalPages, 1)}
                </span>
              </p>
              <Pagination
                aria-label="Session pages"
                onPageChange={onPageChange}
                page={filters.page}
                pageCount={Math.max(data.totalPages, 1)}
              >
                <PaginationList className="gap-1">
                  {({ items }) => (
                    <>
                      <PaginationItem>
                        <PaginationPrevious className="flex h-8 items-center gap-1 rounded-md border border-muted-foreground/60 px-2.5 text-muted-foreground text-xs transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[disabled]:opacity-40">
                          <ChevronLeftIcon
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          Previous
                        </PaginationPrevious>
                      </PaginationItem>
                      {items.map((item) => (
                        <PaginationItem key={item}>
                          {typeof item === "number" ? (
                            <PaginationLink
                              className="flex h-8 min-w-8 items-center justify-center rounded-md border border-transparent px-2 font-mono text-muted-foreground text-xs transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[current]:border-primary data-[current]:bg-primary/10 data-[current]:font-semibold data-[current]:text-foreground"
                              page={item}
                            />
                          ) : (
                            <PaginationEllipsis className="flex h-8 w-8 items-center justify-center text-muted-foreground" />
                          )}
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext className="flex h-8 items-center gap-1 rounded-md border border-muted-foreground/60 px-2.5 text-muted-foreground text-xs transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[disabled]:opacity-40">
                          Next
                          <ChevronRightIcon
                            aria-hidden="true"
                            className="size-3.5"
                          />
                        </PaginationNext>
                      </PaginationItem>
                    </>
                  )}
                </PaginationList>
              </Pagination>
            </div>
          </CardContent>
        </Card>
      </div>
      <AlertDialog controller={confirmRevoke.controller}>
        <AlertDialogBackdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] transition-opacity data-[closed]:opacity-0 data-[open]:opacity-100" />
        <AlertDialogContent<{
          email: string;
          sessionId: string;
        }> className="fixed top-1/2 left-1/2 z-50 grid w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border bg-background p-5 text-foreground shadow-lg outline-none">
          {(state) => (
            <>
              <div className="space-y-1.5">
                <AlertDialogTitle className="font-semibold text-lg tracking-tight">
                  Revoke this session?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-muted-foreground text-sm">
                  Sign out {state.payload?.email} and permanently remove this
                  session&apos;s activity record.
                </AlertDialogDescription>
              </div>
              <div className="flex justify-end gap-2">
                <AlertDialogClose
                  className={buttonVariants({
                    size: "sm",
                    variant: "outline",
                  })}
                >
                  Cancel
                </AlertDialogClose>
                <AlertDialogClose
                  className={buttonVariants({
                    size: "sm",
                    variant: "destructive",
                  })}
                  data-agent-confirm={`Revokes session ${state.payload?.sessionId ?? ""} and removes its activity record`}
                  value="confirm"
                >
                  Revoke session
                </AlertDialogClose>
              </div>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CopyAction({
  label,
  onCopy,
  sessionId,
  value,
}: {
  label: "IP address" | "Session ID";
  onCopy: Props["onCopy"];
  sessionId: string;
  value: string | null;
}) {
  const handleClick = useCallback(async () => {
    if (value) {
      await onCopy(value, label);
    }
  }, [label, onCopy, value]);

  return (
    <Button
      aria-label={
        label === "Session ID"
          ? `Copy session ID ${sessionId}`
          : `Copy IP address for session ${sessionId}`
      }
      className={buttonVariants({
        className: "size-7 text-muted-foreground",
        size: "icon-xs",
        variant: "ghost",
      })}
      disabled={!value}
      onClick={handleClick}
      title={
        value ? `Copy ${label.toLowerCase()}` : "No IP address was recorded"
      }
    >
      <CopyIcon aria-hidden="true" />
    </Button>
  );
}

function RevokeAction({
  disabled,
  email,
  handleRevoke,
  isCurrentSession,
  sessionId,
}: {
  disabled: boolean;
  email: string;
  handleRevoke: (
    sessionId: string,
    email: string,
    source: ButtonActionDetails["source"]
  ) => Promise<void>;
  isCurrentSession: boolean;
  sessionId: string;
}) {
  const handleClick = useCallback(
    (_event: MouseEvent<HTMLElement>, details: ButtonActionDetails) =>
      handleRevoke(sessionId, email, details.source),
    [email, handleRevoke, sessionId]
  );

  return (
    <Button
      aria-label={
        isCurrentSession
          ? `Current session ${sessionId} cannot be revoked`
          : `Revoke session ${sessionId}`
      }
      className={buttonVariants({
        className: "size-7 text-destructive",
        size: "icon-xs",
        variant: "ghost",
      })}
      data-agent-confirm={`Revokes session ${sessionId} and removes its activity record`}
      disabled={disabled}
      onClick={handleClick}
      title={
        isCurrentSession
          ? "Your current session cannot be revoked here"
          : "Revoke session"
      }
    >
      <BanIcon aria-hidden="true" />
    </Button>
  );
}

function OverviewCard({
  icon,
  label,
  supportingText,
  value,
}: {
  icon: ReactNode;
  label: string;
  supportingText: string;
  value: number;
}) {
  return (
    <Card className="border border-border/60 bg-card/70 shadow-none transition-colors hover:bg-card">
      <CardHeader className="flex-row items-center justify-between pb-0">
        <CardDescription className="font-medium text-[11px] text-muted-foreground uppercase tracking-[0.15em]">
          {label}
        </CardDescription>
        <span className="flex size-8 items-center justify-center rounded-md border border-border/60 bg-background/70 text-primary">
          {icon}
        </span>
      </CardHeader>
      <CardContent className="gap-1">
        <CardTitle className="font-mono font-semibold text-2xl text-foreground tabular-nums tracking-tight">
          {value.toLocaleString()}
        </CardTitle>
        <p className="text-muted-foreground text-xs">{supportingText}</p>
      </CardContent>
    </Card>
  );
}

function getInitials(name: string) {
  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatLocation(item: DeveloperActivityPage["items"][number]) {
  return (
    [item.city, item.region, item.country].filter(Boolean).join(", ") ||
    "Location unavailable"
  );
}

function formatTrigger(trigger: string) {
  switch (trigger) {
    case "sign_in":
      return "Sign in";
    case "sign_up":
      return "Sign up";
    case "oauth_callback":
      return "OAuth callback";
    default:
      return "Capture route";
  }
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}