import { createServer, type Server } from 'node:http';
import { generateKeyPair, exportJWK, SignJWT, type JWK } from 'jose';

export interface MockOidcTokenOptions {
  subject?: string;
  issuer?: string;
  audience?: string;
  email?: string;
  name?: string;
  expiresInSeconds?: number;
}

export interface MockOidc {
  issuer: string;
  audience: string;
  jwksJson: string;
  issueToken(options?: MockOidcTokenOptions): Promise<string>;
  close(): Promise<void>;
}

/** Isolated test fixture only. Never imported by application runtime code. */
export async function startMockOidc(): Promise<MockOidc> {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwk = await exportJWK(publicKey);
  const key: JWK = { ...jwk, kid: 'atlas-test-key', use: 'sig', alg: 'RS256' };
  const audience = 'atlas-test-client';

  let issuer = '';
  const server: Server = createServer((req, res) => {
    const url = new URL(
      req.url ?? '/',
      `http://127.0.0.1:${(server.address() as { port: number }).port}`,
    );
    if (url.pathname === '/.well-known/openid-configuration') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({
          issuer,
          authorization_endpoint: `${issuer}/authorize`,
          token_endpoint: `${issuer}/token`,
          jwks_uri: `${issuer}/jwks`,
        }),
      );
      return;
    }
    if (url.pathname === '/jwks') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ keys: [key] }));
      return;
    }
    if (url.pathname === '/token' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk: Buffer) => {
        body += chunk.toString();
      });
      req.on('end', () => {
        const params = new URLSearchParams(body);
        const code = params.get('code');
        const subjects: Record<string, string> = {
          'valid-code': 'test-user',
          'valid-code-user2': 'test-user-2',
        };
        const subject = code ? subjects[code] : undefined;
        if (!subject) {
          res.writeHead(400, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ error: 'invalid_grant' }));
          return;
        }
        void issueToken({ subject }).then((idToken) => {
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ id_token: idToken, access_token: 'test-access-token' }));
        });
      });
      return;
    }
    res.writeHead(404);
    res.end();
  });

  const issueToken = async (options: MockOidcTokenOptions = {}): Promise<string> => {
    const now = Math.floor(Date.now() / 1000);
    const jwt = new SignJWT({
      email: options.email ?? 'owner@example.test',
      name: options.name ?? 'Test Owner',
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'atlas-test-key' })
      .setSubject(options.subject ?? 'test-user')
      .setIssuer(options.issuer ?? issuer)
      .setAudience(options.audience ?? audience)
      .setIssuedAt(now)
      .setExpirationTime(now + (options.expiresInSeconds ?? 3600));
    return jwt.sign(privateKey);
  };

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assertAddress(address);
  issuer = `http://127.0.0.1:${address.port}`;

  return {
    issuer,
    audience,
    jwksJson: JSON.stringify({ keys: [key] }),
    issueToken,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

function assertAddress(address: unknown): asserts address is { port: number } {
  if (!address || typeof address !== 'object' || !('port' in address)) {
    throw new Error('Mock OIDC server has no port.');
  }
}
