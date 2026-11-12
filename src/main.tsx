import "@vly-ai/integrations";
import { Toaster } from "@/components/ui/sonner";
import { RequireAuth } from "@/components/RequireAuth";
import { AppShell } from "@/components/site/AppShell";
import { VlyToolbar } from "../vly-toolbar-readonly.tsx";
import { ClerkProvider } from "@clerk/clerk-react";
import React, { StrictMode, useEffect, lazy, Suspense } from "react";

import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { useAuth as useClerkAuth } from "@clerk/clerk-react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from "react-router";
import { Loader2 } from "lucide-react";
import "./index.css";

/**
 * Bridge the Clerk provider into Convex's auth-aware provider shape.
 *
 * `@convex-dev/auth/react` in this install exposes `ConvexAuthProvider` but
 * not `ConvexProviderWithClerk`. We therefore compose the providers ourselves:
 *
 *   - `<ClerkProvider>` supplies Clerk context.
 *   - `@clerk/clerk-react` `useAuth()` is Clerk-backed.
 *   - `ConvexProviderWithAuth` drives Convex's auth state from the Clerk-
 *     derived token stream.
 *
 * This keeps the Convex JWT flow tied to Clerk while using only the symbols
 * actually resolved from the installed packages.
 */
// This provider is a thin bridge so the app shell can keep using the same
// Convex auth state shape that the rest of the app already expects, while the
// real identity source is Clerk (see `src/hooks/use-clerk-auth.ts`).
//
// `@convex-dev/auth/react` in this install exposes `ConvexAuthProvider` but not
// `ConvexProviderWithClerk`. We therefore wrap Convex's
// `ConvexProviderWithAuth` ourselves and feed it the Clerk-backed token stream.
function ClerkBackedConvexAuthProvider(props: {
  children?: React.ReactNode;
  client: ConvexReactClient;
}) {
  return (
    <ConvexProviderWithClerk
      client={props.client}
      useAuth={useClerkAuth}
    >
      {props.children}
    </ConvexProviderWithClerk>
  );
}

// Lazy load route components for better code splitting
const Landing = lazy(() => import("./pages/Landing.tsx"));
const FeedPage = lazy(() => import("./pages/FeedPage.tsx"));
const IdeaDetail = lazy(() => import("./pages/IdeaDetail.tsx"));
const SubmitIdea = lazy(() => import("./pages/SubmitIdea.tsx"));
const SearchPage = lazy(() => import("./pages/Search.tsx"));
const ProfilePage = lazy(() => import("./pages/Profile.tsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.tsx"));
const Admin = lazy(() => import("./pages/Admin.tsx"));
const AuthPage = lazy(() => import("./pages/Auth.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

function RouteLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Loader2 className="size-5 animate-spin text-muted-foreground" />
    </div>
  );
}

/** Silent error boundary — if VlyToolbar crashes it renders nothing instead of
 *  crashing the whole app (e.g. hook errors in the browser runtime). */
class ToolbarErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: Error) {
    console.warn("[VlyToolbar] Caught error, toolbar disabled:", err.message);
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

/** Hard guard so runtime errors never leave the preview as a blank page. */
class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string; stack: string }
> {
  state = { hasError: false, message: "", stack: "" };
  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error.message || "Unknown runtime error",
      stack: error.stack || "",
    };
  }
  componentDidCatch(err: Error) {
    console.error("[Preview] Root crash:", err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
          <div className="max-w-lg text-center">
            <p className="text-sm font-semibold">Preview runtime error</p>
            <p className="mt-2 text-xs break-words text-muted-foreground">
              {this.state.message}
            </p>
            {this.state.stack && (
              <pre className="mt-3 max-h-40 overflow-auto rounded border border-border/60 p-2 text-left text-[10px] leading-4 text-muted-foreground/80">
                {this.state.stack}
              </pre>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

function RouteSyncer() {
  const location = useLocation();
  useEffect(() => {
    window.parent.postMessage(
      { type: "iframe-route-change", path: location.pathname },
      "*",
    );
  }, [location.pathname]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "navigate") {
        if (event.data.direction === "back") window.history.back();
        if (event.data.direction === "forward") window.history.forward();
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return null;
}

// Vite only exposes `VITE_`-prefixed variables to the browser, so the key must
// be stored under this exact name in the API Keys section.
const clerkPublishableKey =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim() ?? "";

if (!clerkPublishableKey) {
  console.error(
    "[Clerk] VITE_CLERK_PUBLISHABLE_KEY is not set. Add the publishable key " +
      "(pk_test_… / pk_live_…) under that exact name in the API Keys section, " +
      "then reload the preview so Vite re-reads the environment.",
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootErrorBoundary>
      <ToolbarErrorBoundary>
        <VlyToolbar />
      </ToolbarErrorBoundary>
      <ClerkProvider publishableKey={clerkPublishableKey}>
        <ClerkBackedConvexAuthProvider client={convex}>
          <BrowserRouter>
            <RouteSyncer />
            <Suspense fallback={<RouteLoading />}>
              <Routes>
                <Route element={<AppShell />}>
                  <Route path="/" element={<Landing />} />
                  <Route
                    path="/trending"
                    element={<FeedPage sort="trending" />}
                  />
                  <Route path="/new" element={<FeedPage sort="new" />} />
                  <Route path="/featured" element={<FeedPage sort="featured" />} />
                  <Route path="/top-w" element={<FeedPage sort="topW" />} />
                  <Route path="/top-l" element={<FeedPage sort="topL" />} />
                  <Route path="/idea/:slug" element={<IdeaDetail />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/profile/:username" element={<ProfilePage />} />
                  <Route
                    path="/submit"
                    element={
                      <RequireAuth
                        title="Sign in to pitch your idea"
                        description="Pitching requires an account so verdicts stay accountable. It takes one email code."
                      >
                        <SubmitIdea />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <RequireAuth
                        title="Sign in to see your ideas"
                        description="Your pitches, their verdicts and your public profile live here."
                      >
                        <Dashboard />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <RequireAuth
                        title="Sign in for moderation"
                        description="Moderation requires a signed-in moderator account."
                      >
                        <Admin />
                      </RequireAuth>
                    }
                  />
                  <Route path="*" element={<NotFound />} />
                </Route>
                <Route
                  path="/auth"
                  element={<AuthPage redirectAfterAuth="/dashboard" />}
                />
              </Routes>
            </Suspense>
          </BrowserRouter>
          <Toaster />
        </ClerkBackedConvexAuthProvider>
      </ClerkProvider>
    </RootErrorBoundary>
  </StrictMode>,
);
