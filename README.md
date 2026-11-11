# W/L

**Every idea gets a verdict.**

W/L is a global platform where people pitch startup ideas and the internet decides whether they deserve to exist. **W** means _I'd build this_. **L** means _I don't believe it will work_. Every idea has a public, shareable page, a live W/L split and a discussion thread. The loop is **Pitch → Discover → Vote → Discuss**.

---

## Backend note (read this first)

The build brief asked for Supabase. This project runs inside Freebuff Web, which provisions and hosts **Convex** (database, server functions and authentication) and does not provide Supabase credentials or a way to write them into the environment. Rather than ship a mockup, Version 1 is wired to the real, working Convex backend: real accounts, real ideas, real votes, real comments, server-enforced rules and live subscriptions.

Nothing pretends Supabase is connected. For teams that want to export the product to a dedicated Supabase project, the requested schema, constraints, triggers and Row Level Security policies are included as an exact SQL migration:

```
supabase/migrations/0001_init.sql
```

That migration is a reference export. The React app's data layer imports `convex/react`, so moving to Supabase means replacing `src/convex/*` calls with Supabase queries/RPCs — the UI components take plain data and do not depend on Convex internals beyond the generated types. No service-role key exists in this repository or in frontend code.

---

## What Version 1 includes

- **Explore homepage** — editorial hero, real platform counts, trending feed, how-it-works, and a prominent "Pitch an idea" CTA.
- **Feeds** — Trending, New, Controversial, Top W and Top L sorts, plus dedicated `/trending`, `/new` and `/controversial` pages.
- **Categories & search** — 12 categories across feeds; full-text search over titles, pitches, descriptions and categories, plus people search.
- **Accounts** — email one-time-code sign-in (new emails create an account), guest sessions, persistent sessions and sign-out. Google OAuth is supported once credentials are configured (see below).
- **Idea submission** — title, short pitch, full description, category, optional website. Authentication required, validated and sanitised server-side, unique slugs, rate limited.
- **Idea pages** — shareable `/idea/:slug` URLs, full pitch, author, live verdict panel, voting, sharing, reporting and comments.
- **Voting** — W/L with one active vote per person per idea, vote switching, live percentages and totals, database-level duplicate prevention, optimistic-feeling animated feedback.
- **Comments** — authenticated posting, editing and deleting your own comments, reporting others, moderation removal, rate limiting and empty states.
- **Profiles** — public profile at `/profile/:username` with bio, join date, real counts and the ideas they pitched.
- **Dashboard** — your pitched ideas, verdict totals, votes cast, profile editing and idea editing.
- **Moderation** — admin-only reports queue, hide/restore ideas, remove comments, resolve or dismiss reports. Admin status is server-side only.

Not in Version 1 (per scope): leaderboards, notifications, messaging, subscriptions, payments, AI features, marketplaces.

---

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4 + shadcn/ui primitives
- Framer Motion (reduced-motion aware)
- Lucide React icons
- **Convex** for database, server functions, full-text search and counters
- **Convex Auth** for email-code and guest sessions

---

## Run locally

```bash
bun install
bun convex dev --once     # push functions and regenerate types (non-interactive)
bun run dev
```

The Freebuff preview runs the dev server and Convex process for you; do not start either manually in this environment.

Environment variables (managed by the host, see `.env.example`):

| Variable | Purpose |
| --- | --- |
| `VITE_CONVEX_URL` | Client Convex deployment URL |
| `CONVEX_DEPLOYMENT` | Deployment slug used by the Convex CLI |
| `CONVEX_SITE_URL` | Required by Convex Auth's OIDC discovery |
| `VLY_INTEGRATION_KEY` | Server-side key used by the email-code sender (set by Freebuff) |

Never put service-role keys, `VLY_INTEGRATION_KEY`, or OAuth secrets in a `VITE_` variable.

---

## Authentication

Email codes are already configured through `src/convex/auth/emailOtp.ts`. Enter an email, receive a six-digit code, verify. First sign-in creates the account and a public profile handle automatically. "Continue as guest" creates an anonymous session for voting and commenting.

### Enabling Google OAuth

Google credentials are not present in this deployment, so no Google button is shown. To enable it:

1. Create an OAuth 2.0 client in Google Cloud Console with the redirect URI
   `https://<your-deployment>.convex.site/api/auth/callback/google`.
