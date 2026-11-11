declare module "@clerk/clerk-react" {
  export interface User {
    id: string;
    emailAddresses: readonly UserEmailAddress[];
    firstName: string | null;
    lastName: string | null;
    username: string | null;
    imageUrl: string | null;
    roles: { roles: readonly string[] };
    createdAt: number;
    updatedAt: number;
  }

  export interface UserEmailAddress {
    id: string;
    emailAddress: string;
    verification: {
      status: "verified" | "pending" | "sent" | "failed";
      strategy: string;
    };
  }

  export interface UseAuthReturn {
    isLoaded: boolean;
    isSignedIn: boolean;
    user: User | null;
    getToken: (args: { template?: string; skipCache?: boolean }) => Promise<string | null>;
    signOut: () => Promise<void>;
    createOAuthAccount: (args: { strategy: string; identifier: string }) => Promise<void>;
    createEmailLink: (args: { emailAddressId: string }) => Promise<string>;
    createMagicLink: (args: { emailAddressId: string }) => Promise<string>;
  }

  export function useAuth(): UseAuthReturn;

  export function ClerkProvider(props: {
    publishableKey: string;
    children: React.ReactNode;
  }): JSX.Element;
}

export {};
