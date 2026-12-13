import { fireEvent, render, screen } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { useCallback, useState } from "react";
import { expect, test, vi } from "vitest";
import { DeveloperDashboard } from "./developer-dashboard";

let allowRevoke = false;
const agent = createAgent({
  allow: (step) => !step.confirm || allowRevoke,
});

test("an agent can find and use each session dashboard control", async () => {
  const callbacks = {
    onCopy: vi
      .fn<
        (value: string, label: "IP address" | "Session ID") => Promise<void>
      >()
      .mockResolvedValue(undefined),
    onCountryChange: vi.fn<(country: string) => void>(),
    onPageChange: vi.fn<(page: number) => void>(),
    onRefresh: vi.fn<() => Promise<unknown>>().mockResolvedValue(undefined),
    onRevoke: vi
      .fn<(sessionId: string) => Promise<void>>()
      .mockResolvedValue(undefined),
    onSearchChange: vi.fn<(search: string) => void>(),
    onTriggerChange:
      vi.fn<
        (
          trigger:
            | "all"
            | "sign_in"
            | "sign_up"
            | "oauth_callback"
            | "capture_route"
        ) => void
      >(),
  };

  const { rerender } = render(<DashboardHarness callbacks={callbacks} />);

  const components = agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== "more");
  for (const entry of components) {
    expect(
      entry.label,
      `${entry.component} ${entry.ref} has no name`
    ).toBeTruthy();
  }

  const labels = components.map((entry) => entry.label);
  for (const label of [
    "Search session data",
    "Country",
    "Auth event",
    "Session pages",
    "Refresh data",
  ]) {
    expect(labels, `${label} is missing from the snapshot`).toContain(label);
  }

  const country = components
    .find((entry) => entry.label === "Country")
    ?.items?.find((item) => item.value !== "all");
  const event = components
    .find((entry) => entry.label === "Auth event")
    ?.items?.find((item) => item.value !== "all");
  expect(country).toBeDefined();
  expect(event).toBeDefined();

  expect(labels).toContain("Copy session ID session-1");
  expect(labels).toContain("Copy IP address for session session-1");
  expect(labels).toContain("Revoke session session-1");
  expect(
    components.find((entry) => entry.label === "Revoke session session-1")
      ?.confirm
  ).toContain("Revokes session session-1");
  expect(
    screen
      .getByRole("button", {
        name: "Current session session-current cannot be revoked",
      })
      .hasAttribute("disabled")
  ).toBe(true);
  expect(
    screen
      .getByRole("button", {
        name: "Copy IP address for session session-current",
      })
      .hasAttribute("disabled")
  ).toBe(true);

  const result = await agent.act({
    steps: [
      { action: "setValue", args: ["Berlin"], ref: "Search session data" },
      {
        action: "setValue",
        args: [country?.value],
        ref: "Country",
      },
      {
        action: "setValue",
        args: [event?.value],
        ref: "Auth event",
      },
      { action: "setPage", args: [2], ref: "Session pages" },
      { action: "press", ref: "Refresh data" },
      { action: "press", ref: "Copy session ID session-1" },
      {
        action: "press",
        ref: "Copy IP address for session session-1",
      },
    ],
  });

  expect(result.ok, result.error?.message).toBe(true);
  expect(callbacks.onSearchChange).toHaveBeenCalledWith("Berlin");
  expect(callbacks.onCountryChange).toHaveBeenCalledWith(country?.value);
  expect(callbacks.onTriggerChange).toHaveBeenCalledWith(event?.value);
  expect(callbacks.onPageChange).toHaveBeenCalledWith(2);
  expect(callbacks.onRefresh).toHaveBeenCalledTimes(1);
  expect(callbacks.onCopy).toHaveBeenNthCalledWith(
    1,
    "session-1",
    "Session ID"
  );
  expect(callbacks.onCopy).toHaveBeenNthCalledWith(
    2,
    "203.0.113.1",
    "IP address"
  );
  expect(
    screen.getByLabelText<HTMLInputElement>("Search session data").value
  ).toBe("Berlin");

  rerender(<DashboardHarness callbacks={callbacks} updating />);
  expect(
    screen.getByRole("table").closest("[aria-busy]")?.getAttribute("aria-busy")
  ).toBe("true");
  expect(
    screen.getByRole("heading", { name: "Session activity" })
  ).toBeTruthy();
  expect(screen.getByText("60", { exact: true })).toBeTruthy();
  expect(screen.getByText("session-1")).toBeTruthy();

  const deniedRevoke = await agent.act({
    steps: [{ action: "press", ref: "Revoke session session-1" }],
  });
  expect(deniedRevoke.ok).toBe(false);
  expect(callbacks.onRevoke).not.toHaveBeenCalled();

  allowRevoke = true;
  const agentRevoke = await agent.act({
    steps: [{ action: "press", ref: "Revoke session session-1" }],
  });
  expect(agentRevoke.ok, agentRevoke.error?.message).toBe(true);
  expect(callbacks.onRevoke).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Revoke this session?")).toBeNull();

  fireEvent.click(
    screen.getByRole("button", { name: "Revoke session session-1" })
  );
  expect(await screen.findByText("Revoke this session?")).toBeTruthy();
  const alertDialog = agent
    .snapshot()
    .find((entry) => entry.label === "Revoke this session?");
  expect(alertDialog?.buttons).toContain("Revoke session");

  allowRevoke = false;
  const deniedDialogRevoke = await agent.act({
    steps: [
      {
        action: "press",
        args: ["Revoke session"],
        ref: "Revoke this session?",
      },
    ],
  });
  expect(deniedDialogRevoke.ok).toBe(false);
  expect(callbacks.onRevoke).toHaveBeenCalledTimes(1);

  allowRevoke = true;
  const confirmedDialogRevoke = await agent.act({
    steps: [
      {
        action: "press",
        args: ["Revoke session"],
        ref: "Revoke this session?",
      },
    ],
  });
  expect(confirmedDialogRevoke.ok, confirmedDialogRevoke.error?.message).toBe(
    true
  );
  expect(callbacks.onRevoke).toHaveBeenNthCalledWith(1, "session-1");
  expect(callbacks.onRevoke).toHaveBeenNthCalledWith(2, "session-1");
});

