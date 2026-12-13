import type { ReactNode } from "react";
import { DashboardLayout as DashboardShell } from "@/modules/dashboard/ui/dashboard-layout";

type Props = {
  children: ReactNode;
};

export default function DashboardLayout({ children }: Props) {
  return <DashboardShell>{children}</DashboardShell>;
}