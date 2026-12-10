import type { ReactNode } from "react";
import { AgentsWebMCPTools } from "@/modules/agents/ui/components/agents-webmcp-tools";

export default function AgentsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AgentsWebMCPTools />
      {children}
    </>
  );
}
