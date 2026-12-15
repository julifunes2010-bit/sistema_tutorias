alter table public.app_users
  add column if not exists course_subject_assignments jsonb not null default '[]'::jsonb;

alter table public.app_users
  drop constraint if exists app_users_course_subject_assignments_array_check;

alter table public.app_users
  add constraint app_users_course_subject_assignments_array_check
  check (jsonb_typeof(course_subject_assignments) = 'array');