2. Add the provider in `src/convex/auth.ts`:
   ```ts
   import { Google } from "@convex-dev/auth/providers/Google";
   // providers: [emailOtp, Anonymous, Google]
   ```
3. Set the secrets on the Convex deployment (server-side only):
   ```bash
   npx convex env set AUTH_GOOGLE_ID <client-id>
   npx convex env set AUTH_GOOGLE_SECRET <client-secret>
   ```
4. Redeploy the backend, then add a "Continue with Google" button that calls
   `signIn("google", { redirectTo: "/" })`.

---

## Moderation & admin access

Admin is a server-side role on the auth-managed `users` document. There is **no mutation that lets a user write their own role**, so profile updates cannot escalate privileges.

To create the first admin: open the Convex dashboard → **Data** → `users` → find your account → set `role` to `"admin"`. The Moderation link appears in the account menu on the next load.

Admin tools: `/admin` (open reports queue, hide/restore ideas, remove comments, resolve/dismiss reports).

For Supabase, the equivalent is `auth.users.app_metadata.role = "admin"`, read by the `is_admin()` SQL function. Never store roles in the editable `profiles` table.

---

## Data model

Convex tables in `src/convex/schema.ts`:

- `users` — auth-managed identity + server-only `role`
- `profiles` — unique username, display name, bio, avatar URL
- `ideas` — title, slug, pitch, description, category, website, status, denormalised `wVotes` / `lVotes` / `commentCount`, `lastActivityAt`, `searchText`
- `votes` — unique `(ideaId, userId)` pair, `voteType` `W` | `L`
- `comments` — idea, author, sanitised content
- `reports` — reporter, target type/id, reason, details, status
- `stats` — single-row global counters for honest homepage numbers

Vote writes read `votes.by_idea_user` and update the idea's counters inside one serialisable mutation, so concurrent double-clicks or duplicate requests collapse into a single vote. A vote switch adjusts both counters atomically. There is no client-side vote count anywhere.

Comments and ideas are sanitised (tags and control characters stripped), length-checked and rate limited per account inside mutations. Reads are scoped: hidden ideas are only readable by their author or an admin.

The SQL migration mirrors this model with `check` constraints, cascading foreign keys, a `unique (idea_id, user_id)` constraint, indexes for feeds/search and full RLS.

---

## Ranking formulas

All ranking is server-side in `src/convex/ranking.ts`, driven by `RANKING_CONFIG`. Percentages are W / (W + L) and its complement; the total is always displayed.

- **Trending** — `(1 + votes + 7 × comments) / (hoursSinceLastActivity + 3) ^ 1.4`. Time decay keeps old ideas from trending forever; comments weigh more than votes; the base of 1 keeps brand-new ideas discoverable.
- **Controversial** — `closeness × sample`, where `closeness = 1 − |W% − 50%| / 50%` and `sample = total / (total + 20)`. Ideas with fewer than 8 votes are excluded so a three-vote coin flip cannot top the page.
- **Top W / Top L** — Bayesian-adjusted win rate: `(W + 25 × 0.5) / (total + 25)`. A 5-vote idea at 100% cannot outrank a 200-vote idea at 90%. Top W requires at least one W vote; Top L requires at least one L vote and sorts on the inverse.

Ranked feeds evaluate a bounded window of the most recent 500 published ideas for predictable performance. `candidateWindow` is configurable; at larger scale, move the score into a denormalised column maintained by mutations.

---

## SEO and sharing

- `index.html` sets title, description, canonical, Open Graph and Twitter tags for wl.online.
- `src/lib/seo.ts` updates the same tags per route (ideas use their own title and pitch).
- `scripts/generate-og.mjs` renders `public/og.png` (1200×630) with no external image toolchain. Regenerate with `node scripts/generate-og.mjs`.
- `public/robots.txt` and `public/sitemap.xml` cover the static routes.
- `src/convex/http.ts` exposes a dynamic `/sitemap.xml` built from published ideas. Route that path to the Convex deployment, or keep the static file, once a domain is attached.
- Idea URLs are shareable and include copy-link and X share actions.

