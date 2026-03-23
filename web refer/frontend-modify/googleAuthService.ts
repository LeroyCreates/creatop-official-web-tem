// Google认证服务
import { t } from '@/utils/i18nUtils';
import { buildBackendUrl } from '@/config/api';

export interface GoogleAuthResult {
  accessToken: string;
  userInfo?: GoogleUserInfo;
  error?: string;
}

export interface GoogleUserInfo {
  userName: string;
  email: string;
  accessToken: string;
  [key: string]: any;
}

interface GoogleUserInfoApiResponse {
  id: string;
  email: string;
  verified_email: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  locale?: string;
}

export class GoogleAuthService {
  private static readonly CLIENT_ID = "489685225435-b3e2c130j7uvbuqantgpijjtmum8e1o7.apps.googleusercontent.com";
  private static readonly SCOPES = ["openid", "email", "profile"];
  private static readonly BACKEND_URL = buildBackendUrl('/auth/third/login/google/token');

  /**
   * 使用Google OAuth进行登录
   * @returns Promise<GoogleAuthResult> 登录结果
   */
  static async loginWithGoogle(): Promise<GoogleAuthResult> {
    try {
      if (!chrome?.identity?.getRedirectURL) {
        throw new Error(t('errors.chrome.identityUnavailable'));
      }

      const redirectUri = chrome.identity.getRedirectURL("oauth2");
      const authUrl = this.buildAuthUrl(redirectUri);

      console.log("=== Google OAuth 配置信息 ===");
      console.log("Client ID:", this.CLIENT_ID);
      console.log("Redirect URI:", redirectUri);
      console.log("Extension ID:", chrome.runtime.id);
      console.log("需要在 Google Console 配置的 Redirect URIs:");
      console.log("1.", redirectUri);
      console.log("2.", `https://${chrome.runtime.id}.chromiumapp.org/`);
      console.log("=================================");

      // 步骤1: 获取 access_token
      const accessToken = await this.launchAuthFlow(authUrl);
      console.log("✅ [Google OAuth] Access Token 获取成功");

      // 步骤2: 直接从 Google API 获取用户信息
      const googleUserInfo = await this.fetchGoogleUserInfo(accessToken);
      console.log("✅ [Google UserInfo] 用户信息获取成功:", {
        email: googleUserInfo.email,
        name: googleUserInfo.userName
      });

      // 步骤3: 与后端认证（必需）——用 Google access_token 交换 Creatop JWT
      console.log("🔄 [Backend Auth] 开始后端认证，将 Google token 交换为 Creatop token...");
      const backendUserInfo = await this.authenticateWithBackend(accessToken);
      console.log("✅ [Backend Auth] 后端认证成功");

      const backendAccessToken =
        (backendUserInfo as any)?.accessToken ??
        (backendUserInfo as any)?.token ??
        undefined;
      const backendRefreshToken =
        (backendUserInfo as any)?.refreshToken ??
        (backendUserInfo as any)?.refresh_token ??
        undefined;

      if (!backendAccessToken) {
        throw new Error('Backend authentication succeeded but no accessToken returned');
      }

      // 合并用户信息：以后端为主
      const finalUserInfo: GoogleUserInfo = {
        ...googleUserInfo,
        ...backendUserInfo,
        accessToken: backendAccessToken,
      };

      if (backendRefreshToken) {
        (finalUserInfo as any).refreshToken = backendRefreshToken;
      }

      return {
        accessToken: backendAccessToken,
        userInfo: finalUserInfo,
      };
    } catch (error) {
      console.error(t('errors.auth.googleLogin'), error);
      return {
        accessToken: "",
        error: error instanceof Error ? error.message : t('errors.auth.failed'),
      };
    }
  }

