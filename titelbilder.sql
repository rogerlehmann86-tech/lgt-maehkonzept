create table public.lgt_titelbilder (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(name) between 1 and 90),
 kategorie text not null check(kategorie in ('Sportplatz','Privatgarten','Gewerbe','Sonstige')),
 modell text not null default '' check(length(modell)<=100),
 quelle text not null default '' check(length(quelle)<=100),
 bild text not null check(length(bild) between 8 and 2400000 and left(bild,4)='/9j/'),
 mini text not null check(length(mini) between 8 and 120000 and left(mini,4)='/9j/'),
 angelegt timestamptz not null default now()
);
alter table public.lgt_titelbilder enable row level security;
revoke all on public.lgt_titelbilder from public, anon, authenticated;
grant select,insert,update,delete on public.lgt_titelbilder to authenticated;
create policy lgt_aktive_mitarbeiter on public.lgt_titelbilder for all to authenticated
using (exists(select 1 from public.lgt_staff where user_id=(select auth.uid()) and active));
