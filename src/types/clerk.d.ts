// Type references only. The real `@clerk/react` types are resolved from
// node_modules/@clerk/clerk-react (which re-exports from @clerk/react). We
// declare only the shapes the app currently references so TypeScript can type
// those usages without forcing a runtime import of the full Clerk API surface.

export type {
  User,
  UseAuthReturn,
  ClerkProviderProps,
} from "@clerk/react";

export type ClerkBackedAuthShape = {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: UseAuthReturn["user"];
  signOut: UseAuthReturn["signOut"];
  signIn: (args: {
    emailAddressId?: string;
    strategy?: string;
    code?: string;
  }) => Promise<void>;
  fetchConvexToken: (args: { forceRefreshToken: boolean }) => Promise<string | null>;
};
