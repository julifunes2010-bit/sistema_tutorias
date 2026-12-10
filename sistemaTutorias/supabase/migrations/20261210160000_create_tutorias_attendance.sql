create table if not exists public.tutorias (
  id uuid primary key default gen_random_uuid(),
  teacher_email text not null,
  course_id text not null check (course_id in ('1ro', '2do', '3ro', '4to')),
  subject text not null check (char_length(btrim(subject)) between 1 and 100),
  scheduled_date date not null,
  scheduled_time time not null,
  created_at timestamptz not null default now()
);

create index if not exists tutorias_teacher_schedule_idx
  on public.tutorias (teacher_email, scheduled_date, scheduled_time);

create table if not exists public.tutoria_students (
  id uuid primary key default gen_random_uuid(),
  tutoria_id uuid not null references public.tutorias(id) on delete cascade,
  student_id uuid references public.course_students(id) on delete set null,
  student_name text not null,
  attendance_status text not null default 'pendiente'
    check (attendance_status in ('pendiente', 'presente', 'ausente'))
);

create unique index if not exists tutoria_students_unique_attendee
  on public.tutoria_students (tutoria_id, student_id)
  where student_id is not null;

create index if not exists tutoria_students_tutoria_idx
  on public.tutoria_students (tutoria_id, student_name);

alter table public.tutorias enable row level security;
alter table public.tutoria_students enable row level security;
