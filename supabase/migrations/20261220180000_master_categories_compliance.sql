-- ShopNip · Master categories, shop shelves, licence compliance, shared barcode catalogue.
-- Safe to re-run. Apply in the Supabase SQL editor for project nvkfatgnlydgznzczehj.
-- Frontend degrades if this file has not been applied yet.

-- 1. Master category tree (ShopNip-controlled) ----------------------------------------------------------------
create table if not exists public.master_categories (
  slug text primary key,
  name text not null,
  age_restricted boolean not null default false,
  sort integer not null default 0
);
create table if not exists public.master_subcategories (
  slug text primary key,
  category_slug text not null references public.master_categories(slug) on delete cascade,
  name text not null,
  sort integer not null default 0
);

insert into public.master_categories (slug, name, age_restricted, sort) values
  ('groceries-snacks','Groceries & Snacks',false,1),
  ('drinks-chilled','Drinks & Chilled',false,2),
  ('alcohol','Alcohol (18+)',true,3),
  ('tobacco-vapes','Tobacco & Vapes (18+)',true,4),
  ('stationery-office','Stationery & Office',false,5),
  ('cards-gifts-party','Cards, Gifts & Party',false,6),
  ('household-cleaning','Household & Cleaning',false,7),
  ('health-beauty','Health & Beauty',false,8),
  ('hardware-diy','Hardware & DIY',false,9),
  ('pet-baby','Pet & Baby',false,10),
  ('other','Other Essentials',false,11)
on conflict (slug) do update set name = excluded.name, age_restricted = excluded.age_restricted, sort = excluded.sort;

insert into public.master_subcategories (slug, category_slug, name, sort) values
  ('crisps-savoury','groceries-snacks','Crisps & Savoury',1),
  ('chocolate-sweets','groceries-snacks','Chocolate & Sweets',2),
  ('biscuits-cakes','groceries-snacks','Biscuits & Cakes',3),
  ('bread-bakery','groceries-snacks','Bread & Bakery',4),
  ('tinned-dry','groceries-snacks','Tinned & Dry Goods',5),
  ('breakfast-cereals','groceries-snacks','Breakfast & Cereals',6),
  ('soft-drinks','drinks-chilled','Soft Drinks',1),
  ('water-juices','drinks-chilled','Water & Juices',2),
  ('energy-drinks','drinks-chilled','Energy Drinks',3),
  ('milk-dairy','drinks-chilled','Milk & Dairy',4),
  ('ready-meals','drinks-chilled','Ready Meals & Sandwiches',5),
  ('ice-cream-frozen','drinks-chilled','Ice Cream & Frozen',6),
  ('beer-cider','alcohol','Beer & Cider',1),
  ('wine','alcohol','Wine',2),
  ('spirits','alcohol','Spirits',3),
  ('ready-to-drink','alcohol','Ready-to-Drink',4),
  ('vapes-eliquids','tobacco-vapes','Vapes & E-Liquids',1),
  ('cigarettes-rolling','tobacco-vapes','Cigarettes & Rolling',2),
  ('tobacco-accessories','tobacco-vapes','Accessories',3),
  ('pens-writing','stationery-office','Pens & Writing',1),
  ('notebooks-paper','stationery-office','Notebooks & Paper',2),
  ('envelopes-mailing','stationery-office','Envelopes & Mailing',3),
  ('packaging-boxes','stationery-office','Packaging & Boxes',4),
  ('school-supplies','stationery-office','School Supplies',5),
  ('printer-ink-tech','stationery-office','Printer Ink & Tech',6),
  ('greeting-cards','cards-gifts-party','Greeting Cards',1),
  ('gift-bags-wrap','cards-gifts-party','Gift Bags & Wrap',2),
  ('balloons-party','cards-gifts-party','Balloons & Party',3),
  ('candles-seasonal','cards-gifts-party','Candles & Seasonal',4),
  ('cleaning-supplies','household-cleaning','Cleaning Supplies',1),
  ('laundry','household-cleaning','Laundry',2),
  ('kitchen-disposables','household-cleaning','Kitchen & Disposables',3),
  ('bin-bags-foil','household-cleaning','Bin Bags & Foil',4),
  ('air-fresheners','household-cleaning','Air Fresheners',5),
  ('toiletries','health-beauty','Toiletries',1),
  ('first-aid-medicine','health-beauty','First Aid & Medicine',2),
  ('personal-care','health-beauty','Personal Care',3),
  ('feminine-care','health-beauty','Feminine Care',4),
  ('batteries-bulbs','hardware-diy','Batteries & Bulbs',1),
  ('tape-adhesives','hardware-diy','Tape & Adhesives',2),
  ('tools-fixings','hardware-diy','Tools & Fixings',3),
  ('car-bike','hardware-diy','Car & Bike',4),
  ('dog-cat-food','pet-baby','Dog & Cat Food',1),
  ('pet-accessories','pet-baby','Pet Accessories',2),
  ('nappies-wipes','pet-baby','Nappies & Wipes',3),
  ('baby-food','pet-baby','Baby Food',4),
  ('news-magazines','other','News & Magazines',1),
  ('topups-accessories','other','Top-Ups & Accessories',2),
  ('miscellaneous','other','Miscellaneous',3)
