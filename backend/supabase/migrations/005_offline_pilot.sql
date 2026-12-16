-- Fresh install: use this file alone. Upgrade: apply after inspecting the legacy schema.
begin;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text unique, full_name text, avatar_url text, created_at timestamptz default now()
);
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 if new.email is not null then
   insert into public.profiles(id,email) values(new.id,new.email) on conflict(id) do nothing;
 end if;
 return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create or replace trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Quarantine old data in place, including old user-authored financial records.
-- Existing RLS policies cannot restore revoked table privileges.
do $$
declare rel text; fn regprocedure;
begin
 foreach rel in array array['cards','transactions','messages','auto_payments','favorite_payments','bonuses','profiles'] loop
   if to_regclass('public.'||rel) is not null then
     execute format('alter table public.%I enable row level security',rel);
     execute format('revoke all on table public.%I from public,anon,authenticated',rel);
   end if;
 end loop;
 for fn in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='process_payment'
 loop
   execute format('revoke execute on function %s from public,anon,authenticated',fn);
 end loop;
end $$;
alter table if exists public.cards add column if not exists is_favorite boolean default false;
alter table if exists public.bonuses add column if not exists card_name text;
create table public.manual_entries (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 kind text not null check(kind in ('expense','income','refund')),
 amount_minor integer not null check(amount_minor between 1 and 999999999),
 category text not null check(category in ('food','transport','home','other')),
 posted_on date not null,
 state text not null check(state in ('posted','pending','failed'))
);
create index manual_owner_date on public.manual_entries(owner_id,posted_on);
alter table public.manual_entries enable row level security;
revoke all on public.manual_entries from public,anon,authenticated;
grant select,delete on public.manual_entries to authenticated;
grant insert(kind,amount_minor,category,posted_on,state), update(kind,amount_minor,category,posted_on,state)
 on public.manual_entries to authenticated;
create policy personal_entries on public.manual_entries for all to authenticated
 using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);

-- Only a future verified ingestion process may populate this ledger.
create table public.verified_benefits (
 partner_event text primary key, owner_id uuid not null references auth.users(id) on delete cascade,
 amount_minor integer not null check(amount_minor >= 0), confirmed_at timestamptz not null
);
create index benefits_owner on public.verified_benefits(owner_id);
alter table public.verified_benefits enable row level security;
revoke all on public.verified_benefits from public,anon,authenticated;
grant select on public.verified_benefits to authenticated;
create policy read_own on public.verified_benefits for select to authenticated using ((select auth.uid())=owner_id);
commit;
