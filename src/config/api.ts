// Backend API configuration

const ADMIN_SERVER = import.meta.env.VITE_ADMIN_SERVER;
const PROXY_SERVER = import.meta.env.VITE_PROXY_SERVER;

export const REQUEST_TIMEOUT_MS = 60_000;

export function buildBackendUrl(path: string): string {
  return `${ADMIN_SERVER}${path}`;
}

export function buildProxyUrl(path: string): string {
  // In dev mode, route through Vite proxy to avoid CORS
  if (import.meta.env.DEV) {
    return `/ai-proxy${path}`;
  }
  return `${PROXY_SERVER}${path}`;
}
