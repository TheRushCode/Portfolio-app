import crypto from 'node:crypto';
import type { Config } from './config.js';
import { DeviceToken } from './models.js';

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
  token_uri?: string;
}

let cachedAccessToken: { token: string; expiresAt: number } | undefined;

function parseServiceAccount(config: Config): ServiceAccount | null {
  if (!config.FCM_SERVICE_ACCOUNT_JSON) return null;
  try {
    const parsed = JSON.parse(config.FCM_SERVICE_ACCOUNT_JSON) as Partial<ServiceAccount>;
    if (!parsed.project_id || !parsed.client_email || !parsed.private_key) return null;
    return parsed as ServiceAccount;
  } catch {
    return null;
  }
}

export function isPushConfigured(config: Config): boolean {
  return parseServiceAccount(config) !== null;
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function getGoogleAccessToken(account: ServiceAccount): Promise<string> {
  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt - 60000) {
    return cachedAccessToken.token;
  }
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64Url(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: account.token_uri || 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    }),
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const signature = base64Url(signer.sign(account.private_key));
  const assertion = `${unsigned}.${signature}`;

  const response = await fetch(account.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!response.ok) {
    throw new Error(`FCM OAuth token request failed (${response.status})`);
  }
  const payload = (await response.json()) as { access_token: string; expires_in?: number };
  cachedAccessToken = {
    token: payload.access_token,
    expiresAt: Date.now() + (payload.expires_in || 3600) * 1000,
  };
  return payload.access_token;
}

export async function sendInquiryPushNotification(
  config: Config,
  inquiry: {
    id: string;
    name?: string | null;
    subject?: string | null;
    inquiryType?: string | null;
  },
): Promise<{ sent: number; failed: number; skipped: boolean }> {
  const account = parseServiceAccount(config);
  if (!account) return { sent: 0, failed: 0, skipped: true };

  const tokens = await DeviceToken.find({ enabled: true }).lean();
  if (!tokens.length) return { sent: 0, failed: 0, skipped: true };

  const accessToken = await getGoogleAccessToken(account);
  const endpoint = `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`;
  let sent = 0;
  let failed = 0;

  await Promise.all(
    tokens.map(async (device) => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          signal: AbortSignal.timeout(8000),
          headers: {
            authorization: `Bearer ${accessToken}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token: device.token,
              notification: {
                title: `New inquiry: ${(inquiry.subject || 'Portfolio inquiry').slice(0, 100)}`,
                body: `${inquiry.name || 'Visitor'} (${inquiry.inquiryType || 'General'})`,
              },
              data: {
                route: '/admin/messages',
                inquiryId: inquiry.id,
              },
              android: {
                priority: 'high',
                notification: { channel_id: 'inquiries' },
              },
            },
          }),
        });
        if (res.ok) {
          sent++;
          return;
        }
        failed++;
        const errText = await res.text().catch(() => '');
        if (errText.includes('UNREGISTERED') || errText.includes('NOT_FOUND')) {
          await DeviceToken.deleteOne({ _id: device._id });
        }
      } catch {
        failed++;
      }
    }),
  );

  return { sent, failed, skipped: false };
}
