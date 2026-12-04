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
  type AccessSummary,
  type AuthContextInfo,
  type ContextHeaders,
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
  workspaces: Array<{ id: string; name: string }>;
  activeOrganizationId: string | null;
  activeWorkspaceId: string | null;
  access: AccessSummary | null;
  accessLoading: boolean;
  accessError: string | null;
  refresh: () => Promise<void>;
  refreshAccess: (context?: ContextHeaders) => Promise<void>;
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
  const [workspaces, setWorkspaces] = useState<Array<{ id: string; name: string }>>([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState<string | null>(null);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [access, setAccess] = useState<AccessSummary | null>(null);
  const [accessLoading, setAccessLoading] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  const clearSessionState = useCallback(() => {
    setSession(null);
    setOrganizations([]);
    setWorkspaces([]);
    setActiveOrganizationId(null);
    setActiveWorkspaceId(null);
    setAccess(null);
    setAccessError(null);
    setStatus('anonymous');
  }, []);

  const refreshAccess = useCallback(
    async (context?: ContextHeaders) => {
      setAccessLoading(true);
      setAccessError(null);
      try {
        const result = await api.access(context ?? {});
        setAccess(result);
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 401) {
          clearSessionState();
          return;
        }
        setAccessError('Navigation could not be loaded.');
      } finally {
        setAccessLoading(false);
      }
    },
    [clearSessionState],
  );

  const refresh = useCallback(async () => {
    setStatus('loading');
    setError(null);
    setReference(null);
    try {
      const current = await api.session();
      if (!current.hasSession) {
        clearSessionState();
        return;
      }
      const [identity, list] = await Promise.all([api.me(), api.organizations()]);
      setSession(identity);
      setOrganizations(list.organizations);
      const preferred =
        list.organizations.find((organization) => organization.id === activeOrganizationId) ??
        list.organizations[0];
      setActiveOrganizationId(preferred?.id ?? null);
      setActiveWorkspaceId(null);
      setWorkspaces([]);
      setStatus('authenticated');
      await refreshAccess(preferred ? { organizationId: preferred.id } : {});
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        clearSessionState();
        return;
      }
      setError('Your session could not be checked.');
      setReference(caught instanceof ApiError ? (caught.reference ?? null) : null);
      clearSessionState();
    }
  }, [activeOrganizationId, clearSessionState, refreshAccess]);

  useEffect(() => {
    void refresh();
  }, []); // Initial session resolution only; subsequent refreshes are explicit.

  const adoptAuthContext = useCallback(
    (context: AuthContextInfo) => {
      setStatus('authenticated');
      setOrganizations(
        context.organizations.map((organization) => ({
          id: organization.id,
          name: organization.name,
          slug: '',
        })),
      );
      const preferred = context.organizations[0];
      setActiveOrganizationId(preferred?.id ?? null);
      setActiveWorkspaceId(preferred?.workspaces[0]?.id ?? null);
      setWorkspaces(preferred?.workspaces ?? []);
      void refreshAccess(preferred ? { organizationId: preferred.id } : {});
    },
    [refreshAccess],
  );

  const selectOrganization = useCallback(
    (id: string) => {
      setActiveOrganizationId(id);
      setActiveWorkspaceId(null);
      setWorkspaces([]);
      void refreshAccess({ organizationId: id });
    },
    [refreshAccess],
  );

  const selectWorkspace = useCallback(
    (id: string) => {
      setActiveWorkspaceId(id);
      void refreshAccess({ organizationId: activeOrganizationId ?? undefined, workspaceId: id });
    },
    [activeOrganizationId, refreshAccess],
  );

  const loadWorkspaces = useCallback(async (organizationId: string) => {
    try {
      const result = await api.workspaces({ organizationId });
      setWorkspaces(
        result.workspaces.map((workspace) => ({ id: workspace.id, name: workspace.name })),
      );
    } catch {
      setWorkspaces([]);
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated' && activeOrganizationId) {
      void loadWorkspaces(activeOrganizationId);
    }
  }, [status, activeOrganizationId, loadWorkspaces]);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const value = useMemo<AuthState>(
    () => ({
      status,
      error,
      reference,
      session,
      organizations,
      workspaces,
      activeOrganizationId,
      activeWorkspaceId,
      access,
      accessLoading,
      accessError,
      refresh,
      refreshAccess,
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
      workspaces,
      activeOrganizationId,
      activeWorkspaceId,
      access,
      accessLoading,
      accessError,
      refresh,
      refreshAccess,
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

export function useContextHeaders(): ContextHeaders {
  const { activeOrganizationId, activeWorkspaceId } = useAuth();
  const headers: ContextHeaders = {};
  if (activeOrganizationId) headers.organizationId = activeOrganizationId;
  if (activeWorkspaceId) headers.workspaceId = activeWorkspaceId;
  return headers;
}
