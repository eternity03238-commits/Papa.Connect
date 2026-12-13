-- PAPA CONNECT · database acceptance test (RLS isolation, idempotent sync, server XP)
-- Runs entirely inside one DO block and always ends by raising an exception, so every
-- test row is rolled back. Success message: 'ALL TESTS PASSED'.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  ev1 uuid := gen_random_uuid();
  ev2 uuid := gen_random_uuid();
  ev3 uuid := gen_random_uuid();
  t0 timestamptz := now() - interval '2 days';
  r record;
  n integer;
  failed boolean;
begin
  insert into auth.users (id, aud, role, email) values
    (a, 'authenticated', 'authenticated', 'test-a@papa-connect.invalid'),
    (b, 'authenticated', 'authenticated', 'test-b@papa-connect.invalid');

  -- profile rows are created by trigger
  select count(*) into n from public.profiles where user_id in (a, b);
  assert n = 2, 'profiles not created by trigger';

  -- ---------- act as user A
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select * into r from public.sync_learning_events(jsonb_build_array(
    jsonb_build_object('id', ev1, 'type', 'lesson_completed', 'lesson_id', 62, 'occurred_at', t0, 'payload', jsonb_build_object('version', 1)),
    jsonb_build_object('id', ev2, 'type', 'free_answer', 'lesson_id', 62, 'occurred_at', t0, 'payload', jsonb_build_object('selfAssessment', 'sure'))
  ));
  assert r.accepted = 2 and r.xp_total = 35, format('first sync: %s', row_to_json(r));

  -- replay the same events (double click / re-sync): nothing new
  select * into r from public.sync_learning_events(jsonb_build_array(
    jsonb_build_object('id', ev1, 'type', 'lesson_completed', 'lesson_id', 62, 'occurred_at', t0, 'payload', jsonb_build_object('version', 1)),
    jsonb_build_object('id', ev2, 'type', 'free_answer', 'lesson_id', 62, 'occurred_at', t0, 'payload', jsonb_build_object('selfAssessment', 'sure'))
  ));
  assert r.accepted = 0 and r.duplicates = 2 and r.xp_total = 35, format('replay: %s', row_to_json(r));

  -- a second completion with a new id gives no extra lesson XP
  select * into r from public.sync_learning_events(jsonb_build_array(
    jsonb_build_object('id', gen_random_uuid(), 'type', 'lesson_completed', 'lesson_id', 62, 'occurred_at', t0 + interval '1 minute', 'payload', jsonb_build_object('version', 1))));
  assert r.xp_total = 35, 'repeated lesson awarded XP';

  -- review graded before due: ignored
  select * into r from public.sync_learning_events(jsonb_build_array(
    jsonb_build_object('id', gen_random_uuid(), 'type', 'review_graded', 'lesson_id', 62, 'occurred_at', t0 + interval '2 hours', 'payload', jsonb_build_object('grade', 'sure', 'cycle', 0))));
  assert r.xp_total = 35, 'early review awarded XP';

  -- due review: +10 once, schedule moves to 3 days
  select * into r from public.sync_learning_events(jsonb_build_array(
    jsonb_build_object('id', ev3, 'type', 'review_graded', 'lesson_id', 62, 'occurred_at', t0 + interval '25 hours', 'payload', jsonb_build_object('grade', 'sure', 'cycle', 0)),
    jsonb_build_object('id', gen_random_uuid(), 'type', 'review_graded', 'lesson_id', 62, 'occurred_at', t0 + interval '26 hours', 'payload', jsonb_build_object('grade', 'sure', 'cycle', 0))));
  assert r.xp_total = 45, format('due review: %s', row_to_json(r));
  select * into r from public.reviews where lesson_id = 62;
  assert r.stage = 1 and r.cycle = 1 and r.due_at = t0 + interval '25 hours' + interval '3 days', 'review schedule wrong';

  -- free text or unknown fields are rejected
  failed := false;
  begin
    perform public.sync_learning_events(jsonb_build_array(
      jsonb_build_object('id', gen_random_uuid(), 'type', 'free_answer', 'lesson_id', 1, 'occurred_at', now(),
                         'payload', jsonb_build_object('selfAssessment', 'sure', 'text', 'Mein Sohn Max ...'))));
  exception when others then failed := true;
  end;
  assert failed, 'free text in payload was accepted';

  -- self assessment is optional (R01): absent or null is accepted, unknown values are not
  select * into r from public.sync_learning_events(jsonb_build_array(
    jsonb_build_object('id', gen_random_uuid(), 'type', 'free_answer', 'lesson_id', 1, 'occurred_at', now(), 'payload', '{}'::jsonb),
    jsonb_build_object('id', gen_random_uuid(), 'type', 'free_answer', 'lesson_id', 2, 'occurred_at', now(), 'payload', jsonb_build_object('selfAssessment', null))));
  assert r.accepted = 2 and r.xp_total = 75, format('optional self assessment: %s', row_to_json(r));
  failed := false;
  begin
    perform public.sync_learning_events(jsonb_build_array(
      jsonb_build_object('id', gen_random_uuid(), 'type', 'free_answer', 'lesson_id', 3, 'occurred_at', now(), 'payload', jsonb_build_object('selfAssessment', 'perfekt'))));
  exception when others then failed := true;
  end;
  assert failed, 'unknown self assessment was accepted';

  -- future-dated events are rejected
  failed := false;
  begin
    perform public.sync_learning_events(jsonb_build_array(
      jsonb_build_object('id', gen_random_uuid(), 'type', 'lesson_completed', 'lesson_id', 1, 'occurred_at', now() + interval '1 day', 'payload', '{}'::jsonb)));
  exception when others then failed := true;
  end;
  assert failed, 'future event was accepted';

  -- direct writes are blocked (only the function may write)
  failed := false;
  begin
    insert into public.xp_events (user_id, event_type, source_id, points) values (a, 'lesson', 1, 1000);
  exception when insufficient_privilege then failed := true;
  end;
  assert failed, 'direct XP insert was allowed';

  -- deleting the account without a recent sign-in is refused
  failed := false;
  begin
    perform public.delete_my_account();
  exception when insufficient_privilege then failed := true;
  end;
  assert failed, 'account deletion without re-auth was allowed';

  -- ---------- act as user B: sees nothing of A
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.learning_events;  assert n = 0, 'B sees A''s events';
  select count(*) into n from public.xp_events;        assert n = 0, 'B sees A''s XP';
  select count(*) into n from public.reviews;          assert n = 0, 'B sees A''s reviews';
  select count(*) into n from public.profiles;         assert n = 1, 'B sees other profiles';
  update public.profiles set theme = 'dark' where user_id = a;
  get diagnostics n = row_count;                       assert n = 0, 'B updated A''s profile';

  -- ---------- anon sees nothing
  reset role;
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
  failed := false;
  begin
    select count(*) into n from public.profiles;
  exception when insufficient_privilege then failed := true;
  end;
  assert failed, 'anon can read profiles';
  failed := false;
  begin
    perform public.sync_learning_events('[]'::jsonb);
  exception when insufficient_privilege then failed := true;
  end;
  assert failed, 'anon can call sync';

  reset role;
  raise exception 'ALL TESTS PASSED (rolled back)';
end $$;
