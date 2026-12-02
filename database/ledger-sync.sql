-- Additive upgrade. Existing rows start with their saved totals and revision zero.
alter table public.transactions
  add column sync_revision bigint not null default 0,
  add column sync_guarded boolean not null default false;
alter table public.goals
  add column sync_revision bigint not null default 0,
  add column sync_guarded boolean not null default false,
  add column note text not null default '',
  add column contributions jsonb check (jsonb_typeof(contributions) = 'array');

create function public.trackr_advance_revision() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new is not distinct from old then return new; end if;
  -- Updated clients present the next revision. Legacy clients omit both
  -- columns. Prevent an old bulk save from undoing an upgraded client's edit.
  if old.sync_guarded and new.sync_revision = old.sync_revision
      and current_user = 'authenticated' then
    raise exception 'Update Trackr and reopen it before editing this record' using errcode = '40001';
  end if;
  new.sync_guarded := old.sync_guarded or new.sync_guarded;
  new.sync_revision := old.sync_revision + 1;
  return new;
end;
$$;
revoke all on function public.trackr_advance_revision() from public, anon, authenticated;
create trigger trackr_transaction_revision before update on public.transactions
for each row execute function public.trackr_advance_revision();
create trigger trackr_goal_revision before update on public.goals
for each row execute function public.trackr_advance_revision();
