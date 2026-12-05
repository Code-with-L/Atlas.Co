export interface Principal {
  userId: string;
  sessionId: string;
  issuer: string;
  subject: string;
  email: string | null;
  displayName: string | null;
  credentialVersion: number;
}

export const SYSTEM_PRINCIPAL_ID = '00000000-0000-0000-0000-000000000000';
export const WORKER_PRINCIPAL_ID = '00000000-0000-0000-0000-000000000001';
