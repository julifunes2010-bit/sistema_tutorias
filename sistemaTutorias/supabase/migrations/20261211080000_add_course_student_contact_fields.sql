alter table public.course_students
  add column if not exists last_name text,
  add column if not exists email text,
  add column if not exists phone text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'course_students_last_name_check'
      and conrelid = 'public.course_students'::regclass
  ) then
    alter table public.course_students
      add constraint course_students_last_name_check
      check (last_name is null or char_length(btrim(last_name)) between 1 and 100);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'course_students_email_check'
      and conrelid = 'public.course_students'::regclass
  ) then
    alter table public.course_students
      add constraint course_students_email_check
      check (
        email is null
        or (
          char_length(email) <= 254
          and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
        )
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'course_students_phone_check'
      and conrelid = 'public.course_students'::regclass
  ) then
    alter table public.course_students
      add constraint course_students_phone_check
      check (phone is null or phone ~ '^\+54[0-9]{10}$');
  end if;
end $$;

drop index if exists public.course_students_course_name_unique;

create unique index if not exists course_students_course_full_name_unique
  on public.course_students (course_id, lower(name), lower(coalesce(last_name, '')));