  /**
   * 构建Google OAuth授权URL
   * @param redirectUri 重定向URI
   * @returns 授权URL
   */
  private static buildAuthUrl(redirectUri: string): string {
    const params = new URLSearchParams({
      client_id: this.CLIENT_ID,
      response_type: "token",
      redirect_uri: redirectUri,
      scope: this.SCOPES.join(" "),
      prompt: "select_account", // 强制选择账号
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  /**
   * 启动OAuth授权流程
   * @param authUrl 授权URL
   * @returns Promise<string> Access Token
   */
  private static async launchAuthFlow(authUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
      chrome.identity.launchWebAuthFlow(
        { url: authUrl, interactive: true },
        (redirectedUrl) => {
          if (chrome.runtime.lastError) {
            return reject(new Error(chrome.runtime.lastError.message));
          }

          if (!redirectedUrl) {
            return reject(new Error(t('errors.auth.noResult')));
          }

          // 从URL hash中提取token
          const hashFragment = redirectedUrl.split("#")[1];
          if (!hashFragment) {
            return reject(new Error(t('errors.auth.urlFormatError')));
          }

          const params = new URLSearchParams(hashFragment);
          const token = params.get("access_token");

          if (token) {
            resolve(token);
          } else {
            reject(new Error("Failed to get access_token"));
          }
        }
      );
    });
  }

  /**
   * 直接从 Google API 获取用户信息
   * @param accessToken Google Access Token
   * @returns Promise<GoogleUserInfo> 用户信息
   */
  private static async fetchGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
    try {
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get user info: ${response.status} ${response.statusText}`);
      }

      const data: GoogleUserInfoApiResponse = await response.json();
      console.log("📧 [Google API] 原始用户信息:", data);

      if (!data.email) {
        throw new Error("Google API did not return email information");
      }

      return {
        userName: data.name || data.email.split('@')[0],
        email: data.email,
        accessToken,
        googleId: data.id,
        picture: data.picture,
        verified_email: data.verified_email,
        given_name: data.given_name,
        family_name: data.family_name,
        locale: data.locale,
      };
    } catch (error) {
      console.error("❌ [Google API] 获取用户信息失败:", error);
      throw error;
    }
  }

  /**
   * 使用Google Access Token与后端进行认证（可选）
   * @param accessToken Google Access Token
   * @returns Promise<GoogleUserInfo> 用户信息
   */
  private static async authenticateWithBackend(accessToken: string): Promise<GoogleUserInfo> {
    const backendUrl = this.BACKEND_URL;
    console.log("📡 [Backend Auth] 请求 URL:", backendUrl);
    
    try {
      const response = await fetch(backendUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Language": "zh-CN",
        },
        body: JSON.stringify({ accessToken }),
      });

      if (!response.ok) {
        let details = '';
        try {
          details = await response.clone().text();
        } catch {
          // ignore
        }
        throw new Error(`Backend authentication failed: ${response.status} ${response.statusText} ${details}`);
      }

      const data = await response.json();
      console.log("✅ [Backend Auth] 响应数据:", data);

      if (!data?.data?.accessToken && !data?.data?.token) {
        throw new Error("Backend response format error: missing accessToken/token");
      }

      const accessTokenFromBackend = (data.data.accessToken || data.data.token) as string;
      if (!accessTokenFromBackend.startsWith('eyJ')) {
        console.warn('⚠️ [Backend Auth] 返回的 accessToken 不是标准 JWT（eyJ...）');
      }

      return data.data;
    } catch (error) {
      console.error("❌ [Backend Auth] 认证错误:", error);
      throw error;
    }
  }

  /**
   * 刷新用户Token
   * @param accessToken 当前Access Token
   * @returns Promise<GoogleUserInfo> 刷新后的用户信息
   */
  static async refreshToken(accessToken: string): Promise<GoogleUserInfo> {
    try {
      const refreshUrl = buildBackendUrl('/auth/refreshToken');
      console.log("🔄 [Token Refresh] 请求 URL:", refreshUrl);
      
      const response = await fetch(refreshUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Language": "zh-CN",
          "Blade-Auth": `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Token refresh failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      console.log("Token刷新响应:", data);

      if (!data?.data) {
        throw new Error("Token refresh response format error");
      }

      return data.data;
    } catch (error) {
      console.error("Token刷新错误:", error);
      throw error;
    }
  }

  /**
   * 检查Chrome Identity API是否可用
   * @returns boolean
   */
  static isIdentityAPIAvailable(): boolean {
    return !!(chrome?.identity?.launchWebAuthFlow && chrome?.identity?.getRedirectURL);
  }
}
