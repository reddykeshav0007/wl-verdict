import {
  AuthBridgeContext,
  unconfiguredAuthState,
  useClerkLiveAuthShape,
} from "@/hooks/use-clerk-auth";
import { ClerkProvider } from "@clerk/clerk-react";
import type { ReactNode } from "react";

function ClerkLiveBridge({ children }: { children: ReactNode }) {
  const value = useClerkLiveAuthShape();
  return (
    <AuthBridgeContext.Provider value={value}>
      {children}
    </AuthBridgeContext.Provider>
  );
}

export function AuthBridge({
  publishableKey,
  children,
}: {
  publishableKey: string;
  children: ReactNode;
}) {
  if (!publishableKey) {
    return (
      <AuthBridgeContext.Provider value={unconfiguredAuthState}>
        {children}
      </AuthBridgeContext.Provider>
    );
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      afterSignOutUrl="/"
      signInUrl="/auth"
      signUpUrl="/auth"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
    >
      <ClerkLiveBridge>{children}</ClerkLiveBridge>
    </ClerkProvider>
  );
}
