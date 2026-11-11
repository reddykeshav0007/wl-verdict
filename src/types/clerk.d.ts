// Type references only. The installed package in this project is
// @clerk/clerk-react, which re-exports Clerk React types and hooks. We import
// from it directly rather than assuming @clerk/react is available.

export type {
  User,
  UseAuthReturn,
  ClerkProviderProps,
} from "@clerk/clerk-react";