type DashboardCallbacks = {
  onCopy: (value: string, label: "IP address" | "Session ID") => Promise<void>;
  onCountryChange: (country: string) => void;
  onPageChange: (page: number) => void;
  onRefresh: () => Promise<unknown>;
  onRevoke: (sessionId: string) => Promise<void>;
  onSearchChange: (search: string) => void;
  onTriggerChange: (
    trigger: "all" | "sign_in" | "sign_up" | "oauth_callback" | "capture_route"
  ) => void;
};

function DashboardHarness({
  callbacks,
  updating = false,
}: {
  callbacks: DashboardCallbacks;
  updating?: boolean;
}) {
  const [filters, setFilters] = useState({
    country: "all",
    page: 1,
    search: "",
    trigger: "all",
  });
  const onCountryChange = useCallback(
    (country: string) => {
      callbacks.onCountryChange(country);
      setFilters((current) => ({ ...current, country }));
    },
    [callbacks]
  );
  const onPageChange = useCallback(
    (page: number) => {
      callbacks.onPageChange(page);
      setFilters((current) => ({ ...current, page }));
    },
    [callbacks]
  );
  const onSearchChange = useCallback(
    (search: string) => {
      callbacks.onSearchChange(search);
      setFilters((current) => ({ ...current, search }));
    },
    [callbacks]
  );
  const onTriggerChange = useCallback(
    (
      trigger:
        | "all"
        | "sign_in"
        | "sign_up"
        | "oauth_callback"
        | "capture_route"
    ) => {
      callbacks.onTriggerChange(trigger);
      setFilters((current) => ({ ...current, trigger }));
    },
    [callbacks]
  );

  return (
    <DeveloperDashboard
      currentSessionId="session-current"
      data={{
        countries: ["DE"],
        items: [
          {
            browser: "Firefox",
            capturedAt: new Date("2026-01-01T10:00:00Z"),
            city: "Berlin",
            country: "DE",
            deviceType: "desktop",
            email: "developer@example.com",
            ipAddress: "203.0.113.1",
            lastSeenAt: new Date("2026-01-01T10:10:00Z"),
            name: "Developer",
            referrerDomain: "example.com",
            region: "Berlin",
            sessionId: "session-1",
            timezone: "Europe/Berlin",
            trigger: "sign_in",
            userAgent: "Mozilla/5.0",
            userId: "user-1",
          },
          {
            browser: "Chrome",
            capturedAt: new Date("2026-01-02T10:00:00Z"),
            city: "Paris",
            country: "FR",
            deviceType: "desktop",
            email: "developer@example.com",
            ipAddress: null,
            lastSeenAt: new Date("2026-01-02T10:10:00Z"),
            name: "Developer",
            referrerDomain: null,
            region: "Île-de-France",
            sessionId: "session-current",
            timezone: "Europe/Paris",
            trigger: "sign_in",
            userAgent: "Mozilla/5.0",
            userId: "user-1",
          },
        ],
        overview: { countries: 2, sessions: 60, users: 12 },
        page: 1,
        pageSize: 25,
        total: 60,
        totalPages: 3,
      }}
      filters={filters}
      isRevoking={false}
      isUpdatingItems={updating}
      onCopy={callbacks.onCopy}
      onCountryChange={onCountryChange}
      onPageChange={onPageChange}
      onRefresh={callbacks.onRefresh}
      onRevoke={callbacks.onRevoke}
      onSearchChange={onSearchChange}
      onTriggerChange={onTriggerChange}
    />
  );
}