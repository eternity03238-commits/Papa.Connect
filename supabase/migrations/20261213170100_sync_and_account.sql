-- PAPA CONNECT · server-side sync, XP transaction and account deletion
-- Mirrors src/lib/engine (progress.ts, xp.ts). The server is authoritative for XP.

create function public.sync_learning_events(p_events jsonb)
returns table (accepted integer, duplicates integer, xp_total integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user     uuid := auth.uid();
  v_rec      record;
  v_inserted integer;
  v_accepted integer := 0;
  v_dupes    integer := 0;
  v_review   public.reviews%rowtype;
  v_stage    smallint;
  v_world    integer;
  v_intervals integer[] := array[1, 3, 7, 14, 30];  -- product start values, not clinical thresholds
  v_allowed_keys text[];
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 200 then
    raise exception 'events must be an array of at most 200 items' using errcode = '22023';
  end if;

  for v_rec in
    select e.id, e.type, e.lesson_id, e.occurred_at, coalesce(e.payload, '{}'::jsonb) as payload
    from jsonb_to_recordset(p_events)
      as e(id uuid, type text, lesson_id smallint, occurred_at timestamptz, payload jsonb)
    order by e.occurred_at, e.id
  loop
    -- --- validation (rejects the whole batch: the client must not send malformed events)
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
    if v_rec.type = 'choice_submitted' and coalesce(v_rec.payload->>'quality', '') not in ('helpful', 'partial', 'unhelpful') then
      raise exception 'invalid quality' using errcode = '22023';
    end if;
    if v_rec.type = 'review_graded' and (
         coalesce(v_rec.payload->>'grade', '') not in ('sure', 'unsure', 'skipped')
         or jsonb_typeof(v_rec.payload->'cycle') <> 'number') then
      raise exception 'invalid review grade' using errcode = '22023';
    end if;
    if v_rec.type in ('free_answer') and coalesce(v_rec.payload->>'selfAssessment', '') not in ('sure', 'partly', 'unsure') then
      raise exception 'invalid self assessment' using errcode = '22023';
    end if;

    -- --- idempotent append (client id is the dedup key)
    insert into public.learning_events (user_id, id, type, lesson_id, payload, occurred_at)
    values (v_user, v_rec.id, v_rec.type, v_rec.lesson_id, v_rec.payload, v_rec.occurred_at)
    on conflict (user_id, id) do nothing;
    get diagnostics v_inserted = row_count;
    if v_inserted = 0 then
      v_dupes := v_dupes + 1;
      continue;
    end if;
    v_accepted := v_accepted + 1;

    -- --- effects (only for newly stored events)
    case v_rec.type
      when 'lesson_completed' then
        insert into public.xp_events (user_id, event_type, source_id, cycle_id, points)
        values (v_user, 'lesson', v_rec.lesson_id, 0, 20) on conflict do nothing;

        insert into public.reviews (user_id, lesson_id, stage, cycle, due_at)
        values (v_user, v_rec.lesson_id, 0, 0, v_rec.occurred_at + make_interval(days => v_intervals[1]))
        on conflict do nothing;

        v_world := ceil(v_rec.lesson_id / 10.0)::integer;
        if (select count(distinct le.lesson_id) from public.learning_events le
             where le.user_id = v_user and le.type = 'lesson_completed'
               and ceil(le.lesson_id / 10.0)::integer = v_world) = 10 then
          insert into public.xp_events (user_id, event_type, source_id, cycle_id, points)
          values (v_user, 'world', v_world, 0, 100) on conflict do nothing;
        end if;

      when 'free_answer' then
        insert into public.xp_events (user_id, event_type, source_id, cycle_id, points)
        values (v_user, 'free_answer', v_rec.lesson_id, 0, 15) on conflict do nothing;

      when 'mission_reflected' then
        insert into public.xp_events (user_id, event_type, source_id, cycle_id, points)
        values (v_user, 'mission', v_rec.lesson_id, 0, 30) on conflict do nothing;

      when 'review_graded' then
        select * into v_review from public.reviews r
          where r.user_id = v_user and r.lesson_id = v_rec.lesson_id
          for update;
        -- only the current cycle, only once due, skipped leaves the schedule unchanged
        if found
           and (v_rec.payload->>'cycle')::integer = v_review.cycle
           and v_rec.occurred_at >= v_review.due_at
           and v_rec.payload->>'grade' <> 'skipped' then
          insert into public.xp_events (user_id, event_type, source_id, cycle_id, points)
          values (v_user, 'review', v_rec.lesson_id, v_review.cycle, 10) on conflict do nothing;

          v_stage := case when v_rec.payload->>'grade' = 'sure' then least(v_review.stage + 1, 4) else 0 end;
          update public.reviews r
             set stage = v_stage,
                 cycle = v_review.cycle + 1,
                 due_at = v_rec.occurred_at + make_interval(days => v_intervals[v_stage + 1]),
                 successful_delayed = v_review.successful_delayed
                                      + case when v_rec.payload->>'grade' = 'sure' then 1 else 0 end
           where r.user_id = v_user and r.lesson_id = v_rec.lesson_id;
        end if;
      else
        null;
    end case;
  end loop;

  return query
    select v_accepted, v_dupes,
           coalesce((select sum(x.points)::integer from public.xp_events x where x.user_id = v_user), 0);
end $$;

comment on function public.sync_learning_events(jsonb) is
  'Idempotenter Outbox-Sync: speichert neue Lernereignisse und vergibt XP serverseitig in einer Transaktion.';

revoke all on function public.sync_learning_events(jsonb) from public, anon;
grant execute on function public.sync_learning_events(jsonb) to authenticated;

-- ------------------------------------------------------------- delete account
-- Requires a sign-in within the last 15 minutes (re-authentication, PRODUCT.md §6).
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_last_auth bigint;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select max((a->>'timestamp')::bigint) into v_last_auth
    from jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) a;
  if v_last_auth is null or v_last_auth < extract(epoch from now())::bigint - 900 then
    raise exception 'recent sign-in required' using errcode = '42501', hint = 'reauthenticate';
  end if;
  delete from auth.users where id = v_user;  -- cascades to every private table
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- touch_updated_at / handle_new_user are trigger functions only
revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
