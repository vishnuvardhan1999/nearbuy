-- Discontinued flag for shop_listings, plus admin write access so ShopNip Admin can add/edit listings for any shop.
alter table public.shop_listings
  add column if not exists discontinued boolean not null default false;

drop policy if exists "listings admin write" on public.shop_listings;
create policy "listings admin write" on public.shop_listings for all
  using (public.is_admin()) with check (public.is_admin());
