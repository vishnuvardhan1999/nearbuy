-- v181: shop_shelves table (defined in 20261220180000 but missing on live) with anon-safe read policy
create table if not exists public.shop_shelves (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  unique (shop_id, name)
);
create index if not exists shop_shelves_shop_idx on public.shop_shelves (shop_id, sort, name);
alter table public.shop_shelves enable row level security;

-- anon has no SELECT on shops.owner_id, so the visibility check runs in a security definer function
create or replace function public.shop_shelf_readable(sid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.shops s
    where s.id = sid
      and (
        (s.active and s.status = 'approved')
        or (auth.uid() is not null and s.owner_id = auth.uid())
        or (auth.uid() is not null and public.is_admin())
      )
  );
$$;
revoke all on function public.shop_shelf_readable(uuid) from public;
grant execute on function public.shop_shelf_readable(uuid) to anon, authenticated;

drop policy if exists "shop shelves public read" on public.shop_shelves;
create policy "shop shelves public read" on public.shop_shelves for select
  using (public.shop_shelf_readable(shop_id));
drop policy if exists "shop shelves owner write" on public.shop_shelves;
drop policy if exists "shop shelves owner insert" on public.shop_shelves;
drop policy if exists "shop shelves owner update" on public.shop_shelves;
drop policy if exists "shop shelves owner delete" on public.shop_shelves;
create policy "shop shelves owner insert" on public.shop_shelves for insert to authenticated
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()) or public.is_admin());
create policy "shop shelves owner update" on public.shop_shelves for update to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()) or public.is_admin())
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()) or public.is_admin());
create policy "shop shelves owner delete" on public.shop_shelves for delete to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()) or public.is_admin());

grant select on public.shop_shelves to anon, authenticated;
grant insert, update, delete on public.shop_shelves to authenticated;
do $$ begin
  alter table public.shop_listings add constraint shop_listings_shelf_fk foreign key (shelf_id) references public.shop_shelves(id) on delete set null;
exception when duplicate_object then null; end $$;
