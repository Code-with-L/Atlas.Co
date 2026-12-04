import type { Queryable } from '../db/database.js';
import type { OidcClaims } from './oidc.js';

export interface UserRecord {
  id: string;
  issuer: string;
  subject: string;
  email: string | null;
  display_name: string | null;
  status: 'active' | 'suspended';
  credential_version: number;
}

export interface ActiveSessionRecord {
  session_id: string;
  credential_version: number;
  user: UserRecord;
}

export interface SessionRecord {
  id: string;
  user_id: string;
  credential_version: number;
  expires_at: Date;
  revoked_at: Date | null;
}

export async function upsertUser(client: Queryable, claims: OidcClaims): Promise<UserRecord> {
  const result = await client.query<UserRecord>(
    `INSERT INTO atlas_user (issuer, subject, email, display_name)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (issuer, subject) DO UPDATE
       SET email = EXCLUDED.email,
           display_name = EXCLUDED.display_name,
           updated_at = now()
     RETURNING id, issuer, subject, email, display_name, status, credential_version`,
    [claims.issuer, claims.subject, claims.email, claims.displayName],
  );
  const user = result.rows[0];
  if (!user) throw new Error('User upsert returned no row.');
  return user;
}

export async function createSession(
  client: Queryable,
  userId: string,
  credentialVersion: number,
  ttlSeconds: number,
): Promise<string> {
  const result = await client.query<{ id: string }>(
    `INSERT INTO atlas_session (user_id, credential_version, expires_at)
     VALUES ($1, $2, now() + ($3 * interval '1 second'))
     RETURNING id`,
    [userId, credentialVersion, ttlSeconds],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Session creation returned no row.');
  return row.id;
}

interface ActiveSessionRow {
  session_id: string;
  user_id: string;
  issuer: string;
  subject: string;
  email: string | null;
  display_name: string | null;
  status: 'active' | 'suspended';
  credential_version: number;
}

export async function findActiveSession(
  client: Queryable,
  sessionId: string,
): Promise<ActiveSessionRecord | null> {
  const result = await client.query<ActiveSessionRow>(
    `SELECT s.id AS session_id, u.id AS user_id, u.issuer, u.subject, u.email,
            u.display_name, u.status, u.credential_version
     FROM atlas_session s
     JOIN atlas_user u ON u.id = s.user_id
     WHERE s.id = $1 AND s.revoked_at IS NULL AND s.expires_at > now()
       AND u.status = 'active' AND u.credential_version = s.credential_version`,
    [sessionId],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    session_id: row.session_id,
    credential_version: row.credential_version,
    user: {
      id: row.user_id,
      issuer: row.issuer,
      subject: row.subject,
      email: row.email,
      display_name: row.display_name,
      status: row.status,
      credential_version: row.credential_version,
    },
  };
}

export async function revokeSession(client: Queryable, sessionId: string): Promise<void> {
  await client.query(
    'UPDATE atlas_session SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL',
    [sessionId],
  );
}

export async function revokeAllSessions(client: Queryable, userId: string): Promise<void> {
  await client.query(
    'UPDATE atlas_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId],
  );
}

export async function bumpCredentialVersion(client: Queryable, userId: string): Promise<void> {
  await client.query(
    'UPDATE atlas_user SET credential_version = credential_version + 1, updated_at = now() WHERE id = $1',
    [userId],
  );
}

export async function findSession(
  client: Queryable,
  sessionId: string,
): Promise<SessionRecord | null> {
  const result = await client.query<SessionRecord>(
    `SELECT id, user_id, credential_version, expires_at, revoked_at FROM atlas_session WHERE id = $1`,
    [sessionId],
  );
  return result.rows[0] ?? null;
}
