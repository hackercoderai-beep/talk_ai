import { Hono } from "hono";
import { auth } from "@/lib/auth";
import { getCloudflareLocation, getSessionRequestMetadata } from "./metadata";
import { captureSessionActivity } from "./service";

export const sessionTrackingApp = new Hono().post(
  "/api/session-tracking/capture",
  async (context) => {
    const request = context.req.raw;
    const authSession = await auth.api.getSession({
      headers: request.headers,
    });

    if (!authSession) {
      return context.json({ error: "Unauthorized" }, 401);
    }

    await captureSessionActivity({
      metadata: getSessionRequestMetadata({
        cf: getCloudflareLocation(request),
        headers: request.headers,
      }),
      sessionId: authSession.session.id,
      trigger: "capture_route",
      userId: authSession.user.id,
    });

    return context.body(null, 204);
  }
);