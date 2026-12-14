create table public.lgt_maehkonzepte (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nummer text not null check (length(nummer) between 1 and 90),
  projekt text not null,
  daten jsonb not null check (jsonb_typeof(daten)='object' and daten ? 'n' and daten->>'n'=nummer),
  stand uuid not null default gen_random_uuid(),
  primary key (owner_id, nummer)
);
alter table public.lgt_maehkonzepte enable row level security;
revoke all on public.lgt_maehkonzepte from public, anon, authenticated;
grant select,insert,update on public.lgt_maehkonzepte to authenticated;
create policy eigene_auftraege on public.lgt_maehkonzepte for all to authenticated
 using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
