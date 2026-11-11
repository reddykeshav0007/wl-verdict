import { useAuth as useClerkAuth } from "@clerk/clerk-react";
import { useCallback, useMemo } from "react";

export type ClerkBackedAuthShape = {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: {
    _id: string | undefined;
    email: string | null | undefined;
    name: string | null | undefined;
    image: string | null | undefined;
    role: string | null | undefined;
    username?: string | null | undefined;
  };
  signOut: () => Promise<void>;
  signIn: (args: {
    emailAddressId?: string;
    strategy?: string;
    code?: string;
  }) => Promise<void>;
  fetchConvexToken: (args: { forceRefreshToken: boolean }) => Promise<string | null>;
};

type ClerkInstalledUser = {
  userId?: string;
  id?: string;
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  imageUrl?: string | null;
  emailAddresses?: readonly ClerkInstalledEmailAddress[];
  roles?: { roles: readonly string[] };
  createdAt?: number;
  updatedAt?: number;
};

type ClerkInstalledEmailAddress = {
  id: string;
  emailAddress: string;
  verification: {
    status: "verified" | "pending" | "sent" | "failed";
  };
};

function buildUserFromClerk(
  clerkUser: ClerkInstalledUser | null,
): ClerkBackedAuthShape["user"] {
  const empty = {
    _id: undefined,
    email: null,
    name: null,
    image: null,
    role: null,
    username: null,
  };

  if (!clerkUser) return empty;

  const emailAddresses = clerkUser.emailAddresses ?? [];
  const allEmails = emailAddresses.map((ea) => ea.emailAddress.toLowerCase());
  const verifiedEmail = emailAddresses
    .filter((ea) => ea.verification.status === "verified")
    .map((ea) => ea.emailAddress.toLowerCase())
    .sort()[0] ?? null;

  const nameParts = [
    clerkUser.firstName?.trim() ?? null,
    clerkUser.lastName?.trim() ?? null,
  ].filter(Boolean);
  const name = nameParts.length ? nameParts.join(" ") : null;

  return {
    _id: clerkUser.userId ?? clerkUser.id,
    email: verifiedEmail ?? (allEmails[0] ?? null),
    name,
    image: clerkUser.imageUrl ?? null,
    role: null,
    username: clerkUser.username ?? null,
  };
}

export function useClerkAuthShape(): ClerkBackedAuthShape {
  const clerk = useClerkAuth();

  const isLoaded = Boolean(
    (clerk as unknown as Record<string, unknown>).isLoaded ?? true,
  );
  const isSignedIn =
    ((clerk as unknown as Record<string, unknown>).isSignedIn as unknown) ===
      true ||
    String((clerk as unknown as Record<string, unknown>).isSignedIn) === "true";
  const clerkUser = (clerk as unknown as Record<string, unknown>).user as
    | ClerkInstalledUser
    | null
    | undefined;
  const clerkSignOut = (clerk as unknown as Record<string, unknown>).signOut as
    | (() => Promise<void>)
    | undefined;
  const clerkGetToken = (clerk as unknown as Record<string, unknown>).getToken as
    | ((args: unknown) => Promise<string | null>)
    | undefined;

  const user = useMemo<ClerkBackedAuthShape["user"]>(
    () => buildUserFromClerk(clerkUser ?? null),
    [clerkUser],
  );

  const signOut = useCallback<ClerkBackedAuthShape["signOut"]>(
    async () => {
      const signOutFn = clerkSignOut;
      if (typeof signOutFn !== "function") {
        throw new Error("Clerk signOut is not available.");
      }
      await signOutFn();
    },
    [clerkSignOut],
  );

  const signIn = useCallback<ClerkBackedAuthShape["signIn"]>(
    async (args) => {
      const maybeRedirectToSignIn =
        (clerk as unknown as Record<string, unknown>).redirectToSignIn ??
        (clerk as unknown as Record<string, unknown>).createEmailLink;

      if (typeof maybeRedirectToSignIn === "function") {
        const target =
          args.emailAddressId ??
          (typeof args.strategy === "string" && args.code
            ? args.emailAddressId
            : undefined);
        if (typeof target === "string" && target.length > 0) {
          await (maybeRedirectToSignIn as (arg: unknown) => Promise<void>)({
            emailAddressId: target,
          });
          return;
        }
        await (maybeRedirectToSignIn as () => Promise<void>)();
        return;
      }

      throw new Error(
        "Clerk sign-in is not wired in this environment yet. Configure Clerk email OTP or magic links, then update the sign-in hook.",
      );
    },
    [clerk],
  );

  const fetchConvexToken = useCallback(
    async (args: { forceRefreshToken: boolean }): Promise<string | null> => {
      if (typeof clerkGetToken !== "function") {
        return null;
      }
      try {
        const token = await clerkGetToken({
          template: "convex",
          skip_cache: args.forceRefreshToken,
        });
        return typeof token === "string" ? token : null;
      } catch {
        return null;
      }
    },
    [clerkGetToken],
  );

  return useMemo<ClerkBackedAuthShape>(
    () => ({
      isLoading: isLoaded === false,
      isAuthenticated: isSignedIn === true,
      user,
      signOut,
      signIn,
      fetchConvexToken,
    }),
    [
      isLoaded,
      isSignedIn,
      user,
      signOut,
      signIn,
      fetchConvexToken,
    ],
  );
}
