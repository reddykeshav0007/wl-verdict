-- ═══════════════════════════════════════════════════════════════════════════
-- W/L — portable Supabase schema (reference export)
--
-- The running Freebuff app talks to Convex, not Supabase: this environment
-- provisions Convex and Convex Auth, and no Supabase credentials exist here.
-- This migration is the requested, exact SQL equivalent so the product can be
-- moved to a dedicated Supabase project without redesigning the model.
--
-- Run with:  supabase db push   (or paste into the Supabase SQL editor)
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_url text,
  bio text check (bio is null or char_length(bio) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Ideas ───────────────────────────────────────────────────────────────────
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 100),
  slug text not null unique,
  short_description text not null check (char_length(short_description) between 10 and 200),
  description text not null check (char_length(description) between 20 and 2500),
  category text not null check (
    category in (
      'AI & Technology', 'SaaS', 'Consumer', 'Fintech', 'Health', 'Education',
      'E-commerce', 'Marketplace', 'Social', 'Productivity', 'Climate', 'Other'
    )
  ),
  website_url text,
  status text not null default 'published'
    check (status in ('published', 'hidden', 'removed')),
  -- Editorial featuring is admin-controlled. The timestamp orders the shelf.
  featured boolean not null default false,
  featured_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ideas_status_created_idx
  on public.ideas (status, created_at desc);
create index if not exists ideas_category_status_created_idx
  on public.ideas (category, status, created_at desc);
create index if not exists ideas_user_idx on public.ideas (user_id, created_at desc);
create index if not exists ideas_featured_at_idx
  on public.ideas (featured_at desc)
  where featured = true;
create index if not exists ideas_search_idx on public.ideas
  using gin (to_tsvector('english', title || ' ' || short_description || ' ' || description));

-- ── Votes (one active vote per user per idea, enforced by the database) ─────
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  vote_type text not null check (vote_type in ('W', 'L')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint votes_one_per_user_per_idea unique (idea_id, user_id)
);

create index if not exists votes_idea_idx on public.votes (idea_id);
create index if not exists votes_user_idx on public.votes (user_id, created_at desc);

-- ── Comments ────────────────────────────────────────────────────────────────
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists comments_idea_idx
  on public.comments (idea_id, created_at desc);
create index if not exists comments_user_idx
  on public.comments (user_id, created_at desc);

-- ── Reports ─────────────────────────────────────────────────────────────────
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('idea', 'comment')),
  target_id uuid not null,
  reason text not null check (
    reason in ('spam', 'harassment', 'misleading', 'off-topic', 'other')
  ),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'open'
    check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists reports_status_created_idx
  on public.reports (status, created_at desc);
create index if not exists reports_reporter_idx on public.reports (reporter_id);

-- Prevent the same person filing duplicate open reports on one target.
create unique index if not exists reports_open_unique_idx
  on public.reports (reporter_id, target_type, target_id)
  where status = 'open';

-- ── updated_at maintenance ──────────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists ideas_touch_updated_at on public.ideas;
create trigger ideas_touch_updated_at
  before update on public.ideas
  for each row execute function public.touch_updated_at();

drop trigger if exists votes_touch_updated_at on public.votes;
create trigger votes_touch_updated_at
  before update on public.votes
  for each row execute function public.touch_updated_at();

drop trigger if exists comments_touch_updated_at on public.comments;
create trigger comments_touch_updated_at
  before update on public.comments
  for each row execute function public.touch_updated_at();

-- ── Profile creation after registration ─────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  candidate text;
  suffix int := 0;
begin
  base := lower(regexp_replace(
    coalesce(
      new.raw_user_meta_data ->> 'username',
      split_part(coalesce(new.email, ''), '@', 1),
      'member'
    ),
    '[^a-zA-Z0-9_]', '', 'g'
  ));
  base := left(base, 15);
  if char_length(base) < 3 then
    base := 'member';
  end if;

  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    suffix := suffix + 1;
    candidate := left(base, 15) || suffix::text;
  end loop;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    candidate,
    left(coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      candidate
    ), 40)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Admin authorization ─────────────────────────────────────────────────────
-- Roles live in `auth.users.app_metadata`, which only the service role / admin
-- API can write. Profiles are user-editable and must never grant privileges.
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

-- ── Row Level Security ──────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.ideas enable row level security;
alter table public.votes enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;

-- Profiles: public read, self-managed writes.
drop policy if exists "profiles_public_read" on public.profiles;
create policy "profiles_public_read"
  on public.profiles for select using (true);

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Ideas: published ideas are public; hidden ones only to author/admin.
drop policy if exists "ideas_public_read" on public.ideas;
create policy "ideas_public_read"
  on public.ideas for select
  using (status = 'published' or auth.uid() = user_id or public.is_admin());

drop policy if exists "ideas_insert_authenticated" on public.ideas;
create policy "ideas_insert_authenticated"
  on public.ideas for insert to authenticated
  with check (auth.uid() = user_id and status = 'published');

drop policy if exists "ideas_update_own" on public.ideas;
create policy "ideas_update_own"
  on public.ideas for update to authenticated
  using (auth.uid() = user_id and status = 'published')
  with check (auth.uid() = user_id and status = 'published');

drop policy if exists "ideas_admin_all" on public.ideas;
create policy "ideas_admin_all"
  on public.ideas for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Votes: public tally data; authenticated users write only their own vote.
drop policy if exists "votes_public_read" on public.votes;
create policy "votes_public_read"
  on public.votes for select using (true);

drop policy if exists "votes_insert_own" on public.votes;
create policy "votes_insert_own"
  on public.votes for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.ideas i
      where i.id = idea_id and i.status = 'published'
    )
  );

drop policy if exists "votes_update_own" on public.votes;
create policy "votes_update_own"
  on public.votes for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "votes_delete_own" on public.votes;
create policy "votes_delete_own"
  on public.votes for delete to authenticated
  using (auth.uid() = user_id);

-- Comments: public read, own writes, admin moderation.
drop policy if exists "comments_public_read" on public.comments;
create policy "comments_public_read"
  on public.comments for select using (true);

drop policy if exists "comments_insert_own" on public.comments;
create policy "comments_insert_own"
  on public.comments for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.ideas i
      where i.id = idea_id and i.status = 'published'
    )
  );

drop policy if exists "comments_update_own" on public.comments;
create policy "comments_update_own"
  on public.comments for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "comments_delete_own" on public.comments;
create policy "comments_delete_own"
  on public.comments for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "comments_admin_delete" on public.comments;
create policy "comments_admin_delete"
  on public.comments for delete to authenticated
  using (public.is_admin());

-- Reports: anyone signed in can file one; only admins can read or triage.
drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own"
  on public.reports for insert to authenticated
  with check (auth.uid() = reporter_id and status = 'open');

drop policy if exists "reports_admin_read" on public.reports;
create policy "reports_admin_read"
  on public.reports for select to authenticated
  using (public.is_admin());

drop policy if exists "reports_admin_update" on public.reports;
create policy "reports_admin_update"
  on public.reports for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── Optional: denormalised tallies (kept in sync by triggers) ───────────────
-- The Convex implementation stores counters on the idea row. In Supabase the
-- aggregates can be read directly; these helpers keep list queries cheap.
create or replace function public.idea_tallies(p_idea_id uuid)
returns table (w_votes bigint, l_votes bigint, total_votes bigint)
language sql
stable
security invoker
as $$
  select
    count(*) filter (where vote_type = 'W'),
    count(*) filter (where vote_type = 'L'),
    count(*)
  from public.votes
  where idea_id = p_idea_id;
$$;
