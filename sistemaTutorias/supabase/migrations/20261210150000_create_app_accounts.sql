create table if not exists public.app_users (
  email text primary key,
  salt text not null,
  password_hash text not null,
  role text not null check (role in ('director', 'preceptor', 'coordinador', 'secretario', 'profesor')),
  courses_assigned jsonb not null default '[]'::jsonb
    check (jsonb_typeof(courses_assigned) = 'array'),
  subjects_assigned jsonb not null default '[]'::jsonb
    check (jsonb_typeof(subjects_assigned) = 'array'),
  created_at timestamptz not null default now()
);

create table if not exists public.registration_requests (
  email text primary key,
  salt text not null,
  password_hash text not null,
  role text not null check (role in ('director', 'preceptor', 'coordinador', 'secretario', 'profesor')),
  created_at timestamptz not null default now()
);

alter table public.app_users enable row level security;
alter table public.registration_requests enable row level security;
