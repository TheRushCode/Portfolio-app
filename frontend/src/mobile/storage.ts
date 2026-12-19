import { AccessControl, NativeBiometric } from '@capgo/capacitor-native-biometric';
import { Preferences } from '@capacitor/preferences';
import { getPlatform, isNativePlatform } from './platform';

const ACCESS_TOKEN_KEY = 'therushcode.auth.accessToken';
const REFRESH_TOKEN_KEY = 'therushcode.auth.refreshToken';
const BIOMETRIC_SERVER = 'com.therushcode.portfolio.admin';
const PUSH_TOKEN_KEY = 'therushcode.push.token';
const BIOMETRIC_OPT_IN_KEY = 'therushcode.auth.biometricOptIn';

let memoryAccessToken: string | undefined;
let memoryRefreshToken: string | undefined;

export const secureStorage = {
  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    memoryAccessToken = accessToken;
    memoryRefreshToken = refreshToken;
    if (!isNativePlatform()) return;
    try {
      await Promise.all([
        NativeBiometric.setData({ key: ACCESS_TOKEN_KEY, value: accessToken }),
        NativeBiometric.setData({ key: REFRESH_TOKEN_KEY, value: refreshToken }),
      ]);
    } catch {
      /* Hardware keystore unavailable in simulator/web fallback. */
    }
  },

  async getAccessToken(): Promise<string | undefined> {
    if (memoryAccessToken) return memoryAccessToken;
    if (!isNativePlatform()) return undefined;
    try {
      const { value } = await NativeBiometric.getData({ key: ACCESS_TOKEN_KEY });
      memoryAccessToken = value || undefined;
      return memoryAccessToken;
    } catch {
      return undefined;
    }
  },

  async getRefreshToken(): Promise<string | undefined> {
    if (memoryRefreshToken) return memoryRefreshToken;
    if (!isNativePlatform()) return undefined;
    try {
      const { value } = await NativeBiometric.getData({ key: REFRESH_TOKEN_KEY });
      memoryRefreshToken = value || undefined;
      return memoryRefreshToken;
    } catch {
      return undefined;
    }
  },

  async clearTokens(): Promise<void> {
    memoryAccessToken = undefined;
    memoryRefreshToken = undefined;
    if (!isNativePlatform()) return;
    try {
      await Promise.allSettled([
        NativeBiometric.deleteData({ key: ACCESS_TOKEN_KEY }),
        NativeBiometric.deleteData({ key: REFRESH_TOKEN_KEY }),
      ]);
    } catch {
      /* Ignore cleanup errors on non-native environments. */
    }
  },
};

export const biometricAuth = {
  async isAvailable(): Promise<{ available: boolean; deviceIsSecure: boolean }> {
    if (!isNativePlatform()) return { available: false, deviceIsSecure: false };
    try {
      const result = await NativeBiometric.isAvailable({ useFallback: true });
      return { available: result.isAvailable, deviceIsSecure: result.deviceIsSecure };
    } catch {
      return { available: false, deviceIsSecure: false };
    }
  },

  async isSaved(): Promise<boolean> {
    if (!isNativePlatform()) return false;
    try {
      const saved = await NativeBiometric.isCredentialsSaved({ server: BIOMETRIC_SERVER });
      const { value } = await Preferences.get({ key: BIOMETRIC_OPT_IN_KEY });
      return saved.isSaved && value === 'true';
    } catch {
      return false;
    }
  },

  async saveCredentials(email: string, password: string): Promise<void> {
    if (!isNativePlatform()) throw new Error('Biometric unlock requires the mobile app');
    await NativeBiometric.setCredentials({
      server: BIOMETRIC_SERVER,
      username: email,
      password,
      accessControl: AccessControl.BIOMETRY_ANY,
      title: 'Enable biometric admin unlock',
      negativeButtonText: 'Cancel',
      maxAttempts: 3,
    });
    await Preferences.set({ key: BIOMETRIC_OPT_IN_KEY, value: 'true' });
  },

  async getCredentials(): Promise<{ email: string; password: string }> {
    if (!isNativePlatform()) throw new Error('Biometric unlock requires the mobile app');
    const platform = getPlatform();
    const creds = await NativeBiometric.getSecureCredentials({
      server: BIOMETRIC_SERVER,
      title: 'Unlock TheRushCode Admin',
      subtitle: 'Biometric authentication',
      description: 'Confirm your identity to sign in to the portfolio CMS',
      negativeButtonText: 'Use password',
      maxAttempts: 3,
      ...(platform === 'ios' ? { reason: 'Sign in to TheRushCode Admin CMS' } : {}),
    });
    return { email: creds.username, password: creds.password };
  },

  async clearCredentials(): Promise<void> {
    if (!isNativePlatform()) return;
    await Promise.allSettled([
      NativeBiometric.deleteCredentials({ server: BIOMETRIC_SERVER }),
      Preferences.remove({ key: BIOMETRIC_OPT_IN_KEY }),
    ]);
  },
};

export const pushPreferences = {
  async getToken(): Promise<string | undefined> {
    if (!isNativePlatform()) return undefined;
    try {
      const { value } = await Preferences.get({ key: PUSH_TOKEN_KEY });
      return value || undefined;
    } catch {
      return undefined;
    }
  },
  async setToken(token: string): Promise<void> {
    if (!isNativePlatform()) return;
    await Preferences.set({ key: PUSH_TOKEN_KEY, value: token });
  },
  async clearToken(): Promise<void> {
    if (!isNativePlatform()) return;
    await Preferences.remove({ key: PUSH_TOKEN_KEY });
  },
};
