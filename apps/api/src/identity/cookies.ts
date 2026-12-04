import type { Request, Response } from 'express';
import type { Config } from '../config.js';

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function serialize(config: Config, name: string, value: string, maxAgeSeconds: number): string {
  const attributes = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (config.NODE_ENV === 'production') attributes.push('Secure');
  return attributes.join('; ');
}

export function setCookie(
  res: Response,
  config: Config,
  name: string,
  value: string,
  maxAgeSeconds: number,
): void {
  const previous = res.getHeader('Set-Cookie');
  const cookies = Array.isArray(previous)
    ? previous.map(String)
    : previous
      ? [String(previous)]
      : [];
  cookies.push(serialize(config, name, value, maxAgeSeconds));
  res.setHeader('Set-Cookie', cookies);
}

export function clearCookie(res: Response, config: Config, name: string): void {
  setCookie(res, config, name, '', 0);
}

export const AUTH_STATE_COOKIE = 'atlas_auth_state';
export const PKCE_COOKIE = 'atlas_pkce';
