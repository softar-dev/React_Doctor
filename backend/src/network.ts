/**
 * Decisions about WHO may reach the backend, kept as small pure functions
 * so they can be unit-tested without starting a server.
 */

const DEFAULT_HOST = "127.0.0.1";

/**
 * Which network interface the backend listens on.
 * Defaults to loopback only, so other machines on the network cannot
 * connect. Set HOST=0.0.0.0 to opt in to network access (e.g. Docker).
 */
export function resolveHost(envHost: string | undefined): string {
  const host = (envHost ?? "").trim();
  return host.length > 0 ? host : DEFAULT_HOST;
}

export function isLoopbackHost(host: string): boolean {
  return host === "127.0.0.1" || host === "localhost" || host === "::1";
}

/**
 * Browser origins allowed to call the API cross-origin.
 * The dashboard is served by this same backend, so it never needs CORS;
 * the two loopback spellings are included only because the page may be
 * opened as either http://127.0.0.1:PORT or http://localhost:PORT.
 * Extra origins (e.g. a Vite dev server) come from CORS_ORIGINS,
 * comma-separated.
 */
export function buildAllowedOrigins(
  port: number | string,
  extra?: string,
): Set<string> {
  const origins = new Set<string>([
    `http://127.0.0.1:${port}`,
    `http://localhost:${port}`,
  ]);
  for (const item of (extra ?? "").split(",")) {
    const origin = item.trim().replace(/\/+$/, "");
    if (origin) origins.add(origin);
  }
  return origins;
}

/**
 * A request with no Origin header is not a cross-origin browser request
 * (the CLI's axios calls, curl, same-origin page loads), so there is
 * nothing for CORS to decide and it passes. A request WITH an Origin
 * header must be on the allow-list.
 */
export function isOriginAllowed(
  origin: string | undefined,
  allowed: Set<string>,
): boolean {
  if (!origin) return true;
  return allowed.has(origin);
}