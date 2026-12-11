create table if not exists public.teacher_directory (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null unique check (email = lower(trim(email)) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  school_year smallint not null check (school_year between 1 and 7),
  division text not null default 'Única' check (char_length(trim(division)) between 1 and 20),
  shift text not null default 'Mañana' check (shift in ('Mañana', 'Tarde', 'Vespertino')),
  teacher_id uuid references public.teacher_directory(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_year, division)
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  course_id uuid not null references public.courses(id) on delete restrict,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tutoring_appointments (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  student_id uuid not null references public.students(id) on delete restrict,
  subject text not null check (char_length(trim(subject)) between 1 and 80),
  session_date date not null,
  session_time time not null,
  status text not null default 'pendiente' check (status in ('pendiente', 'asistio', 'inasistencia')),
  created_at timestamptz not null default now()
);

create index if not exists students_course_id_idx on public.students(course_id);
create index if not exists courses_teacher_id_idx on public.courses(teacher_id);
create unique index if not exists appointments_unique_teacher_slot_idx on public.tutoring_appointments(created_by, session_date, session_time);

alter table public.teacher_directory enable row level security;
alter table public.courses enable row level security;
alter table public.students enable row level security;
alter table public.tutoring_appointments enable row level security;

revoke all on public.teacher_directory, public.courses, public.students, public.tutoring_appointments from anon;
revoke all on public.teacher_directory, public.courses, public.students, public.tutoring_appointments from authenticated;
grant select, insert, update, delete on public.teacher_directory, public.courses, public.students to authenticated;
grant select, delete on public.tutoring_appointments to authenticated;
grant insert (created_by, course_id, student_id, subject, session_date, session_time, status) on public.tutoring_appointments to authenticated;
grant update (status) on public.tutoring_appointments to authenticated;

create policy "Signed in school roles can view teacher directory"
  on public.teacher_directory for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('profesor', 'secretario', 'director', 'coordinador', 'preceptor'));
create policy "School managers can manage teacher directory"
  on public.teacher_directory for all to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor'))
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor'));

create policy "Signed in school roles can view courses"
  on public.courses for select to authenticated
  using (
    (select auth.jwt() -> 'app_metadata' ->> 'role') in ('secretario', 'director', 'coordinador', 'preceptor')
    or (
      (select auth.jwt() -> 'app_metadata' ->> 'role') = 'profesor'
      and exists (
        select 1 from public.teacher_directory td
        where td.id = teacher_id and lower(td.email) = lower((select auth.jwt() ->> 'email'))
      )
    )
  );
create policy "School managers can manage courses"
  on public.courses for all to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor'))
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor'));

create policy "Signed in school roles can view students"
  on public.students for select to authenticated
  using (
    (select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor')
    or (
      (select auth.jwt() -> 'app_metadata' ->> 'role') = 'profesor'
      and exists (
        select 1
        from public.courses c
        join public.teacher_directory td on td.id = c.teacher_id
        where c.id = course_id and lower(td.email) = lower((select auth.jwt() ->> 'email'))
      )
    )
  );
create policy "School managers can manage students"
  on public.students for all to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor'))
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor'));

create policy "Professors view own appointments and managers view all"
  on public.tutoring_appointments for select to authenticated
  using (
    (select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor')
    or (
      (select auth.jwt() -> 'app_metadata' ->> 'role') = 'profesor'
      and created_by = (select auth.uid())
    )
  );
create policy "Only professors can create appointments in assigned courses"
  on public.tutoring_appointments for insert to authenticated
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'profesor'
    and created_by = (select auth.uid())
    and status = 'pendiente'
    and session_date >= current_date
    and exists (
      select 1
      from public.courses c
      join public.teacher_directory td on td.id = c.teacher_id
      join public.students s on s.course_id = c.id
      where c.id = course_id
        and s.id = student_id
        and s.active
        and lower(td.email) = lower((select auth.jwt() ->> 'email'))
    )
  );
create policy "Professors update own attendance and managers update all"
  on public.tutoring_appointments for update to authenticated
  using (
    (select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor')
    or ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'profesor' and created_by = (select auth.uid()))
  )
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor')
    or ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'profesor' and created_by = (select auth.uid()))
  );
create policy "School managers delete appointments"
  on public.tutoring_appointments for delete to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('director', 'coordinador', 'preceptor'));
