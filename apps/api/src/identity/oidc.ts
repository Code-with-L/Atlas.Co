import {
  createLocalJWKSet,
  createRemoteJWKSet,
  jwtVerify,
  type JWTPayload,
  type JSONWebKeySet,
} from 'jose';
import type { Config } from '../config.js';
import { oidcConfigured } from '../config.js';

export interface OidcClaims {
  issuer: string;
  subject: string;
  email: string | null;
  displayName: string | null;
}

interface Discovery {
  authorization_endpoint: string;
  token_endpoint: string;
  issuer: string;
}

const discoveryCache = new Map<string, Discovery>();

export class OidcError extends Error {
  constructor(
    message: string,
    readonly kind: 'configuration' | 'invalid_token' | 'provider',
  ) {
    super(message);
    this.name = 'OidcError';
  }
}

export async function discover(config: Config): Promise<Discovery> {
  if (!config.OIDC_ISSUER) {
    throw new OidcError('OIDC issuer is not configured.', 'configuration');
  }
  const cached = discoveryCache.get(config.OIDC_ISSUER);
  if (cached) return cached;

  const url = new URL('/.well-known/openid-configuration', config.OIDC_ISSUER);
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) {
    throw new OidcError('OIDC discovery document is unavailable.', 'provider');
  }
  const body = (await response.json()) as Partial<Discovery>;
  if (
    typeof body.authorization_endpoint !== 'string' ||
    typeof body.token_endpoint !== 'string' ||
    body.issuer !== config.OIDC_ISSUER
  ) {
    throw new OidcError('OIDC discovery document is invalid.', 'provider');
  }
  const discovery = {
    authorization_endpoint: body.authorization_endpoint,
    token_endpoint: body.token_endpoint,
    issuer: body.issuer,
  };
  discoveryCache.set(config.OIDC_ISSUER, discovery);
  return discovery;
}

export function clearDiscoveryCache(): void {
  discoveryCache.clear();
}

function keySet(config: Config) {
  if (!config.OIDC_ISSUER || (!config.OIDC_JWKS_URL && !config.OIDC_JWKS_JSON)) {
    throw new OidcError('OIDC keys are not configured.', 'configuration');
  }
  if (config.NODE_ENV !== 'production' && config.OIDC_JWKS_JSON) {
    return createLocalJWKSet(JSON.parse(config.OIDC_JWKS_JSON) as JSONWebKeySet);
  }
  if (!config.OIDC_JWKS_URL) {
    throw new OidcError('OIDC JWKS URL is not configured.', 'configuration');
  }
  return createRemoteJWKSet(new URL(config.OIDC_JWKS_URL), {
    cooldownDuration: 30_000,
    timeoutDuration: 5000,
  });
}

function readClaim(payload: JWTPayload, name: string): string | null {
  const value = payload[name];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/** Validates signature, issuer, audience, expiry and token use; maps to ATLAS-owned identity claims. */
export async function verifyOidcToken(token: string, config: Config): Promise<OidcClaims> {
  if (!oidcConfigured(config) || !config.OIDC_ISSUER || !config.OIDC_AUDIENCE) {
    throw new OidcError('OIDC is not configured.', 'configuration');
  }
  try {
    const { payload } = await jwtVerify(token, keySet(config), {
      issuer: config.OIDC_ISSUER,
      audience: config.OIDC_AUDIENCE,
      clockTolerance: 5,
    });
    const subject = readClaim(payload, 'sub');
    if (!subject) {
      throw new OidcError('Token has no subject.', 'invalid_token');
    }
    return {
      issuer: payload.iss ?? config.OIDC_ISSUER,
      subject,
      email: readClaim(payload, 'email'),
      displayName: readClaim(payload, 'name') ?? readClaim(payload, 'preferred_username'),
    };
  } catch (error) {
    if (error instanceof OidcError) throw error;
    throw new OidcError('Authentication token could not be verified.', 'invalid_token');
  }
}

export function randomOpaqueValue(): string {
  return crypto.randomUUID();
}

function base64Url(value: Uint8Array): string {
  let binary = '';
  for (const byte of value) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function createPkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

export async function buildAuthorizationUrl(
  config: Config,
  state: string,
  codeChallenge: string,
): Promise<string> {
  const discovery = await discover(config);
  if (!config.OIDC_CLIENT_ID || !config.OIDC_REDIRECT_URI) {
    throw new OidcError('OIDC client is not configured.', 'configuration');
  }
  const url = new URL(discovery.authorization_endpoint);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', config.OIDC_CLIENT_ID);
  url.searchParams.set('redirect_uri', config.OIDC_REDIRECT_URI);
  url.searchParams.set('scope', 'openid profile email');
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

/** Authorization-code exchange with PKCE. Returns the id_token for ATLAS validation. */
export async function exchangeCode(
  config: Config,
  code: string,
  codeVerifier: string,
): Promise<string> {
  const discovery = await discover(config);
  if (!config.OIDC_CLIENT_ID || !config.OIDC_REDIRECT_URI) {
    throw new OidcError('OIDC client is not configured.', 'configuration');
  }
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: config.OIDC_REDIRECT_URI,
    client_id: config.OIDC_CLIENT_ID,
    code_verifier: codeVerifier,
  });
  const response = await fetch(discovery.token_endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new OidcError('Authorization code could not be exchanged.', 'invalid_token');
  }
  const result = (await response.json()) as { id_token?: unknown; access_token?: unknown };
  if (typeof result.id_token !== 'string') {
    throw new OidcError('Provider returned no id_token.', 'invalid_token');
  }
  return result.id_token;
}
