alter table public.app_users
  add column if not exists first_name text not null default '',
  add column if not exists last_name text not null default '';

alter table public.registration_requests
  add column if not exists first_name text not null default '',
  add column if not exists last_name text not null default '';

alter table public.course_students
  drop constraint if exists course_students_course_id_check;

alter table public.course_students
  add constraint course_students_course_id_check
  check (course_id in ('1ro', '2do', '3ro', '4to', '5to'));

alter table public.tutorias
  drop constraint if exists tutorias_course_id_check;

alter table public.tutorias
  add constraint tutorias_course_id_check
  check (course_id in ('1ro', '2do', '3ro', '4to', '5to'));

create table if not exists public.tutoring_schedules (
  id uuid primary key default gen_random_uuid(),
  course_id text not null check (course_id in ('1ro', '2do', '3ro', '4to', '5to')),
  subject text not null check (char_length(btrim(subject)) between 1 and 100),
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  updated_by text not null,
  updated_at timestamptz not null default now()
);

create unique index if not exists tutoring_schedules_course_subject_unique
  on public.tutoring_schedules (course_id, lower(subject));

alter table public.tutoring_schedules enable row level security;
