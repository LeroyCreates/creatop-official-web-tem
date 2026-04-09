import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { getLocalizedPath } from '@/utils/i18n';
import {
  extractTokenFromHash,
  fetchGoogleUserInfo,
  authenticateWithBackend,
} from '@/services/googleAuthService';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { language } = useLanguage();
  const processed = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const handle = async () => {
      try {
        const googleToken = extractTokenFromHash(window.location.hash);
        if (!googleToken) {
          setError('No access token found in callback URL');
          return;
        }

        // Fetch Google user info (for avatar fallback)
        const googleUser = await fetchGoogleUserInfo(googleToken);

        // Exchange for Creatop JWT
        const backendUser = await authenticateWithBackend(googleToken);

        login({
          accessToken: backendUser.accessToken,
          refreshToken: backendUser.refreshToken,
          userName: backendUser.userName || googleUser.name,
          userEmail: backendUser.email || googleUser.email,
          avatar: backendUser.avatar || googleUser.picture,
          expiredAt: typeof backendUser.expiredAt === 'string'
            ? new Date(backendUser.expiredAt).getTime()
            : (backendUser.expiredAt as number | null),
        });

        navigate(getLocalizedPath('/', language), { replace: true });
      } catch (err) {
        console.error('[AuthCallback] Error:', err);
        setError(err instanceof Error ? err.message : 'Login failed');
      }
    };

    handle();
  }, [login, navigate, language]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-lg font-medium text-destructive">Login failed</p>
        <p className="text-sm text-muted-foreground">{error}</p>
        <button
          onClick={() => navigate(getLocalizedPath('/', language), { replace: true })}
          className="text-sm text-primary underline"
        >
          Back to home
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Signing you in…</p>
      </div>
    </div>
  );
};

export default AuthCallback;
