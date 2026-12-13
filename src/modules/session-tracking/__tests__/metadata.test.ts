import { describe, expect, test } from "bun:test";
import { getSessionRequestMetadata } from "../server/metadata";

describe("getSessionRequestMetadata", () => {
  test("extracts trusted Cloudflare location and coarse client details", () => {
    const metadata = getSessionRequestMetadata({
      cf: {
        city: "Berlin",
        country: "DE",
        region: "Berlin",
        timezone: "Europe/Berlin",
      },
      headers: new Headers({
        "cf-connecting-ip": "203.0.113.12",
        referer: "https://example.com/path?token=private",
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0",
      }),
    });

    expect(metadata).toEqual({
      browser: "Edge",
      city: "Berlin",
      country: "DE",
      deviceType: "desktop",
      ipAddress: "203.0.113.12",
      referrerDomain: "example.com",
      region: "Berlin",
      timezone: "Europe/Berlin",
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0",
    });
  });

  test("does not invent location data or retain invalid referrers", () => {
    const metadata = getSessionRequestMetadata({
      headers: new Headers({
        referer: "/relative/path",
        "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
      }),
    });

    expect(metadata).toMatchObject({
      browser: "Other",
      city: null,
      country: null,
      deviceType: "mobile",
      ipAddress: null,
      referrerDomain: null,
      region: null,
      timezone: null,
    });
  });
});