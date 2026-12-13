export type CloudflareLocation = {
  city?: string | null;
  country?: string | null;
  region?: string | null;
  timezone?: string | null;
};

export function getCloudflareLocation(
  request: Request | undefined
): CloudflareLocation | undefined {
  return request
    ? (request as Request & { cf?: CloudflareLocation }).cf
    : undefined;
}

export type RequestMetadataSource = {
  cf?: CloudflareLocation;
  headers: Headers;
};

export type SessionRequestMetadata = {
  browser: string | null;
  city: string | null;
  country: string | null;
  deviceType: string | null;
  ipAddress: string | null;
  referrerDomain: string | null;
  region: string | null;
  timezone: string | null;
  userAgent: string | null;
};

const EDGE_BROWSER = /Edg\//;
const OPERA_BROWSER = /OPR\//;
const FIREFOX_BROWSER = /Firefox\//;
const CHROME_BROWSER = /Chrome\//;
const SAFARI_BROWSER = /Safari\//;
const TABLET_DEVICE = /iPad|Tablet|Android(?!.*Mobile)/i;
const MOBILE_DEVICE = /Mobile|Android|iPhone|iPod/i;

export function getSessionRequestMetadata({
  cf,
  headers,
}: RequestMetadataSource): SessionRequestMetadata {
  const userAgent = headers.get("user-agent");

  return {
    browser: getBrowser(userAgent),
    city: cf?.city ?? null,
    country: cf?.country ?? null,
    deviceType: getDeviceType(userAgent),
    ipAddress: headers.get("cf-connecting-ip"),
    referrerDomain: getReferrerDomain(headers.get("referer")),
    region: cf?.region ?? null,
    timezone: cf?.timezone ?? null,
    userAgent,
  };
}

function getBrowser(userAgent: string | null): string | null {
  if (!userAgent) {
    return null;
  }
  if (EDGE_BROWSER.test(userAgent)) {
    return "Edge";
  }
  if (OPERA_BROWSER.test(userAgent)) {
    return "Opera";
  }
  if (FIREFOX_BROWSER.test(userAgent)) {
    return "Firefox";
  }
  if (CHROME_BROWSER.test(userAgent)) {
    return "Chrome";
  }
  if (SAFARI_BROWSER.test(userAgent)) {
    return "Safari";
  }
  return "Other";
}

function getDeviceType(userAgent: string | null): string | null {
  if (!userAgent) {
    return null;
  }
  if (TABLET_DEVICE.test(userAgent)) {
    return "tablet";
  }
  if (MOBILE_DEVICE.test(userAgent)) {
    return "mobile";
  }
  return "desktop";
}

function getReferrerDomain(referrer: string | null): string | null {
  if (!(referrer && URL.canParse(referrer))) {
    return null;
  }
  return new URL(referrer).hostname || null;
}