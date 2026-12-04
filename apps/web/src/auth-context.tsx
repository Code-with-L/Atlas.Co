import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type JSX,
  type ReactNode,
} from 'react';
import {
  ApiError,
  api,
  type AuthContextInfo,
  type OrganizationSummary,
  type SessionInfo,
} from './api.js';

export type SessionStatus = 'loading' | 'anonymous' | 'authenticated';

interface AuthState {
  status: SessionStatus;
  error: string | null;
  reference: string | null;
  session: SessionInfo | null;
  organizations: OrganizationSummary[];
  activeOrganizationId: string | null;
  activeWorkspaceId: string | null;
  refresh: () => Promise<void>;
  adoptAuthContext: (context: AuthContextInfo) => void;
  selectOrganization: (id: string) => void;
  selectWorkspace: (id: string) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState<string | null>(null);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus('loading');
    setError(null);
    setReference(null);
    try {
      const current = await api.session();
      if (!current.hasSession) {
        setStatus('anonymous');
        setSession(null);
        setOrganizations([]);
        return;
      }
      const [identity, list] = await Promise.all([api.me(), api.organizations()]);
      setSession(identity);
      setOrganizations(list.organizations);
      setActiveOrganizationId((previous) =>
        list.organizations.some((organization) => organization.id === previous)
          ? previous
          : (list.organizations[0]?.id ?? null),
      );
      setActiveWorkspaceId(null);
      setStatus('authenticated');
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        setStatus('anonymous');
        setSession(null);
        setOrganizations([]);
        return;
      }
      setError('Your session could not be checked.');
      setReference(caught instanceof ApiError ? (caught.reference ?? null) : null);
      setStatus('anonymous');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const adoptAuthContext = useCallback((context: AuthContextInfo) => {
    setStatus('authenticated');
    setOrganizations(
      context.organizations.map((organization) => ({
        id: organization.id,
        name: organization.name,
        slug: '',
      })),
    );
    setActiveOrganizationId(context.organizations[0]?.id ?? null);
    setActiveWorkspaceId(context.organizations[0]?.workspaces[0]?.id ?? null);
  }, []);

  const selectOrganization = useCallback((id: string) => {
    setActiveOrganizationId(id);
    setActiveWorkspaceId(null);
  }, []);

  const selectWorkspace = useCallback((id: string) => {
    setActiveWorkspaceId(id);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setStatus('anonymous');
      setSession(null);
      setOrganizations([]);
      setActiveOrganizationId(null);
      setActiveWorkspaceId(null);
    }
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      status,
      error,
      reference,
      session,
      organizations,
      activeOrganizationId,
      activeWorkspaceId,
      refresh,
      adoptAuthContext,
      selectOrganization,
      selectWorkspace,
      signOut,
    }),
    [
      status,
      error,
      reference,
      session,
      organizations,
      activeOrganizationId,
      activeWorkspaceId,
      refresh,
      adoptAuthContext,
      selectOrganization,
      selectWorkspace,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}

export function useContextHeaders(): { organizationId?: string; workspaceId?: string } {
  const { activeOrganizationId, activeWorkspaceId } = useAuth();
  const headers: { organizationId?: string; workspaceId?: string } = {};
  if (activeOrganizationId) headers.organizationId = activeOrganizationId;
  if (activeWorkspaceId) headers.workspaceId = activeWorkspaceId;
  return headers;
}
