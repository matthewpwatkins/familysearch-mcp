import { ENVIRONMENTS } from "familysearch-client";

/**
 * FamilySearch's sign-in hosts sit behind a bot wall that answers 403 to any
 * request without a browser-like User-Agent. Node's fetch sends "node", and
 * familysearch-client's username/password login gives no way to set one, so
 * auto-login always failed with "Login bootstrap returned HTTP 403 with no
 * XSRF-TOKEN cookie". The data API host is not affected.
 */
export const SIGN_IN_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const signInHosts = new Set(
  Object.values(ENVIRONMENTS).map((hosts) => new URL(hosts.authBaseUrl).host),
);

function requestHost(input: string | URL | Request): string | undefined {
  try {
    if (typeof input === "string") return new URL(input).host;
    if (input instanceof URL) return input.host;
    return new URL(input.url).host;
  } catch {
    return undefined;
  }
}

/**
 * Wrap the global fetch so requests to the sign-in hosts carry a browser
 * User-Agent unless the caller already set one. Every other request is
 * passed through untouched. Safe to call more than once.
 */
export function installSignInUserAgent(userAgent = SIGN_IN_USER_AGENT): void {
  const original = globalThis.fetch as typeof fetch & { __fsSignInUA?: true };
  if (original.__fsSignInUA) return;

  const wrapped = (async (input: string | URL | Request, init?: RequestInit) => {
    const host = requestHost(input);
    if (!host || !signInHosts.has(host)) return original(input, init);

    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    );
    if (!headers.has("User-Agent")) headers.set("User-Agent", userAgent);
    return original(input, { ...init, headers });
  }) as typeof fetch & { __fsSignInUA?: true };
  wrapped.__fsSignInUA = true;

  globalThis.fetch = wrapped;
}
