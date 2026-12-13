import { sessionTrackingApp } from "@/modules/session-tracking/server/hono";

export function POST(request: Request) {
  return sessionTrackingApp.fetch(request);
}