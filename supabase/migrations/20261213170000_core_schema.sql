-- PAPA CONNECT · core schema (PRODUCT.md §4 Daten und Sync)
-- Principles:
--   * Every private table has RLS: a user only ever sees rows with user_id = auth.uid().
--   * No table about children. No free text from lessons is ever stored.
--   * The learning event log is append-only; XP and review schedule are written
--     exclusively by the SECURITY DEFINER function sync_learning_events().

-- ------------------------------------------------------------------ profiles
create table public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  locale       text not null default 'de' check (locale in ('de')),
  theme        text not null default 'system' check (theme in ('system', 'light', 'dark')),
  goals        text[] not null default '{}',
  learning_time text check (learning_time in ('morning', 'midday', 'evening', 'flexible')),
  contact_form text check (contact_form in ('phone', 'video', 'in_person', 'mixed')),
  reminders    jsonb not null default '{"enabled": false}'::jsonb
                 check (jsonb_typeof(reminders) = 'object' and octet_length(reminders::text) <= 512),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint goals_known check (
    goals <@ array['development_autonomy','listening','conversation','contact',
                   'emotional_safety','strengths','learning_support','conflict_patchwork']::text[]
  )
);
comment on table public.profiles is 'Erwachsenen-Profil. Keine Angaben über das Kind.';

alter table public.profiles enable row level security;
create policy "profiles: read own"   on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "profiles: update own" on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Profile row is created by the server when an account is created.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------ learning events
create table public.learning_events (
  user_id     uuid not null references auth.users (id) on delete cascade,
  id          uuid not null,                       -- client event id (outbox UUID)
  type        text not null check (type in (
                'lesson_started','choice_submitted','free_answer','transfer_done',
                'lesson_completed','lesson_skipped','mission_accepted','mission_reflected','review_graded')),
  lesson_id   smallint not null check (lesson_id between 1 and 100),
  payload     jsonb not null default '{}'::jsonb
                check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 256),
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  primary key (user_id, id)
);
comment on table public.learning_events is 'Append-only Lernereignisse. Payload enthält nur strukturierte Felder (z. B. quality, grade), niemals Freitext.';
create index learning_events_user_time on public.learning_events (user_id, occurred_at);

alter table public.learning_events enable row level security;
create policy "events: read own" on public.learning_events for select to authenticated using ((select auth.uid()) = user_id);
-- no insert/update/delete policy: writes only through sync_learning_events()

-- ------------------------------------------------------------------- reviews
create table public.reviews (
  user_id    uuid not null references auth.users (id) on delete cascade,
  lesson_id  smallint not null check (lesson_id between 1 and 100),
  stage      smallint not null default 0 check (stage between 0 and 4),
  cycle      integer  not null default 0 check (cycle >= 0),
  due_at     timestamptz not null,
  successful_delayed integer not null default 0,
  primary key (user_id, lesson_id)
);
alter table public.reviews enable row level security;
create policy "reviews: read own" on public.reviews for select to authenticated using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------- xp events
create table public.xp_events (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  event_type text not null check (event_type in ('lesson','review','free_answer','mission','world','roleplay')),
  source_id  integer not null,
  cycle_id   integer not null default 0,
  points     integer not null check (points > 0),           -- no negative XP
  created_at timestamptz not null default now(),
  unique (user_id, event_type, source_id, cycle_id)          -- idempotency (PRODUCT.md §4)
);
alter table public.xp_events enable row level security;
create policy "xp: read own" on public.xp_events for select to authenticated using ((select auth.uid()) = user_id);

-- ------------------------------------------------------------------ consents
create table public.consents (
  user_id    uuid not null references auth.users (id) on delete cascade,
  type       text not null check (type in ('privacy_notice','terms','reminders','ai_processing')),
  version    text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, type, version)
);
alter table public.consents enable row level security;
create policy "consents: read own"   on public.consents for select to authenticated using ((select auth.uid()) = user_id);
create policy "consents: insert own" on public.consents for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "consents: revoke own" on public.consents for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Lock down defaults: anon gets nothing, authenticated only what policies allow.
revoke all on public.profiles, public.learning_events, public.reviews, public.xp_events, public.consents from anon;
revoke insert, update, delete on public.learning_events, public.reviews, public.xp_events from authenticated;
