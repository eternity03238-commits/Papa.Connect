-- PAPA CONNECT · Zugangscode-Sync (statische Variante ohne Konto)
-- A device creates a random code (80 bits); every device that knows the code shares one event log.
-- Only the SHA-256 hash of the code is stored. No auth user, no e-mail, no free text.
-- Tables are not reachable directly (RLS on, no policies); access only through the functions below.

create table public.code_spaces (
  code_hash  text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.code_events (
  seq         bigint generated always as identity,
  code_hash   text not null references public.code_spaces (code_hash) on delete cascade,
  id          uuid not null,
  type        text not null check (type in ('lesson_started','choice_submitted','free_answer','transfer_done',
                'lesson_completed','lesson_skipped','mission_accepted','mission_reflected','review_graded')),
  lesson_id   smallint not null check (lesson_id between 1 and 100),
  payload     jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  primary key (code_hash, id)
);
create index code_events_seq_idx on public.code_events (code_hash, seq);

alter table public.code_spaces enable row level security;
alter table public.code_events enable row level security;
revoke all on public.code_spaces, public.code_events from anon, authenticated;

create or replace function public.code_hash(p_code text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
begin
  if v_code !~ '^PAPA(-[A-HJ-NP-Z2-9]{4}){4}$' then
    raise exception 'invalid access code' using errcode = '22023';
  end if;
  return encode(extensions.digest(v_code, 'sha256'), 'hex');
end $$;

-- create a new space (idempotent); the client generates the code
create or replace function public.code_create(p_code text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.code_spaces (code_hash) values (public.code_hash(p_code)) on conflict do nothing;
$$;

-- does a space exist? (used when joining, so a typo never silently creates an empty space)
create or replace function public.code_exists(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.code_spaces s where s.code_hash = public.code_hash(p_code));
$$;

create or replace function public.code_pull(p_code text, p_after bigint default 0)
returns table (seq bigint, id uuid, type text, lesson_id smallint, occurred_at timestamptz, payload jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hash text := public.code_hash(p_code);
begin
  if not exists (select 1 from public.code_spaces s where s.code_hash = v_hash) then
    raise exception 'unknown access code' using errcode = 'P0002';
  end if;
  return query
    select e.seq, e.id, e.type, e.lesson_id, e.occurred_at, e.payload
    from public.code_events e
    where e.code_hash = v_hash and e.seq > coalesce(p_after, 0)
    order by e.seq
    limit 1000;
end $$;

create or replace function public.code_push(p_code text, p_events jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash     text := public.code_hash(p_code);
  v_rec      record;
  v_inserted integer;
  v_accepted integer := 0;
  v_allowed_keys text[];
begin
  if not exists (select 1 from public.code_spaces s where s.code_hash = v_hash) then
    raise exception 'unknown access code' using errcode = 'P0002';
  end if;
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 200 then
    raise exception 'events must be an array of at most 200 items' using errcode = '22023';
  end if;
  if (select count(*) from public.code_events e where e.code_hash = v_hash) + jsonb_array_length(p_events) > 20000 then
    raise exception 'event limit reached for this code' using errcode = '54000';
  end if;

  for v_rec in
    select e.id, e.type, e.lesson_id, e.occurred_at, coalesce(e.payload, '{}'::jsonb) as payload
    from jsonb_to_recordset(p_events)
      as e(id uuid, type text, lesson_id smallint, occurred_at timestamptz, payload jsonb)
  loop
    if v_rec.id is null or v_rec.type is null or v_rec.lesson_id is null or v_rec.occurred_at is null then
      raise exception 'event is missing required fields' using errcode = '22023';
    end if;
    if v_rec.occurred_at > now() + interval '5 minutes' or v_rec.occurred_at < timestamptz '2026-01-01' then
      raise exception 'event % has an implausible timestamp', v_rec.id using errcode = '22023';
    end if;
    v_allowed_keys := case v_rec.type
      when 'lesson_started'   then array['version']
      when 'lesson_completed' then array['version']
      when 'choice_submitted' then array['optionId', 'quality']
      when 'free_answer'      then array['selfAssessment']
      when 'transfer_done'    then array['selfAssessment']
      when 'review_graded'    then array['grade', 'cycle']
      else array[]::text[]
    end;
    if (v_rec.payload - v_allowed_keys) <> '{}'::jsonb then
      raise exception 'event % carries unexpected fields', v_rec.id using errcode = '22023';
    end if;
    if v_rec.payload ? 'optionId' and (jsonb_typeof(v_rec.payload->'optionId') <> 'string'
         or length(v_rec.payload->>'optionId') > 16) then
      raise exception 'invalid option id' using errcode = '22023';
    end if;
    if v_rec.type = 'choice_submitted' and coalesce(v_rec.payload->>'quality', '') not in ('helpful', 'partial', 'unhelpful') then
      raise exception 'invalid quality' using errcode = '22023';
    end if;
    if v_rec.type = 'review_graded' and (
         coalesce(v_rec.payload->>'grade', '') not in ('sure', 'unsure', 'skipped')
         or jsonb_typeof(v_rec.payload->'cycle') <> 'number') then
      raise exception 'invalid review grade' using errcode = '22023';
    end if;
    if v_rec.type in ('free_answer', 'transfer_done')
       and v_rec.payload ? 'selfAssessment' and jsonb_typeof(v_rec.payload->'selfAssessment') <> 'null'
       and coalesce(v_rec.payload->>'selfAssessment', '') not in ('sure', 'partly', 'unsure') then
      raise exception 'invalid self assessment' using errcode = '22023';
    end if;
    if v_rec.payload ? 'version' and jsonb_typeof(v_rec.payload->'version') <> 'number' then
      raise exception 'invalid version' using errcode = '22023';
    end if;

    insert into public.code_events (code_hash, id, type, lesson_id, payload, occurred_at)
    values (v_hash, v_rec.id, v_rec.type, v_rec.lesson_id, v_rec.payload, v_rec.occurred_at)
    on conflict (code_hash, id) do nothing;
    get diagnostics v_inserted = row_count;
    v_accepted := v_accepted + v_inserted;
  end loop;

  update public.code_spaces s set updated_at = now() where s.code_hash = v_hash;
  return v_accepted;
end $$;

-- forget everything stored for a code (any device that knows the code may do this)
create or replace function public.code_delete(p_code text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.code_spaces s where s.code_hash = public.code_hash(p_code);
$$;

revoke execute on function public.code_hash(text) from anon, authenticated;
revoke all on function public.code_hash(text), public.code_create(text), public.code_exists(text),
  public.code_pull(text, bigint), public.code_push(text, jsonb), public.code_delete(text) from public;
grant execute on function public.code_create(text), public.code_exists(text), public.code_pull(text, bigint),
  public.code_push(text, jsonb), public.code_delete(text) to anon, authenticated;
