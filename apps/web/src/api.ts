export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly reference?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
}

export interface WorkspaceSummary {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
}

export interface SessionInfo {
  userId: string;
  email: string | null;
  displayName: string | null;
}

export interface AuthContextInfo {
  hasOrganization: boolean;
  organizations: Array<{
    id: string;
    name: string;
    workspaces: Array<{ id: string; name: string }>;
  }>;
}

export interface ContextHeaders {
  organizationId?: string;
  workspaceId?: string;
}

export interface NavArea {
  id: string;
  label: string;
  path: string;
}

export interface AccessSummary {
  areas: NavArea[];
  scope: { organizationId: string | null; workspaceId: string | null };
}

export interface OrganizationMembership {
  organization_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  status: 'active' | 'revoked';
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  context: ContextHeaders = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('accept', 'application/json');
  if (init.body) headers.set('content-type', 'application/json');
  if (context.organizationId) headers.set('x-atlas-organization', context.organizationId);
  if (context.workspaceId) headers.set('x-atlas-workspace', context.workspaceId);

  const response = await fetch(`/v1${path}`, { ...init, headers, credentials: 'include' });
  const text = await response.text();
  let body: Record<string, unknown>;
  try {
    body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    body = {};
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof body.error === 'string' ? body.error : 'request_failed',
      typeof body.message === 'string' ? body.message : 'The request could not be completed.',
      typeof body.reference === 'string' ? body.reference : undefined,
    );
  }
  return body as T;
}

export const api = {
  session: () => request<{ hasSession: boolean }>('/auth/session'),
  me: () => request<SessionInfo>('/auth/me'),
  login: () => request<{ authorizeUrl: string }>('/auth/login'),
  callback: (code: string, state: string) =>
    request<AuthContextInfo & { status: string }>(
      `/auth/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
    ),
  logout: () => request<{ status: string }>('/auth/logout', { method: 'POST' }),
  access: (context: ContextHeaders) =>
    request<AccessSummary>(
      '/me/access',
      {},
      {
        organizationId: context.organizationId,
        workspaceId: context.workspaceId,
      },
    ),
  organizations: () => request<{ organizations: OrganizationSummary[] }>('/organizations'),
  organization: (id: string, context: ContextHeaders) =>
    request<OrganizationSummary>(
      `/organizations/${id}`,
      {},
      {
        organizationId: context.organizationId,
      },
    ),
  organizationMembers: (id: string, context: ContextHeaders) =>
    request<{ memberships: OrganizationMembership[] }>(
      `/organizations/${id}/memberships`,
      {},
      {
        organizationId: context.organizationId,
      },
    ),
  createOrganization: (name: string) =>
    request<{ organization: OrganizationSummary; workspace: WorkspaceSummary }>('/organizations', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  workspaces: (context: ContextHeaders) =>
    request<{ workspaces: WorkspaceSummary[] }>(
      '/workspaces',
      {},
      {
        organizationId: context.organizationId,
      },
    ),
  createWorkspace: (name: string, context: ContextHeaders) =>
    request<WorkspaceSummary>(
      `/organizations/${context.organizationId}/workspaces`,
      { method: 'POST', body: JSON.stringify({ name }) },
      { organizationId: context.organizationId },
    ),
};