on conflict (slug) do update set category_slug = excluded.category_slug, name = excluded.name, sort = excluded.sort;

alter table public.master_categories enable row level security;
alter table public.master_subcategories enable row level security;
drop policy if exists "master categories public read" on public.master_categories;
create policy "master categories public read" on public.master_categories for select using (true);
drop policy if exists "master subcategories public read" on public.master_subcategories;
create policy "master subcategories public read" on public.master_subcategories for select using (true);

-- 2. Shop licence / age-restricted compliance ----------------------------------------------------------------
alter table public.shops add column if not exists alcohol_enabled boolean not null default false;
alter table public.shops add column if not exists tobacco_vapes_enabled boolean not null default false;
alter table public.shops add column if not exists premises_licence_number text;
alter table public.shops add column if not exists licensing_authority text;
alter table public.shops add column if not exists licence_declaration_accepted boolean not null default false;
alter table public.shops add column if not exists licence_declaration_accepted_at timestamptz;
alter table public.shops add column if not exists licence_verified_by_admin boolean not null default false;

do $$ begin
  alter table public.shops add constraint shops_licence_len_chk
    check (coalesce(length(premises_licence_number),0) <= 80 and coalesce(length(licensing_authority),0) <= 120);
exception when duplicate_object then null; end $$;

-- Keep the earlier alcohol licence fields in sync when a shop already confirmed a licence.
update public.shops
   set alcohol_enabled = true,
       premises_licence_number = coalesce(premises_licence_number, alcohol_licence_number),
       licence_declaration_accepted = true,
       licence_declaration_accepted_at = coalesce(licence_declaration_accepted_at, alcohol_licence_confirmed_at)
 where alcohol_licence_confirmed_at is not null
   and (alcohol_enabled = false or licence_declaration_accepted = false);

-- 3. Listing master category + shop-only shelves -------------------------------------------------------------
alter table public.shop_listings add column if not exists master_category_slug text;
alter table public.shop_listings add column if not exists subcategory_slug text;
alter table public.shop_listings add column if not exists shelf_id uuid;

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

drop policy if exists "shop shelves public read" on public.shop_shelves;
create policy "shop shelves public read" on public.shop_shelves for select using (
  exists (select 1 from public.shops s where s.id = shop_id and s.active and s.status = 'approved')
  or exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid())
  or public.is_admin());
drop policy if exists "shop shelves owner write" on public.shop_shelves;
create policy "shop shelves owner write" on public.shop_shelves for all
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()) or public.is_admin())
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()) or public.is_admin());

do $$ begin
  alter table public.shop_listings
    add constraint shop_listings_shelf_fk foreign key (shelf_id) references public.shop_shelves(id) on delete set null;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.shop_listings
    add constraint shop_listings_master_cat_fk foreign key (master_category_slug) references public.master_categories(slug);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.shop_listings
    add constraint shop_listings_subcat_fk foreign key (subcategory_slug) references public.master_subcategories(slug);
exception when duplicate_object then null; end $$;

