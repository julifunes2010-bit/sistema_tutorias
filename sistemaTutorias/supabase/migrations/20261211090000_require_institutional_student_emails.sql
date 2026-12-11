do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'course_students_contact_required_check'
      and conrelid = 'public.course_students'::regclass
  ) then
    alter table public.course_students
      add constraint course_students_contact_required_check
      check (last_name is not null and email is not null and phone is not null)
      not valid;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'course_students_email_institutional_check'
      and conrelid = 'public.course_students'::regclass
  ) then
    alter table public.course_students
      add constraint course_students_email_institutional_check
      check (
        email is not null
        and email ~* '^[a-zA-Z0-9._%+-]+@escuelasproa[.]edu[.]ar$'
      ) not valid;
  end if;
end $$;
