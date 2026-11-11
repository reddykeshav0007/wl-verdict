import type { ReactNode } from "react";

declare module "convex/react" {
  export type ConvexAuthState = {
    isLoading: boolean;
    isAuthenticated: boolean;
    isRefreshing: boolean;
  };

  export function useConvexAuth(): ConvexAuthState;

  export function ConvexProviderWithAuth(props: {
    children?: ReactNode;
    client: ConvexReactClient;
    useAuth: () => {
      isLoading: boolean;
      isAuthenticated: boolean;
      fetchAccessToken: (args: { forceRefreshToken: boolean }) => Promise<string | null>;
    };
  }): JSX.Element;
}

export {};
