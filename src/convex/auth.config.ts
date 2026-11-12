import { type AuthConfig } from "convex/server";

/**
 * Clerk as an OIDC provider for Convex.
 *
 * Convex discovers the signing keys from
 * `${domain}/.well-known/openid-configuration`, so no manual JWKS URL or
 * algorithm is needed. `applicationID` must match the `aud` claim of the Clerk
 * JWT template named "convex" — the template the client requests with
 * `getToken({ template: "convex" })`.
 *
 * `CLERK_ISSUER` is the Clerk Frontend API URL of the instance:
 *   development: https://star-cattle-547.clerk.accounts.dev
 * It is set per deployment (`bunx convex env set CLERK_ISSUER ...`), so
 * production must provide its own Clerk instance instead of inheriting this
 * one. Missing value fails loudly rather than silently trusting a test issuer.
 */
const clerkDomain = process.env.CLERK_ISSUER;

if (!clerkDomain) {
  throw new Error(
    "CLERK_ISSUER is not set on this Convex deployment. Set it to the Clerk " +
      "Frontend API URL, e.g. https://star-cattle-547.clerk.accounts.dev",
  );
}

export default {
  providers: [
    {
      domain: clerkDomain,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
