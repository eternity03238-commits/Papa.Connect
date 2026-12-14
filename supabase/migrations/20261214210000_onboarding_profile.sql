-- PAPA CONNECT · C05 onboarding data contract
-- learning_time: minutes per session ('3','5','10','flex'); contact forms: multiple choice.
-- Quiz answers from the optional assessment are never stored, only the goals the user adopts.

alter table public.profiles drop constraint profiles_learning_time_check;
alter table public.profiles
  add constraint profiles_learning_time_check check (learning_time in ('3', '5', '10', 'flex'));

alter table public.profiles drop constraint profiles_contact_form_check;
alter table public.profiles rename column contact_form to contact_forms;
alter table public.profiles
  alter column contact_forms type text[] using (case when contact_forms is null then '{}'::text[] else array[contact_forms] end),
  alter column contact_forms set default '{}',
  alter column contact_forms set not null;
alter table public.profiles
  add constraint profiles_contact_forms_known check (
    contact_forms <@ array['in_person','phone','video','messages','shared_activity','other']::text[]
  );

alter table public.profiles add column onboarding_completed_at timestamptz;
