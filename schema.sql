create table public.lgt_maehkonzepte (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nummer text not null check (length(nummer) between 1 and 90),
  projekt text not null,
  daten jsonb not null check (jsonb_typeof(daten)='object' and daten ? 'n' and daten->>'n'=nummer),
  stand uuid not null default gen_random_uuid(),
  primary key (owner_id, nummer)
);

create table public.lgt_maehdateien (
 owner_id uuid not null default auth.uid(), nummer text not null,
 installation jsonb not null check(jsonb_typeof(installation)='object'),
 offerte bytea not null check(octet_length(offerte)>0),
 primary key(owner_id,nummer),
 foreign key(owner_id,nummer) references public.lgt_maehkonzepte(owner_id,nummer) on delete cascade
);
alter table public.lgt_maehkonzepte enable row level security;
revoke all on public.lgt_maehkonzepte from public,anon,authenticated;
grant select,insert,update on public.lgt_maehkonzepte to authenticated;
create policy eigene_daten on public.lgt_maehkonzepte for all to authenticated
 using(owner_id=(select auth.uid()) and exists(select 1 from public.lgt_staff s where s.user_id=(select auth.uid()) and s.active));
alter table public.lgt_maehdateien enable row level security;
revoke all on public.lgt_maehdateien from public,anon,authenticated;
grant select,insert,update on public.lgt_maehdateien to authenticated;
create policy eigene_daten on public.lgt_maehdateien for all to authenticated
 using(owner_id=(select auth.uid()) and exists(select 1 from public.lgt_staff s where s.user_id=(select auth.uid()) and s.active));

create function public.lgt_maeh_speichern(auftrag jsonb,bisher uuid) returns uuid language plpgsql security invoker set search_path='' as $$
declare nr text := auftrag->>'n'; neu uuid := gen_random_uuid();
begin
 if bisher is null then
 insert into public.lgt_maehkonzepte(nummer,projekt,daten,stand) values(nr,auftrag->>'title',auftrag-'pdf'-'g'-'sync',neu);
 else
 update public.lgt_maehkonzepte set projekt=auftrag->>'title',daten=auftrag-'pdf'-'g'-'sync',stand=neu
 where owner_id=auth.uid() and nummer=nr and stand=bisher;
 if not found then raise exception 'Versionskonflikt' using errcode='PT409'; end if;
 end if;
 insert into public.lgt_maehdateien(nummer,installation,offerte)
 values(nr,auftrag->'g',decode(auftrag->>'pdf','base64'))
 on conflict(owner_id,nummer) do update set installation=excluded.installation,offerte=excluded.offerte;
 return neu;
end $$;
create function public.lgt_maeh_laden(nr text) returns jsonb language sql stable security invoker set search_path='' as $$
 select m.daten || jsonb_build_object('g',f.installation,'pdf',replace(encode(f.offerte,'base64'),chr(10),''),'sync',m.stand)
 from public.lgt_maehkonzepte m join public.lgt_maehdateien f using(owner_id,nummer)
 where m.owner_id=auth.uid() and m.nummer=nr;
$$;
revoke all on function public.lgt_maeh_laden(text),public.lgt_maeh_speichern(jsonb,uuid) from public,anon;
grant execute on function public.lgt_maeh_laden(text),public.lgt_maeh_speichern(jsonb,uuid) to authenticated;
notify pgrst,'reload schema';
create function public.lgt_maeh_loeschen(nr text, bisher uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 delete from public.lgt_maehkonzepte m where m.owner_id=auth.uid() and m.nummer=nr and m.stand=bisher
 and exists(select 1 from public.lgt_staff s where s.user_id=auth.uid() and s.active);
 return found;
end $$;
revoke all on function public.lgt_maeh_loeschen(text,uuid) from public,anon;
grant execute on function public.lgt_maeh_loeschen(text,uuid) to authenticated;
notify pgrst,'reload schema';
