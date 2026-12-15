create table if not exists public.course_subject_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  course_ids jsonb not null default '[]'::jsonb
    check (jsonb_typeof(course_ids) = 'array'),
  created_at timestamptz not null default now()
);

create unique index if not exists course_subject_catalog_name_unique
  on public.course_subject_catalog (lower(btrim(name)));

alter table public.course_subject_catalog enable row level security;
