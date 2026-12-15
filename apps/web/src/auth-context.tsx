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

function storedValue(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storeValue(key: string, value: string | null): void {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    // Storage can be unavailable; the in-memory selection still works.
  }
}

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [workspaces, setWorkspaces] = useState<Array<{ id: string; name: string }>>([]);
  // The selected scope survives a reload; it is only a preference, and every
  // request is still re-authorized by the server.
  const [activeOrganizationId, setActiveOrganizationId] = useState<string | null>(() =>
    storedValue('atlas.activeOrganizationId'),
  );
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(() =>
    storedValue('atlas.activeWorkspaceId'),
  );

  useEffect(() => {
    storeValue('atlas.activeOrganizationId', activeOrganizationId);
  }, [activeOrganizationId]);
  useEffect(() => {
    storeValue('atlas.activeWorkspaceId', activeWorkspaceId);
  }, [activeWorkspaceId]);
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
      const keepWorkspace = preferred?.id === activeOrganizationId ? activeWorkspaceId : null;
      setActiveOrganizationId(preferred?.id ?? null);
      if (!keepWorkspace) setActiveWorkspaceId(null);
      setWorkspaces([]);
      setStatus('authenticated');
      await refreshAccess(
        preferred
          ? {
              organizationId: preferred.id,
              ...(keepWorkspace ? { workspaceId: keepWorkspace } : {}),
            }
          : {},
      );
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

  const loadWorkspaces = useCallback(
    async (organizationId: string, selectedWorkspaceId: string | null) => {
      try {
        const result = await api.workspaces({ organizationId });
        const mapped = result.workspaces.map((workspace) => ({
          id: workspace.id,
          name: workspace.name,
        }));
        setWorkspaces(mapped);
        // A stored workspace that no longer exists (or belongs to another
        // organisation) is discarded rather than sent to the server.
        if (
          selectedWorkspaceId &&
          !mapped.some((workspace) => workspace.id === selectedWorkspaceId)
        ) {
          setActiveWorkspaceId(null);
        }
      } catch {
        setWorkspaces([]);
      }
    },
    [],
  );

  useEffect(() => {
    if (status === 'authenticated' && activeOrganizationId) {
      void loadWorkspaces(activeOrganizationId, activeWorkspaceId);
    }
  }, [status, activeOrganizationId, activeWorkspaceId, loadWorkspaces]);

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
  // A stable object is required: pages use these headers as effect/callback
  // dependencies, and a fresh object on every render caused a fetch loop.
  return useMemo(() => {
    const headers: ContextHeaders = {};
    if (activeOrganizationId) headers.organizationId = activeOrganizationId;
    if (activeWorkspaceId) headers.workspaceId = activeWorkspaceId;
    return headers;
  }, [activeOrganizationId, activeWorkspaceId]);
}
