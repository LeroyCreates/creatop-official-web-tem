// Backend API configuration

const ADMIN_SERVER = import.meta.env.VITE_ADMIN_SERVER || 'https://api-test.s1.creatop.ai';

export function buildBackendUrl(path: string): string {
  return `${ADMIN_SERVER}${path}`;
}
