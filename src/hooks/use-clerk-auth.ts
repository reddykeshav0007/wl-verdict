import { type UseAuthReturn, useAuth as useClerkAuthReact } from "@clerk/clerk-react";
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
  signOut: UseAuthReturn["signOut"];
  signIn: (args: {
    emailAddressId?: string;
    strategy?: string;
    code?: string;
  }) => Promise<void>;
  fetchConvexToken: (args: { forceRefreshToken: boolean }) => Promise<string | null>;
};

function buildClerkUser(clerk: UseAuthReturn["user"]): ClerkBackedAuthShape["user"] | null {
  if (!clerk) return null;
  return {
    _id: clerk.id,
    email: clerk.emailAddresses.find(
      ({ verification }) => verification.status === "verified",
    )?.emailAddress ??
      clerk.emailAddresses[0]?.emailAddress ??
      null,
    name: [clerk.firstName, clerk.lastName]
      .filter(Boolean)
      .join(" ") || null,
    image: clerk.imageUrl,
    role: null,
    username: clerk.username,
  };
}

export function useClerkAuthShape(): ClerkBackedAuthShape {
  const clerk: UseAuthReturn = useClerkAuthReact();

  const user = useMemo<ClerkBackedAuthShape["user"] | null>(
    () => buildClerkUser(clerk.user),
    [clerk.user],
  );

  const signIn = useCallback<ClerkBackedAuthShape["signIn"]>(
    async (args) => {
      await clerk.createEmailLink({
        emailAddressId: args.emailAddressId ?? "",
      });
      if (args.strategy && args.code) {
        await clerk.createEmailLink({
          emailAddressId: args.emailAddressId ?? "",
        });
      }
    },
    [clerk, clerk.createEmailLink],
  );

  const fetchConvexToken = useCallback(
    async (args: { forceRefreshToken: boolean }): Promise<string | null> => {
      try {
        return await clerk.getToken({
          template: "convex",
          skipCache: args.forceRefreshToken,
        });
      } catch {
        return null;
      }
    },
    [clerk.getToken],
  );

  return useMemo<ClerkBackedAuthShape>(
    () => ({
      isLoading: clerk.isLoaded === false,
      isAuthenticated: clerk.isSignedIn === true,
      user: user ?? {
        _id: undefined,
        email: null,
        name: null,
        image: null,
        role: null,
        username: null,
      },
      signOut: clerk.signOut,
      signIn,
      fetchConvexToken,
    }),
    [
      clerk.isLoaded,
      clerk.isSignedIn,
      user,
      clerk.signOut,
      signIn,
      fetchConvexToken,
    ],
  );
}
