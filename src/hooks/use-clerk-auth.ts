import { fetchWithClerkAuth, LEDGER_CHANGED_EVENT } from "@/lib/api";
import {
  useAuth as useClerkAuth,
  useUser,
} from "@clerk/clerk-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type ServerSessionUser = {
  clerkUserId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  role: "user" | "admin";
  status: "active" | "suspended";
  suspendedReason: string | null;
};

export type ClerkBackedAuthShape = {
  isConfigured: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  adminConfigured: boolean;
  user: {
    _id: string | undefined;
    email: string | null | undefined;
    name: string | null | undefined;
    image: string | null | undefined;
    role: "user" | "admin" | null | undefined;
    status: "active" | "suspended" | null | undefined;
    suspendedReason?: string | null | undefined;
    username?: string | null | undefined;
  };
  getToken: () => Promise<string | null>;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
};

export const unconfiguredAuthState: ClerkBackedAuthShape = {
  isConfigured: false,
  isLoading: false,
  isAuthenticated: false,
  adminConfigured: false,
  user: {
    _id: undefined,
    email: null,
    name: null,
    image: null,
    role: null,
    status: null,
    suspendedReason: null,
    username: null,
  },
  getToken: async () => null,
  refreshSession: async () => {},
  signOut: async () => {},
};

export const AuthBridgeContext = createContext<ClerkBackedAuthShape>(
  unconfiguredAuthState,
);

export function useClerkLiveAuthShape(): ClerkBackedAuthShape {
  const {
    isLoaded: authLoaded,
    isSignedIn,
    userId,
    getToken: clerkGetToken,
    signOut: clerkSignOut,
  } = useClerkAuth();
  const { isLoaded: userLoaded, user: clerkUser } = useUser();

  const [sessionState, setSessionState] = useState<{
    loadedForUserId: string | null;
    adminConfigured: boolean;
    user: ServerSessionUser | null;
  }>({
    loadedForUserId: null,
    adminConfigured: false,
    user: null,
  });

  const getToken = useCallback(async () => {
    if (!isSignedIn) return null;
    return clerkGetToken();
  }, [isSignedIn, clerkGetToken]);

  const loadServerSession = useCallback(
    async (signal?: AbortSignal) => {
      if (!authLoaded || !isSignedIn || !userId) return;
      try {
        const res = await fetchWithClerkAuth("/api/auth/session", getToken, {
          signal,
        });
        if (!res.ok) {
          if (!signal?.aborted) {
            setSessionState({
              loadedForUserId: userId,
              adminConfigured: false,
              user: null,
            });
          }
          return;
        }
        const data = (await res.json()) as {
          adminConfigured?: boolean;
          user?: ServerSessionUser | null;
        };
        if (signal?.aborted) return;
        setSessionState({
          loadedForUserId: userId,
          adminConfigured: Boolean(data.adminConfigured),
          user: data.user ?? null,
        });
      } catch {
        if (!signal?.aborted) {
          setSessionState({
            loadedForUserId: userId,
            adminConfigured: false,
            user: null,
          });
        }
      }
    },
    [authLoaded, isSignedIn, userId, getToken],
  );

  useEffect(() => {
    if (!authLoaded || !isSignedIn || !userId) return;
    const controller = new AbortController();
    const run = () => {
      fetchWithClerkAuth("/api/auth/session", getToken, {
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!res.ok) {
            if (!controller.signal.aborted) {
              setSessionState({
                loadedForUserId: userId,
                adminConfigured: false,
                user: null,
              });
            }
            return;
          }
          const data = (await res.json()) as {
            adminConfigured?: boolean;
            user?: ServerSessionUser | null;
          };
          if (controller.signal.aborted) return;
          setSessionState({
            loadedForUserId: userId,
            adminConfigured: Boolean(data.adminConfigured),
            user: data.user ?? null,
          });
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSessionState({
              loadedForUserId: userId,
              adminConfigured: false,
              user: null,
            });
          }
        });
    };
    run();
    const onLedgerChanged = () => {
      run();
    };
    window.addEventListener(LEDGER_CHANGED_EVENT, onLedgerChanged);
    return () => {
      controller.abort();
      window.removeEventListener(LEDGER_CHANGED_EVENT, onLedgerChanged);
    };
  }, [authLoaded, isSignedIn, userId, getToken]);

  const refreshSession = useCallback(async () => {
    await loadServerSession();
  }, [loadServerSession]);

  const serverUser =
    isSignedIn && userId && sessionState.loadedForUserId === userId
      ? sessionState.user
      : null;
  const adminConfigured =
    isSignedIn && userId && sessionState.loadedForUserId === userId
      ? sessionState.adminConfigured
      : false;
  const sessionLoading =
    Boolean(isSignedIn) &&
    Boolean(userId) &&
    sessionState.loadedForUserId !== userId;

  // Role and status come strictly from verified server session response — never client metadata.
  const user = useMemo<ClerkBackedAuthShape["user"]>(() => {
    if (!clerkUser) {
      return {
        _id: serverUser?.clerkUserId ?? userId ?? undefined,
        email: null,
        name: serverUser?.displayName ?? null,
        image: serverUser?.avatarUrl ?? null,
        role: serverUser?.role ?? null,
        status: serverUser?.status ?? null,
        suspendedReason: serverUser?.suspendedReason ?? null,
        username: serverUser?.username ?? null,
      };
    }

    const primaryEmail =
      clerkUser.primaryEmailAddress?.emailAddress ??
      clerkUser.emailAddresses?.[0]?.emailAddress ??
      null;
    const nameParts = [
      clerkUser.firstName?.trim() || null,
      clerkUser.lastName?.trim() || null,
    ].filter(Boolean);
    const fullName =
      serverUser?.displayName ||
      clerkUser.fullName?.trim() ||
      (nameParts.length > 0 ? nameParts.join(" ") : null);

    return {
      _id: clerkUser.id ?? userId ?? undefined,
      email: primaryEmail ? primaryEmail.toLowerCase() : null,
      name: fullName,
      image: serverUser?.avatarUrl ?? clerkUser.imageUrl ?? null,
      role: serverUser?.role ?? null,
      status: serverUser?.status ?? null,
      suspendedReason: serverUser?.suspendedReason ?? null,
      username: serverUser?.username ?? clerkUser.username ?? null,
    };
  }, [clerkUser, userId, serverUser]);

  const signOut = useCallback(async () => {
    setSessionState({
      loadedForUserId: null,
      adminConfigured: false,
      user: null,
    });
    await clerkSignOut({ redirectUrl: "/" });
  }, [clerkSignOut]);

  return useMemo<ClerkBackedAuthShape>(
    () => ({
      isConfigured: true,
      isLoading:
        !authLoaded ||
        (Boolean(isSignedIn) && (!userLoaded || (sessionLoading && !serverUser))),
      isAuthenticated: Boolean(isSignedIn),
      adminConfigured,
      user,
      getToken,
      refreshSession,
      signOut,
    }),
    [
      authLoaded,
      isSignedIn,
      userLoaded,
      sessionLoading,
      serverUser,
      adminConfigured,
      user,
      getToken,
      refreshSession,
      signOut,
    ],
  );
}

export function useClerkAuthShape(): ClerkBackedAuthShape {
  return useContext(AuthBridgeContext);
}
