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
  const clerkAny = clerk as unknown as {
    user?: ClerkInstalledUser | null;
    isLoaded: boolean;
    isSignedIn: boolean;
    signOut: () => Promise<void>;
    getToken: (args: { template?: string; skipCache?: boolean }) => Promise<string | null>;
    createEmailLink: (args: { emailAddressId: string }) => Promise<string>;
  };

  const user = useMemo<ClerkBackedAuthShape["user"]>(
    () => buildUserFromClerk(clerkAny.user ?? null),
    [clerkAny.user],
  );

  const signIn = useCallback<ClerkBackedAuthShape["signIn"]>(
    async (args) => {
      if (args.emailAddressId) {
        await clerkAny.createEmailLink({ emailAddressId: args.emailAddressId });
      }
      if (args.strategy && args.code) {
        await clerkAny.createEmailLink({ emailAddressId: args.emailAddressId ?? "" });
      }
    },
    [clerkAny],
  );

  const fetchConvexToken = useCallback(
    async (args: { forceRefreshToken: boolean }): Promise<string | null> => {
      try {
        return await clerkAny.getToken({
          template: "convex",
          skipCache: args.forceRefreshToken,
        });
      } catch {
        return null;
      }
    },
    [clerkAny.getToken],
  );

  return useMemo<ClerkBackedAuthShape>(
    () => ({
      isLoading: clerkAny.isLoaded === false,
      isAuthenticated: clerkAny.isSignedIn === true,
      user,
      signOut: clerkAny.signOut,
      signIn,
      fetchConvexToken,
    }),
    [
      clerkAny.isLoaded,
      clerkAny.isSignedIn,
      user,
      clerkAny.signOut,
      signIn,
      fetchConvexToken,
    ],
  );
}
