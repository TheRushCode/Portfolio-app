import crypto from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import type { CookieOptions, Request, RequestHandler } from 'express';
import type { Config } from './config.js';
import { durationSeconds } from './config.js';
import { Session, User } from './models.js';

const DEFAULT_CAPACITOR_ORIGINS = [
  'https://localhost',
  'capacitor://localhost',
  'http://localhost',
  'ionic://localhost',
];

export function capacitorOrigins(config: Config): string[] {
  if (config.ALLOW_CAPACITOR_ORIGINS === 'false') return [];
  const custom = (config.MOBILE_ORIGINS || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return [...new Set([...DEFAULT_CAPACITOR_ORIGINS, ...custom])];
}

export function allowedOrigins(config: Config): string[] {
  return [...new Set([new URL(config.FRONTEND_URL).origin, ...capacitorOrigins(config)])];
}

export function isMobileClientRequest(req: Request, config: Config): boolean {
  if (req.get('x-client-platform') !== 'capacitor') return false;
  const origin = req.get('origin');
  if (!origin) return true;
  return capacitorOrigins(config).includes(origin);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const hashToken = (value: string) => crypto.createHash('sha256').update(value).digest('hex');
export const randomToken = () => crypto.randomBytes(32).toString('hex');
export const hashPassword = (value: string) =>
  argon2.hash(value, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
export const verifyPassword = (hash: string, value: string) => argon2.verify(hash, value);
export function cookieOptions(config: Config): CookieOptions {
  return {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api',
    maxAge: durationSeconds(config.JWT_REFRESH_EXPIRY) * 1000,
  };
}
export function csrfProtection(config: Config): RequestHandler {
  return (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (isMobileClientRequest(req, config)) return next();
    if (req.get('origin') !== new URL(config.FRONTEND_URL).origin)
      return next(new ApiError(403, 'Untrusted request origin'));
    const cookie: unknown = req.cookies.csrf;
    const header = req.get('x-csrf-token');
    if (
      typeof cookie !== 'string' ||
      !header ||
      !/^[a-f0-9]{64}$/.test(cookie) ||
      !/^[a-f0-9]{64}$/.test(header) ||
      !crypto.timingSafeEqual(Buffer.from(cookie), Buffer.from(header))
    )
      return next(new ApiError(403, 'Refresh the page and try again'));
    next();
  };
}
export function extractBearerToken(req: Request): string | undefined {
  const header = req.get('authorization');
  if (!header) return undefined;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1];
}
export function requireAdmin(config: Config): RequestHandler {
  return async (req, res, next) => {
    try {
      const token: unknown = extractBearerToken(req) || req.cookies.access;
      if (typeof token !== 'string') throw new ApiError(401, 'Please sign in');
      const payload = jwt.verify(token, config.JWT_ACCESS_SECRET, {
        algorithms: ['HS256'],
        issuer: 'therushcode',
        audience: 'admin',
      });
      if (typeof payload === 'string' || typeof payload.sid !== 'string')
        throw new ApiError(401, 'Please sign in');
      const session = await Session.findOne({
        _id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      });
      const user =
        session && (await User.findOne({ _id: session.userId, role: 'admin', isActive: true }));
      if (!user) throw new ApiError(401, 'Please sign in');
      res.locals.user = { id: user.id, email: user.email, name: user.name };
      res.locals.sessionId = session!.id;
      next();
    } catch (error) {
      next(error instanceof ApiError ? error : new ApiError(401, 'Please sign in'));
    }
  };
}
export function createAccess(config: Config, userId: string, sessionId: string) {
  return jwt.sign({ sid: sessionId }, config.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: durationSeconds(config.JWT_ACCESS_EXPIRY),
    algorithm: 'HS256',
    issuer: 'therushcode',
    audience: 'admin',
  });
}
export function createRefresh(config: Config, userId: string, family: string) {
  return jwt.sign({ family, nonce: randomToken() }, config.JWT_REFRESH_SECRET, {
    subject: userId,
    expiresIn: durationSeconds(config.JWT_REFRESH_EXPIRY),
    algorithm: 'HS256',
    issuer: 'therushcode',
    audience: 'refresh',
  });
}