**wl.online is not connected by this build.** Canonical/OG URLs point at it as the intended origin; update `index.html`, `src/lib/seo.ts`, `src/convex/http.ts` and `public/sitemap.xml` if you deploy elsewhere. Idea-specific OG images are not generated — every share uses the static W/L card.

---

## Deployment

1. `npx convex deploy` for the production Convex deployment; note its URL and site URL.
2. Set `VITE_CONVEX_URL` in the frontend host, plus `CONVEX_SITE_URL` and `SITE_URL` on the Convex deployment.
3. Deploy `dist/` to Vercel/Netlify with SPA rewrites (`/* → /index.html`).
4. Attach `wl.online`, then update canonical URLs and point `/sitemap.xml` at the Convex HTTP action if you want idea URLs indexed.
5. Add Google OAuth and admin roles as described above.

---

## Verification status

Executed against the live development backend:

- `bunx convex dev --once` — schema, indexes, search index and all functions deploy.
- `bunx tsc -b --noEmit` — clean.
- `bun run build` — production build succeeds.
- `bunx eslint src --quiet` — application code is clean; two pre-existing errors remain in the unused shadcn `carousel` and `sidebar` primitives, which this app does not import.
- Headless Chromium click-through at 1280px and 390px:
  - public feeds, empty/404/missing-idea/search states, signed-out gates;
  - guest sign-in returning to the requested page, idea submission, W vote, switch to L, persistence after reload;
  - a second user's vote aggregating live, duplicate votes remaining single, forbidden cross-user edits/deletes rejected by the server, role escalation rejected;
  - comment create/edit/delete, own-vs-other control visibility, idea edit preserving slug and verdict, report plus duplicate-report rejection;
  - non-admin blocked from `/admin` in the UI and by the server query;
  - mobile homepage, feed, idea, auth, dashboard, submit and profile screens without horizontal overflow; mobile sheet closes on navigation.
- Real email OTP delivery through a disposable inbox: code delivered, six-digit input accepted, account created, and a returning sign-in succeeded.
- Dynamic `/sitemap.xml` on the Convex site URL, static sitemap/robots, canonical tag and `og.png` all respond.
- All test ideas, votes, comments, reports and test accounts were deleted afterwards; counters return zero and the dynamic sitemap contains only static routes.

Not verified, and therefore not claimed:

- Pixel-level visual review. Screenshots were captured, but this environment cannot render them back to the agent; layout and horizontal overflow were checked programmatically instead.
- Admin moderation actions (hide/restore, remove comment, resolve report). Assigning the admin role requires the Convex dashboard, so only the non-admin rejection paths were exercised.
- Google OAuth (no credentials configured), custom domain (wl.online does not resolve), and a production Convex deployment (this dev deployment is the only one in use).
- Load testing, formal accessibility audit, and timed loading-state measurements.

Before public launch:

1. Attach wl.online and update canonical/sitemap origins if the final domain differs.
2. Create a production Convex deployment, set its environment variables, deploy `dist/` with SPA rewrites, and point `/sitemap.xml` at the Convex HTTP action.
3. Configure Google OAuth if required, and assign the first admin role in the Convex dashboard.
4. Set the branded app/sender name before launch. The gateway currently names the email sender after the platform project (`VLY_APP_NAME`), so the sign-in subject reads "good-times-lead" rather than W/L.
5. Do a manual visual pass on real devices and test social share previews. Idea metadata is set client-side, so crawlers that do not execute JavaScript will only see the static share card.
6. Assign and exercise the admin role once against the final data set.

---

## Project map

```
src/
  convex/           schema, ideas, votes, comments, profiles, reports, admin, ranking, seo
  components/
    idea/           IdeaCard, IdeaFeed, VoteButtons, VerdictBar, EditIdeaDialog
    comments/       Comments
    site/           AppShell, SiteHeader, SiteFooter, Brand, SearchDialog, UserAvatar
    ui/             shadcn primitives
  pages/            Landing, FeedPage, IdeaDetail, SubmitIdea, Search, Profile,
                    Dashboard, Admin, Auth, NotFound
  lib/              categories, formatting, SEO, error helpers
supabase/
  migrations/       0001_init.sql (reference export, RLS included)
scripts/
  generate-og.mjs   static share card generator
```

Design language: warm paper background, charcoal ink, hairline borders, editorial serif headlines, restrained green only for W and red only for L, no shadows, no gradients, no glow.
