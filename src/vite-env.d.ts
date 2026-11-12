/// <reference types="vite/client" />

// Vite only exposes variables prefixed with `VITE_` to the browser. Any key
// added in the API Keys UI must use these exact names to reach `import.meta.env`.
interface ImportMetaEnv {
  readonly VITE_CONVEX_URL: string;
  readonly VITE_CONVEX_SITE_URL?: string;

  /**
   * Clerk publishable key (public by design, safe in the client bundle).
   * Must be stored under this exact name, e.g. `pk_test_...`.
   */
  readonly VITE_CLERK_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
