import { fetchBackend, buildBackendUrl } from '@/config/api';

export interface GoogleUserInfo {
  userName: string;
  email: string;
  accessToken: string;
  refreshToken?: string;
  avatar?: string;
  expiredAt?: number | string | null;
  [key: string]: unknown;
}

const CLIENT_ID = '489685225435-b3e2c130j7uvbuqantgpijjtmum8e1o7.apps.googleusercontent.com';
const SCOPES = 'openid email profile';

/**
 * Build Google OAuth URL and redirect the user
 */
export function redirectToGoogleAuth(): void {
  const redirectUri = `${window.location.origin}/auth/callback`;
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'token',
    redirect_uri: redirectUri,
    scope: SCOPES,
    prompt: 'select_account',
  });
  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Extract access_token from URL hash fragment
 */
export function extractTokenFromHash(hash: string): string | null {
  const fragment = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!fragment) return null;
  const params = new URLSearchParams(fragment);
  return params.get('access_token');
}

/**
 * Fetch user info from Google API
 */
export async function fetchGoogleUserInfo(accessToken: string): Promise<{ name: string; email: string; picture?: string }> {
  const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Google userinfo failed: ${res.status}`);
  const data = await res.json();
  return { name: data.name || data.email?.split('@')[0], email: data.email, picture: data.picture };
}

/**
 * Exchange Google access_token for Creatop JWT via backend
 */
export async function authenticateWithBackend(googleAccessToken: string): Promise<GoogleUserInfo> {
  const url = buildBackendUrl('/auth/third/login/google/token');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Language: 'en' },
    body: JSON.stringify({ accessToken: googleAccessToken }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Backend auth failed: ${res.status} ${text}`);
  }

  const json = await res.json();
  const data = json?.data;
  if (!data) throw new Error('Backend response missing data');

  const creatopToken = data.accessToken || data.token;
  if (!creatopToken) throw new Error('Backend response missing accessToken');

  return {
    userName: data.userName || data.name || '',
    email: data.userEmail || data.email || '',
    accessToken: creatopToken,
    refreshToken: data.refreshToken || data.refresh_token,
    avatar: data.avatar || data.picture || '',
    expiredAt: data.expiredAt || data.expired_at || null,
  };
}
