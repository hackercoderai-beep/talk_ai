import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { account, session, user, verification } from "@/db/schema";
import { db } from "@/lib/db";
import {
  getCloudflareLocation,
  getSessionRequestMetadata,
} from "@/modules/session-tracking/server/metadata";
import { captureSessionActivity } from "@/modules/session-tracking/server/service";

function getRequiredSocialProviderCredentials(
  provider: string,
  clientIdName: string,
  clientId: string | undefined,
  clientSecretName: string,
  clientSecret: string | undefined
) {
  if (!(clientId && clientSecret)) {
    const missingCredentials = [
      !clientId && clientIdName,
      !clientSecret && clientSecretName,
    ].filter(Boolean);
    throw new Error(
      `Missing required ${provider} OAuth credentials: ${missingCredentials.join(", ")}`
    );
  }

  return { clientId, clientSecret };
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { account, session, user, verification },
  }),
  emailAndPassword: {
    enabled: true,
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      const { newSession } = ctx.context;
      const trigger = getSessionTrackingTrigger(ctx.path);

      if (!(newSession && trigger)) {
        return;
      }

      try {
        await captureSessionActivity({
          metadata: getSessionRequestMetadata({
            cf: getCloudflareLocation(ctx.request),
            headers: ctx.request?.headers ?? ctx.headers ?? new Headers(),
          }),
          sessionId: newSession.session.id,
          trigger,
          userId: newSession.user.id,
        });
      } catch (error) {
        console.error("Failed to record auth session activity", {
          error,
          sessionId: newSession.session.id,
        });
      }
    }),
  },
  plugins: [nextCookies()], // make sure this is the last plugin in the array
  socialProviders: {
    github: {
      ...getRequiredSocialProviderCredentials(
        "GitHub",
        "GITHUB_CLIENT_ID",
        process.env.GITHUB_CLIENT_ID,
        "GITHUB_CLIENT_SECRET",
        process.env.GITHUB_CLIENT_SECRET
      ),
    },
    google: {
      ...getRequiredSocialProviderCredentials(
        "Google",
        "GOOGLE_CLIENT_ID",
        process.env.GOOGLE_CLIENT_ID,
        "GOOGLE_CLIENT_SECRET",
        process.env.GOOGLE_CLIENT_SECRET
      ),
    },
  },
});

function getSessionTrackingTrigger(
  path: string
): "oauth_callback" | "sign_in" | "sign_up" | undefined {
  if (path.startsWith("/sign-up/")) {
    return "sign_up";
  }
  if (path.startsWith("/sign-in/")) {
    return "sign_in";
  }
  if (path.startsWith("/callback/")) {
    return "oauth_callback";
  }
  return undefined;
}