create index if not exists listings_master_cat_idx on public.shop_listings (master_category_slug);
create index if not exists listings_shelf_idx on public.shop_listings (shelf_id);

-- 4. Shared barcode catalogue --------------------------------------------------------------------------------
create table if not exists public.master_products (
  barcode text primary key,
  title text not null,
  brand text,
  image_url text,
  master_category_slug text references public.master_categories(slug),
  subcategory_slug text references public.master_subcategories(slug),
  source text not null default 'shop',
  created_by_shop_id uuid references public.shops(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint master_products_barcode_chk check (barcode ~ '^[0-9]{6,14}$')
);
create index if not exists master_products_cat_idx on public.master_products (master_category_slug);
alter table public.master_products enable row level security;

drop policy if exists "master products public read" on public.master_products;
create policy "master products public read" on public.master_products for select using (true);
drop policy if exists "master products shop insert" on public.master_products;
create policy "master products shop insert" on public.master_products for insert to authenticated
  with check (
    public.is_admin()
    or exists (select 1 from public.shops s where s.owner_id = auth.uid() and (created_by_shop_id is null or s.id = created_by_shop_id)));
drop policy if exists "master products shop update own" on public.master_products;
create policy "master products shop update own" on public.master_products for update to authenticated
  using (public.is_admin() or created_by_shop_id in (select id from public.shops where owner_id = auth.uid()))
  with check (public.is_admin() or created_by_shop_id in (select id from public.shops where owner_id = auth.uid()));

-- Seed barcodes already stored on listings (does not overwrite existing catalogue rows).
insert into public.master_products (barcode, title, image_url, master_category_slug, subcategory_slug, source, created_by_shop_id)
select distinct on (l.barcode)
       l.barcode, left(coalesce(l.name, l.sku), 160), l.image, l.master_category_slug, l.subcategory_slug, 'listing', l.shop_id
  from public.shop_listings l
 where l.barcode ~ '^[0-9]{6,14}$'
 order by l.barcode, l.updated_at desc nulls last
on conflict (barcode) do nothing;

-- 5. Map existing free-text categories onto the master tree --------------------------------------------------
create or replace function public.guess_master_category(p_name text, p_category text)
returns text language sql immutable as $$
  select case
    when t ~ '(wine gum|non[- ]?alcoholic|alcohol[- ]free|ginger beer|root beer)' then
      case
        when t ~ '(soft drink|cola|juice|water|milk|sandwich|ice cream|frozen)' then 'drinks-chilled'
        else 'groceries-snacks' end
    when t ~ '(^|[^a-z])(beer|cider|lager|ale|stout|wine|prosecco|champagne|vodka|whisky|whiskey|gin|rum|brandy|spirits?|alcohol|alcopop)([^a-z]|$)' then 'alcohol'
    when t ~ '(^|[^a-z])(vapes?|e-?liquids?|e-?cig|nicotine|cigarettes?|tobacco|rolling papers?|rizla|cigars?)([^a-z]|$)' then 'tobacco-vapes'
    when t ~ '(soft drinks?|cola|lemonade|juice|water|energy drinks?|milk|dairy|sandwich|ready meals?|ice cream|frozen|chilled)' then 'drinks-chilled'
    when t ~ '(crisps?|snacks?|chocolate|sweets?|biscuits?|cakes?|bread|bakery|tinned|cereal|breakfast|confection)' then 'groceries-snacks'
    when t ~ '(pens?|pencils?|stationery|notebooks?|notepads?|envelopes?|mailing|packaging|bubble|school|printer|ink|paper|files?|folders?|diar)' then 'stationery-office'
    when t ~ '(cards?|gifts?|wrap|ribbons?|balloons?|party|candles?|banners?|bunting)' then 'cards-gifts-party'
    when t ~ '(clean|laundry|detergent|kitchen|disposable|bin bags?|foil|air fresh|household|napkins?|cups?|plates?)' then 'household-cleaning'
    when t ~ '(toiletr|shampoo|soap|first aid|medicine|plaster|beauty|feminine|sanitary|toothpaste|deodorant)' then 'health-beauty'
    when t ~ '(batter|bulbs?|tapes?|adhesive|glue|tools?|screws?|nails?|diy|hardware)' then 'hardware-diy'
    when t ~ '(dog|cat food|pets?|napp(?:y|ies)|wipes?|baby)' then 'pet-baby'
    else 'other' end
  from (select lower(coalesce(p_name,'') || ' ' || coalesce(p_category,'')) as t) x
$$;

update public.shop_listings
   set master_category_slug = public.guess_master_category(name, category)
 where master_category_slug is null;

update public.shop_listings l
   set subcategory_slug = s.slug
  from public.master_subcategories s
 where l.subcategory_slug is null
   and s.category_slug = l.master_category_slug
   and s.sort = 1;

-- Keep the public category label aligned with the master name so search stays consistent.
update public.shop_listings l
   set category = c.name
  from public.master_categories c
 where l.master_category_slug = c.slug
   and (l.category is distinct from c.name);

-- 6. Guards: restricted categories, declaration stamps, admin-only verification ------------------------------
create or replace function public.shops_compliance_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    if new.licence_declaration_accepted and new.licence_declaration_accepted_at is null then
      new.licence_declaration_accepted_at := now();
    end if;
    if not coalesce(new.licence_declaration_accepted, false) then
      new.licence_declaration_accepted_at := null;
    end if;
    return new;
  end if;

  -- Shop owners cannot mark their own licence as admin-verified.
  if tg_op = 'INSERT' then
    new.licence_verified_by_admin := false;
  else
    new.licence_verified_by_admin := old.licence_verified_by_admin;
  end if;

  if new.licence_declaration_accepted and (tg_op = 'INSERT' or not coalesce(old.licence_declaration_accepted, false)
      or new.licence_declaration_accepted_at is distinct from old.licence_declaration_accepted_at) then
    new.licence_declaration_accepted := true;
    new.licence_declaration_accepted_at := now();
  end if;
  if not coalesce(new.licence_declaration_accepted, false) then
    new.licence_declaration_accepted_at := null;
    new.alcohol_enabled := false;
    new.tobacco_vapes_enabled := false;
  end if;
  if new.alcohol_enabled and coalesce(trim(new.premises_licence_number), '') = '' then
    raise exception 'Enter your premises licence number before enabling alcohol';
  end if;
  if (new.alcohol_enabled or new.tobacco_vapes_enabled) and not coalesce(new.licence_declaration_accepted, false) then
    raise exception 'Accept the age-restricted goods declaration before enabling alcohol or tobacco and vapes';
  end if;

  -- Mirror onto the earlier alcohol licence fields used by the launch-pack guard.
  if new.alcohol_enabled and new.licence_declaration_accepted then
    new.alcohol_licence_number := coalesce(nullif(trim(new.premises_licence_number), ''), new.alcohol_licence_number);
    if new.alcohol_licence_confirmed_at is null then new.alcohol_licence_confirmed_at := now(); end if;
  elsif tg_op = 'UPDATE' and old.alcohol_enabled and not new.alcohol_enabled then
    new.alcohol_licence_confirmed_at := null;
  end if;
  return new;
end $$;
drop trigger if exists shops_compliance_guard_trg on public.shops;
create trigger shops_compliance_guard_trg before insert or update on public.shops
  for each row execute function public.shops_compliance_guard();

create or replace function public.shop_listings_master_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_shop shops%rowtype; v_cat text; v_owner boolean;
begin
  if new.master_category_slug is null then
    new.master_category_slug := public.guess_master_category(new.name, new.category);
  end if;
  if new.subcategory_slug is null and new.master_category_slug is not null then
    select slug into new.subcategory_slug from public.master_subcategories
     where category_slug = new.master_category_slug order by sort limit 1;
  end if;
  if new.master_category_slug is not null then
    select name into new.category from public.master_categories where slug = new.master_category_slug;
  end if;
  if new.master_category_slug in ('alcohol','tobacco-vapes') then
    new.age_restricted := true;
    if new.age_kind is null then
      new.age_kind := case when new.master_category_slug = 'alcohol' then 'alcohol'
                           when new.subcategory_slug = 'vapes-eliquids' then 'vape' else 'tobacco' end;
    end if;
  end if;

  v_cat := new.master_category_slug;
  if v_cat in ('alcohol','tobacco-vapes') then
    select * into v_shop from shops where id = new.shop_id;
    v_owner := auth.uid() is not null and not public.is_admin()
               and exists (select 1 from shops s where s.id = new.shop_id and s.owner_id = auth.uid());
    if v_owner then
      if v_cat = 'alcohol' and not (coalesce(v_shop.alcohol_enabled, false) and coalesce(v_shop.licence_declaration_accepted, false)) then
        raise exception 'Enable alcohol and accept the licence declaration in Settings before listing alcohol';
      end if;
      if v_cat = 'tobacco-vapes' and not (coalesce(v_shop.tobacco_vapes_enabled, false) and coalesce(v_shop.licence_declaration_accepted, false)) then
        raise exception 'Enable tobacco and vapes and accept the licence declaration in Settings before listing these products';
      end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists shop_listings_master_guard_trg on public.shop_listings;
create trigger shop_listings_master_guard_trg before insert or update on public.shop_listings
  for each row execute function public.shop_listings_master_guard();

-- Turning a restricted category off hides those live products.
create or replace function public.shops_restricted_withdrawn() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.alcohol_enabled and not new.alcohol_enabled then
    update shop_listings set active = false, updated_at = now()
     where shop_id = new.id and active and master_category_slug = 'alcohol';
  end if;
  if old.tobacco_vapes_enabled and not new.tobacco_vapes_enabled then
    update shop_listings set active = false, updated_at = now()
     where shop_id = new.id and active and master_category_slug = 'tobacco-vapes';
  end if;
  return new;
end $$;
drop trigger if exists shops_restricted_withdrawn_trg on public.shops;
create trigger shops_restricted_withdrawn_trg after update of alcohol_enabled, tobacco_vapes_enabled on public.shops
  for each row execute function public.shops_restricted_withdrawn();

-- Helpful RPC: look up a barcode, insert if the shop is adding a new one.
create or replace function public.upsert_master_product(
  p_barcode text, p_title text, p_brand text default null, p_image text default null,
  p_category text default null, p_subcategory text default null, p_source text default 'shop')
returns public.master_products
language plpgsql security definer set search_path = public as $$
declare v_shop uuid; v_row master_products%rowtype; v_code text;
begin
  v_code := regexp_replace(coalesce(p_barcode,''), '\D', '', 'g');
  if v_code !~ '^[0-9]{6,14}$' then raise exception 'Enter a valid barcode'; end if;
  if coalesce(trim(p_title),'') = '' then raise exception 'Product title is required'; end if;
  select id into v_shop from shops where owner_id = auth.uid() limit 1;
  if v_shop is null and not public.is_admin() then raise exception 'Only a shop owner can add to the barcode catalogue'; end if;

  insert into master_products (barcode, title, brand, image_url, master_category_slug, subcategory_slug, source, created_by_shop_id)
  values (v_code, left(trim(p_title),160), nullif(trim(p_brand),''), nullif(trim(p_image),''),
          p_category, p_subcategory, coalesce(nullif(p_source,''),'shop'), v_shop)
  on conflict (barcode) do update set
    title = coalesce(nullif(excluded.title,''), master_products.title),
    brand = coalesce(excluded.brand, master_products.brand),
    image_url = coalesce(excluded.image_url, master_products.image_url),
    master_category_slug = coalesce(excluded.master_category_slug, master_products.master_category_slug),
    subcategory_slug = coalesce(excluded.subcategory_slug, master_products.subcategory_slug),
    updated_at = now()
  returning * into v_row;
  return v_row;
end $$;
revoke all on function public.upsert_master_product(text,text,text,text,text,text,text) from public, anon;
grant execute on function public.upsert_master_product(text,text,text,text,text,text,text) to authenticated;

grant select on public.master_categories, public.master_subcategories, public.master_products, public.shop_shelves to anon, authenticated;
grant insert, update, delete on public.shop_shelves to authenticated;
grant insert, update on public.master_products to authenticated;
