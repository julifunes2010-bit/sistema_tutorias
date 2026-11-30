create table if not exists public.course_students (
  id uuid primary key default gen_random_uuid(),
  course_id text not null check (course_id in ('1ro', '2do', '3ro', '4to')),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  created_by text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists course_students_course_name_unique
  on public.course_students (course_id, lower(name));

alter table public.course_students enable row level security;
