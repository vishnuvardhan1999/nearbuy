-- ShopNip · shop banner requests
-- Approved sellers submit a banner for their own shop page. Admin reviews it in the
-- dashboard; "Approve & publish" creates a live row in promotions (type = 'banner', shop_id set).
-- Safe to re-run. Requires: shops (owner_id, status, active) and public.is_admin().
-- Photos upload to shop-media/<user_id>/banner-… using the existing "shop-media owner write" policy.

-- 1. table
create table if not exists public.shop_banner_requests (
  id            uuid primary key default gen_random_uuid(),
  shop_id       uuid not null references public.shops(id) on delete cascade,
  submitted_by  uuid default auth.uid() references auth.users(id) on delete set null,
  title         text not null check (length(btrim(title)) between 3 and 80),
  subtitle      text check (subtitle is null or length(subtitle) <= 160),
  cta           text check (cta is null or length(cta) <= 30),
  -- only in-site destinations; sellers cannot send shoppers to external URLs
  link          text not null default 'deals' check (
                  link ~ '^(deals|all|cat:[a-z0-9-]+|sub:[a-z0-9-]+/[a-z0-9-]+|sku:[A-Za-z0-9-]{1,40}|q:[^<>"]{1,60})$'),
  -- photo must be from our own storage bucket
  image         text check (image is null or image like '%/storage/v1/object/public/shop-media/%'),
  theme         text not null default 'teal' check (theme in ('teal','coral','lime','night','gold')),
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  reject_reason text check (reject_reason is null or length(reject_reason) <= 300),
  created_at    timestamptz not null default now(),
  reviewed_at   timestamptz,
  constraint sbr_review_chk check (
    (status = 'pending' and reviewed_at is null and reject_reason is null)
    or (status <> 'pending' and reviewed_at is not null)
  )
);
create index if not exists shop_banner_requests_shop_idx on public.shop_banner_requests (shop_id, created_at desc);
create index if not exists shop_banner_requests_status_idx on public.shop_banner_requests (status, created_at desc);

-- 2. at most 3 banners waiting for review per shop
create or replace function public.shop_banner_requests_limit() returns trigger language plpgsql as $$
begin
  if new.status = 'pending' and (
    select count(*) from public.shop_banner_requests r
    where r.shop_id = new.shop_id and r.status = 'pending'
  ) >= 3 then
    raise exception 'You already have 3 banners waiting for review. Please wait for them to be checked.';
  end if;
  return new;
end $$;
drop trigger if exists shop_banner_requests_limit on public.shop_banner_requests;
create trigger shop_banner_requests_limit before insert on public.shop_banner_requests
  for each row execute function public.shop_banner_requests_limit();

-- 3. row level security
alter table public.shop_banner_requests enable row level security;

-- sellers see their own shop's requests; admins see all
drop policy if exists "sbr owner read" on public.shop_banner_requests;
create policy "sbr owner read" on public.shop_banner_requests for select to authenticated
  using (public.is_admin() or exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

-- sellers can submit only for an approved, active shop they own, and only as 'pending'
drop policy if exists "sbr owner insert" on public.shop_banner_requests;
create policy "sbr owner insert" on public.shop_banner_requests for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and status = 'pending'
    and exists (select 1 from public.shops s
                where s.id = shop_id and s.owner_id = auth.uid() and s.status = 'approved' and s.active)
  );

-- sellers can withdraw their own request while it is still pending
drop policy if exists "sbr owner withdraw" on public.shop_banner_requests;
create policy "sbr owner withdraw" on public.shop_banner_requests for delete to authenticated
  using (status = 'pending' and exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

-- only admins review (approve / reject) or delete
drop policy if exists "sbr admin update" on public.shop_banner_requests;
create policy "sbr admin update" on public.shop_banner_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "sbr admin delete" on public.shop_banner_requests;
create policy "sbr admin delete" on public.shop_banner_requests for delete to authenticated
  using (public.is_admin());

grant select, insert on public.shop_banner_requests to authenticated;
grant update, delete on public.shop_banner_requests to authenticated;
revoke all on public.shop_banner_requests from anon;
