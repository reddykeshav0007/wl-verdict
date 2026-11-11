import { type AuthConfig } from "convex/server";

const clerkIssuer =
  process.env.CLERK_ISSUER ?? process.env.NEXT_PUBLIC_CLERK_ISSUER ?? "";

export default {
  providers: [
    {
      type: "customJwt",
      issuer: clerkIssuer,
      applicationID: "convex",
      jwks: `${clerkIssuer}/.well-known/jwks.json`,
      algorithm: "RS256",
    } as const satisfies AuthConfig["providers"][number],
  ],
} satisfies AuthConfig;
