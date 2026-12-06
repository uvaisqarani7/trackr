-- Reminders previously lived on each device. Keep their existing text IDs.
create table public.reminders (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  title text not null,
  repeat text not null,
  due_day smallint,
  due_date date,
  amount numeric not null default 0 check (amount >= 0),
  note text not null default '',
  remind_days_before smallint not null default 0 check (remind_days_before between 0 and 30),
  last_dismissed_period text,
  sync_revision bigint not null default 0,
  sync_guarded boolean not null default false,
  primary key (user_id, id),
  check (
    (repeat = 'monthly' and due_day is not null and due_day between 1 and 31 and due_date is null)
    or (repeat = 'once' and due_day is null and due_date is not null)
  )
);

alter table public.reminders enable row level security;
revoke all on public.reminders from public, anon, authenticated;
grant select, insert, update, delete on public.reminders to authenticated;

create policy "Reminders belong to their account"
on public.reminders for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create trigger trackr_reminder_revision before update on public.reminders
for each row execute function public.trackr_advance_revision();
