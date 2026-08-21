create table public.day_exercise_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  performed_on date not null,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  position integer not null default 0,
  created_at timestamp with time zone not null default now(),
  unique (user_id, performed_on, exercise_id)
);

grant select, insert, update, delete on public.day_exercise_orders to authenticated;
grant all on public.day_exercise_orders to service_role;

alter table public.day_exercise_orders enable row level security;

create policy day_exercise_orders_manage_own on public.day_exercise_orders
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());