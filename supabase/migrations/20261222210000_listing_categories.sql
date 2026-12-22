-- ShopNip Â· Master categories on products.
-- Every product gets a ShopNip category + subcategory, filled in for the seller:
--   1. an admin mapping for the shop's own label ("Parcel Tapes" â†’ Packaging & Post / Parcel & Packing Tape)
--   2. the same barcode already categorised in another shop
--   3. the keyword guess the app sends (category_source = 'auto')
-- A seller's own choice (category_source = 'manual') is never overwritten.

create or replace function public.cat_norm(t text) returns text
language sql immutable parallel safe as $$
  select nullif(lower(regexp_replace(btrim(coalesce(t, '')), '\s+', ' ', 'g')), '')
$$;

alter table public.shop_listings add column if not exists master_category_slug text;
alter table public.shop_listings add column if not exists subcategory_slug text;
alter table public.shop_listings add column if not exists category_source text;
alter table public.shop_listings add column if not exists shelf_id uuid;
do $$ begin
  alter table public.shop_listings add constraint shop_listings_category_source_chk
    check (category_source is null or category_source in ('auto', 'map', 'barcode', 'manual'));
exception when duplicate_object then null; end $$;
create index if not exists shop_listings_master_cat_idx on public.shop_listings (master_category_slug, subcategory_slug);
create index if not exists shop_listings_cat_norm_idx on public.shop_listings (public.cat_norm(category));
create index if not exists shop_listings_barcode_idx on public.shop_listings (barcode) where barcode is not null;

create table if not exists public.category_map (
  source text primary key check (source = public.cat_norm(source)),
  cat_slug text not null,
  sub_slug text,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table public.category_map enable row level security;
drop policy if exists "category map admin" on public.category_map;
create policy "category map admin" on public.category_map for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.listing_category_assign() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_cat text := new.master_category_slug;
  v_sub text := new.subcategory_slug;
  v_src text := coalesce(new.category_source, 'auto');
  v_bc text := nullif(regexp_replace(coalesce(new.barcode, ''), '\D', '', 'g'), '');
  v_top public.categories%rowtype;
  m_cat text; m_sub text;
begin
  if tg_op = 'UPDATE'
     and new.category_source is not distinct from old.category_source
     and new.master_category_slug is not distinct from old.master_category_slug
     and new.subcategory_slug is not distinct from old.subcategory_slug
     and new.category is not distinct from old.category
     and new.barcode is not distinct from old.barcode then
    return new;
  end if;

  if v_src <> 'manual' then
    select m.cat_slug, m.sub_slug into m_cat, m_sub from public.category_map m where m.source = public.cat_norm(new.category);
    if m_cat is not null then
      v_cat := m_cat; v_sub := m_sub; v_src := 'map';
    elsif v_bc is not null then
      select l.master_category_slug, l.subcategory_slug into m_cat, m_sub
        from public.shop_listings l
        where l.barcode = v_bc and l.id <> new.id and l.master_category_slug is not null
          and l.category_source in ('manual', 'map')
        order by (l.category_source = 'manual') desc, l.updated_at desc nulls last
        limit 1;
      if m_cat is not null then v_cat := m_cat; v_sub := m_sub; v_src := 'barcode'; else v_src := 'auto'; end if;
    else
      v_src := 'auto';
    end if;
  end if;

  if v_cat is not null then
    select * into v_top from public.categories where slug = v_cat and parent_id is null;
    if v_top.id is null then
      v_cat := null; v_sub := null;
    elsif v_sub is not null and not exists (select 1 from public.categories c where c.parent_id = v_top.id and c.slug = v_sub) then
      v_sub := null;
    end if;
  end if;
  if v_cat is null and v_src = 'manual' then v_src := 'auto'; end if;

  new.master_category_slug := v_cat;
  new.subcategory_slug := v_sub;
  new.category_source := v_src;

  if v_top.id is not null and v_top.age_restricted then
    new.age_restricted := true;
    if new.age_kind is null then
      new.age_kind := case
        when v_cat in ('beer-cider', 'wine', 'spirits') then 'alcohol'
        when v_sub in ('vape-kits', 'e-liquids') then 'vape'
        when v_sub in ('nicotine-pouches', 'lighters-matches') then 'other'
        when v_cat = 'tobacco-vapes' then 'tobacco'
        else 'other' end;
    end if;
  end if;
  return new;
end $$;

-- Named to sort before shop_listings_launch_guard_trg, so the licence check sees age_kind.
drop trigger if exists shop_listings_category_trg on public.shop_listings;
create trigger shop_listings_category_trg
  before insert or update of category, barcode, master_category_slug, subcategory_slug, category_source
  on public.shop_listings for each row execute function public.listing_category_assign();

-- Admin: point a shop label at a category (empty p_cat removes the mapping). Returns products updated.
create or replace function public.admin_map_category(p_source text, p_cat text, p_sub text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare v_src text := public.cat_norm(p_source); v_top uuid; v_n integer;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if v_src is null then raise exception 'Choose a shop label to map'; end if;
  if nullif(p_cat, '') is null then
    delete from public.category_map where source = v_src;
    update public.shop_listings set category_source = 'auto', master_category_slug = null, subcategory_slug = null
      where public.cat_norm(category) = v_src and category_source = 'map';
    get diagnostics v_n = row_count;
    return v_n;
  end if;
  select id into v_top from public.categories where slug = p_cat and parent_id is null;
  if v_top is null then raise exception 'Unknown category %', p_cat; end if;
  if nullif(p_sub, '') is not null and not exists (select 1 from public.categories where parent_id = v_top and slug = p_sub) then
    raise exception 'Unknown subcategory % in %', p_sub, p_cat;
  end if;
  insert into public.category_map (source, cat_slug, sub_slug, updated_at, updated_by)
    values (v_src, p_cat, nullif(p_sub, ''), now(), auth.uid())
    on conflict (source) do update set cat_slug = excluded.cat_slug, sub_slug = excluded.sub_slug,
      updated_at = now(), updated_by = auth.uid();
  update public.shop_listings set category_source = 'auto'
    where public.cat_norm(category) = v_src and coalesce(category_source, 'auto') <> 'manual';
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.admin_map_category(text, text, text) from public, anon;
grant execute on function public.admin_map_category(text, text, text) to authenticated;

-- Admin: every shop label with its product count, current mapping and where its products sit now.
create or replace function public.admin_category_labels()
returns table (label text, source text, products bigint, live bigint, map_cat text, map_sub text, placed jsonb, samples text[])
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
  with l as (
    select public.cat_norm(x.category) src, x.category, x.name, x.active, x.updated_at,
           coalesce(x.master_category_slug, '') || '/' || coalesce(x.subcategory_slug, '') k
    from public.shop_listings x
  ), d as (
    select src, jsonb_object_agg(k, n) placed from (select src, k, count(*) n from l group by src, k) z group by src
  )
  select min(l.category), l.src, count(*), count(*) filter (where l.active), m.cat_slug, m.sub_slug, d.placed,
         (array_agg(l.name order by l.updated_at desc nulls last))[1:4]
  from l left join public.category_map m on m.source = l.src left join d on d.src is not distinct from l.src
  group by l.src, m.cat_slug, m.sub_slug, d.placed
  order by (m.cat_slug is null) desc, count(*) desc;
end $$;
revoke all on function public.admin_category_labels() from public, anon;
grant execute on function public.admin_category_labels() to authenticated;


-- Seed: ShopNip master categories (docs/master-categories.csv) and shop-label mappings.
insert into public.categories (slug, name, sort, age_restricted) values
  ('fruit-veg','Fruit & Veg',10,false),
  ('milk-dairy-eggs','Milk, Dairy & Eggs',20,false),
  ('meat-fish','Meat, Fish & Deli',30,false),
  ('food-to-go','Food to Go & Ready Meals',40,false),
  ('bakery','Bread & Bakery',50,false),
  ('frozen','Frozen',60,false),
  ('food-cupboard','Food Cupboard',70,false),
  ('crisps-snacks','Crisps, Snacks & Nuts',80,false),
  ('chocolate-sweets','Chocolate & Sweets',90,false),
  ('biscuits-cakes','Biscuits & Cakes',100,false),
  ('soft-drinks','Soft Drinks',110,false),
  ('beer-cider','Beer & Cider (18+)',120,true),
  ('wine','Wine (18+)',130,true),
  ('spirits','Spirits & Liqueurs (18+)',140,true),
  ('tobacco-vapes','Tobacco & Vapes (18+)',150,true),
  ('household-cleaning','Household & Cleaning',160,false),
  ('health-beauty','Health & Beauty',170,false),
  ('baby-toddler','Baby & Toddler',180,false),
  ('pet-supplies','Pet Supplies',190,false),
  ('stationery-office','Stationery & Office',200,false),
  ('packaging-post','Packaging & Post',210,false),
  ('arts-crafts','Arts & Crafts',220,false),
  ('cards-gifts-party','Cards, Gifts & Party',230,false),
  ('hardware-diy','Hardware & Electrical',240,false),
  ('other','Other Essentials',250,false)
on conflict do nothing;

insert into public.categories (parent_id, slug, name, sort, age_restricted)
select p.id, v.slug, v.name, v.sort, p.age_restricted
from (values
  ('fruit-veg','fresh-fruit','Fresh Fruit',10),
  ('fruit-veg','fresh-veg','Fresh Vegetables',20),
  ('fruit-veg','salad-herbs','Salad & Herbs',30),
  ('fruit-veg','potatoes-onions','Potatoes, Onions & Garlic',40),
  ('milk-dairy-eggs','milk','Milk',10),
  ('milk-dairy-eggs','plant-based-dairy','Plant Milk & Dairy-Free',20),
  ('milk-dairy-eggs','cheese','Cheese',30),
  ('milk-dairy-eggs','yoghurts-desserts','Yoghurts & Desserts',40),
  ('milk-dairy-eggs','cream-butter','Butter, Spreads & Cream',50),
  ('milk-dairy-eggs','eggs','Eggs',60),
  ('meat-fish','fresh-meat-poultry','Fresh Meat & Poultry',10),
  ('meat-fish','bacon-sausages','Bacon & Sausages',20),
  ('meat-fish','cooked-meats','Cooked Meats & Deli',30),
  ('meat-fish','fish-seafood','Fish & Seafood',40),
  ('meat-fish','meat-free','Meat-Free & Vegan',50),
  ('food-to-go','sandwiches-wraps','Sandwiches & Wraps',10),
  ('food-to-go','ready-meals','Ready Meals',20),
  ('food-to-go','pies-pastries','Pies, Pasties & Sausage Rolls',30),
  ('food-to-go','salads-snack-pots','Salads, Dips & Snack Pots',40),
  ('food-to-go','hot-food','Hot Food',50),
  ('bakery','bread','Bread',10),
  ('bakery','rolls-wraps','Rolls, Bagels & Wraps',20),
  ('bakery','croissants-pastries','Croissants, Crumpets & Pastries',30),
  ('frozen','ice-cream','Ice Cream & Lollies',10),
  ('frozen','frozen-meals-pizza','Frozen Pizza & Ready Meals',20),
  ('frozen','frozen-meat-fish','Frozen Meat & Fish',30),
  ('frozen','frozen-veg-chips','Frozen Veg & Chips',40),
  ('frozen','frozen-desserts','Frozen Desserts',50),
  ('frozen','ice','Ice',60),
  ('food-cupboard','breakfast-cereals','Cereals & Breakfast',10),
  ('food-cupboard','tea-coffee','Tea, Coffee & Hot Drinks',20),
  ('food-cupboard','tinned-food','Tins & Cans',30),
  ('food-cupboard','pasta-rice-noodles','Pasta, Rice & Noodles',40),
  ('food-cupboard','soups','Soups',50),
  ('food-cupboard','cooking-sauces','Cooking Sauces, Gravy & Stock',60),
  ('food-cupboard','condiments','Table Sauces & Condiments',70),
  ('food-cupboard','herbs-spices','Herbs, Spices & Seasoning',80),
  ('food-cupboard','baking-ingredients','Baking, Flour, Sugar & Oil',90),
  ('food-cupboard','spreads','Jams, Honey & Spreads',100),
  ('food-cupboard','world-foods','World Foods',110),
  ('food-cupboard','free-from','Free From',120),
  ('crisps-snacks','crisps','Crisps',10),
  ('crisps-snacks','nuts-seeds','Nuts & Seeds',20),
  ('crisps-snacks','popcorn-pretzels','Popcorn & Pretzels',30),
  ('crisps-snacks','meat-snacks','Meat Snacks',40),
  ('crisps-snacks','crackers','Crackers & Rice Cakes',50),
  ('chocolate-sweets','chocolate-bars','Chocolate Bars',10),
  ('chocolate-sweets','sharing-chocolate','Sharing Bags & Blocks',20),
  ('chocolate-sweets','sweets','Sweets',30),
  ('chocolate-sweets','mints-gum','Mints & Chewing Gum',40),
  ('chocolate-sweets','boxed-chocolates','Boxed Chocolates & Gifts',50),
  ('chocolate-sweets','seasonal-confectionery','Easter & Christmas Treats',60),
  ('biscuits-cakes','biscuits','Biscuits',10),
  ('biscuits-cakes','snack-cakes','Cakes & Snack Cakes',20),
  ('biscuits-cakes','cereal-bars','Cereal & Protein Bars',30),
  ('soft-drinks','fizzy-drinks','Fizzy Drinks',10),
  ('soft-drinks','water','Water',20),
  ('soft-drinks','juices-smoothies','Juices & Smoothies',30),
  ('soft-drinks','energy-drinks','Energy Drinks',40),
  ('soft-drinks','sports-drinks','Sports & Protein Drinks',50),
  ('soft-drinks','squash','Squash & Cordials',60),
  ('soft-drinks','mixers','Mixers & Tonic',70),
  ('soft-drinks','milk-drinks','Milkshakes & Iced Coffee',80),
  ('beer-cider','lager','Lager',10),
  ('beer-cider','ale-stout','Ales, Bitters & Stouts',20),
  ('beer-cider','craft-beer','Craft & World Beer',30),
  ('beer-cider','cider','Cider',40),
  ('beer-cider','low-no-alcohol','Low & No Alcohol',50),
  ('wine','red-wine','Red Wine',10),
  ('wine','white-wine','White Wine',20),
  ('wine','rose-wine','RosÃ© Wine',30),
  ('wine','sparkling-wine','Champagne & Sparkling',40),
  ('wine','fortified-wine','Port, Sherry & Fortified',50),
  ('spirits','vodka','Vodka',10),
  ('spirits','gin','Gin',20),
  ('spirits','whisky','Whisky & Bourbon',30),
  ('spirits','rum','Rum',40),
  ('spirits','brandy-cognac','Brandy & Cognac',50),
  ('spirits','tequila-other','Tequila & Other Spirits',60),
  ('spirits','liqueurs','Liqueurs & Aperitifs',70),
  ('spirits','ready-to-drink','Pre-Mixed Cans & RTDs',80),
  ('tobacco-vapes','cigarettes','Cigarettes',10),
  ('tobacco-vapes','rolling-tobacco','Rolling Tobacco',20),
  ('tobacco-vapes','papers-filters','Papers & Filters',30),
  ('tobacco-vapes','cigars','Cigars',40),
  ('tobacco-vapes','vape-kits','Vape Kits & Pods',50),
  ('tobacco-vapes','e-liquids','E-Liquids',60),
  ('tobacco-vapes','nicotine-pouches','Nicotine Pouches',70),
  ('tobacco-vapes','lighters-matches','Lighters & Smoking Accessories',80),
  ('household-cleaning','cleaning-supplies','Cleaning Sprays & Bleach',10),
  ('household-cleaning','washing-up','Washing Up & Dishwasher',20),
  ('household-cleaning','laundry','Laundry',30),
  ('household-cleaning','toilet-kitchen-roll','Toilet Roll, Tissues & Kitchen Roll',40),
  ('household-cleaning','bin-bags','Bin Bags & Carrier Bags',50),
  ('household-cleaning','foil-cling','Foil, Cling Film & Food Bags',60),
  ('household-cleaning','food-storage','Food Containers & Foil Trays',70),
  ('household-cleaning','disposables','Disposable Cups, Plates & Cutlery',80),
  ('household-cleaning','air-fresheners','Air Fresheners',90),
  ('household-cleaning','kitchenware','Kitchenware & Utensils',100),
  ('health-beauty','medicines','Medicines & Pain Relief',10),
  ('health-beauty','first-aid','Plasters & First Aid',20),
  ('health-beauty','vitamins','Vitamins & Supplements',30),
  ('health-beauty','oral-care','Dental Care',40),
  ('health-beauty','bath-shower','Bath, Shower & Soap',50),
  ('health-beauty','hair-care','Hair Care',60),
  ('health-beauty','deodorants','Deodorants',70),
  ('health-beauty','shaving','Shaving & Hair Removal',80),
  ('health-beauty','skincare','Skin Care & Sun Care',90),
  ('health-beauty','feminine-care','Feminine Care',100),
  ('health-beauty','sexual-health','Condoms & Sexual Health',110),
  ('health-beauty','makeup','Make-Up & Nails',120),
  ('baby-toddler','nappies-wipes','Nappies & Wipes',10),
  ('baby-toddler','baby-food','Baby Food & Milk',20),
  ('baby-toddler','baby-toiletries','Baby Toiletries & Accessories',30),
  ('pet-supplies','dog-food','Dog Food & Treats',10),
  ('pet-supplies','cat-food','Cat Food & Treats',20),
  ('pet-supplies','cat-litter','Cat Litter',30),
  ('pet-supplies','other-pets','Small Animal, Bird & Fish',40),
  ('pet-supplies','pet-accessories','Pet Accessories',50),
  ('stationery-office','pens','Pens',10),
  ('stationery-office','pencils','Pencils, Sharpeners & Erasers',20),
  ('stationery-office','colouring','Colouring Pencils, Crayons & Felt Tips',30),
  ('stationery-office','markers-highlighters','Markers & Highlighters',40),
  ('stationery-office','notebooks','Notebooks & Exercise Books',50),
  ('stationery-office','notepads','Notepads & Sticky Notes',60),
  ('stationery-office','paper-card','Copier Paper & Card',70),
  ('stationery-office','files-folders','Files, Folders & Filing',80),
  ('stationery-office','envelopes','Envelopes',90),
  ('stationery-office','labels-tags','Labels & Tags',100),
  ('stationery-office','tapes-glue','Tape, Glue & Adhesives',110),
  ('stationery-office','desk-essentials','Desk Essentials',120),
  ('stationery-office','maths-geometry','Maths & Geometry',130),
  ('stationery-office','pencil-cases','Pencil Cases & School Bags',140),
  ('stationery-office','ink-refills','Printer Ink & Refills',150),
  ('stationery-office','diaries-calendars','Diaries & Calendars',160),
  ('packaging-post','parcel-tape','Parcel & Packing Tape',10),
  ('packaging-post','mailing-bags','Mailing Bags',20),
  ('packaging-post','padded-envelopes','Padded & Bubble Envelopes',30),
  ('packaging-post','boxes','Cardboard Boxes',40),
  ('packaging-post','bubble-wrap','Bubble Wrap & Void Fill',50),
  ('packaging-post','postal-tubes','Postal Tubes',60),
  ('packaging-post','grip-seal','Grip Seal Bags',70),
  ('packaging-post','string-twine','String & Twine',80),
  ('arts-crafts','paints','Paints',10),
  ('arts-crafts','paint-brushes','Paint Brushes',20),
  ('arts-crafts','sketch-pads','Sketch Pads & Art Paper',30),
  ('arts-crafts','craft-essentials','Craft Essentials',40),
  ('arts-crafts','activity-books','Activity & Colouring Books',50),
  ('cards-gifts-party','greeting-cards','Greeting Cards',10),
  ('cards-gifts-party','gift-bags','Gift Bags',20),
  ('cards-gifts-party','gift-wrap','Gift Wrap, Bows & Ribbons',30),
  ('cards-gifts-party','latex-balloons','Balloons',40),
  ('cards-gifts-party','number-balloons','Number & Age Balloons',50),
  ('cards-gifts-party','balloon-accessories','Balloon Pumps, Helium & Accessories',60),
  ('cards-gifts-party','party-tableware','Party Tableware',70),
  ('cards-gifts-party','party-decorations','Banners, Bunting & Decorations',80),
  ('cards-gifts-party','badges','Badges',90),
  ('cards-gifts-party','party-poppers','Party Poppers, Blowers & Crackers',100),
  ('cards-gifts-party','candles','Candles',110),
  ('cards-gifts-party','seasonal','Christmas & Seasonal',120),
  ('cards-gifts-party','toys-games','Toys & Games',130),
  ('hardware-diy','batteries','Batteries',10),
  ('hardware-diy','light-bulbs','Light Bulbs & Torches',20),
  ('hardware-diy','phone-accessories','Phone Chargers & Cables',30),
  ('hardware-diy','plugs-extensions','Plugs, Adaptors & Extensions',40),
  ('hardware-diy','tools-fixings','Tools, Tape & Fixings',50),
  ('hardware-diy','car-bike','Car & Bike',60),
  ('hardware-diy','umbrellas-travel','Umbrellas & Travel',70),
  ('other','news-magazines','Newspapers & Magazines',10),
  ('other','topups','Mobile Top-Ups & Gift Cards',20),
  ('other','miscellaneous','Miscellaneous',30)
) v(parent, slug, name, sort)
join public.categories p on p.slug = v.parent and p.parent_id is null
on conflict do nothing;

insert into public.category_map (source, cat_slug, sub_slug) values
  ('*2027 diaries','stationery-office','diaries-calendars'),
  ('*diaries & calendars','stationery-office','diaries-calendars'),
  ('activity & colouring books','arts-crafts','activity-books'),
  ('badges','cards-gifts-party','badges'),
  ('balloon accessories','cards-gifts-party','balloon-accessories'),
  ('ballpoint pens','stationery-office','pens'),
  ('banners','cards-gifts-party','party-decorations'),
  ('bin bags & sacks','household-cleaning','bin-bags'),
  ('blowers','cards-gifts-party','party-poppers'),
  ('bows','cards-gifts-party','gift-wrap'),
  ('boxes','packaging-post','boxes'),
  ('bubble wrap','packaging-post','bubble-wrap'),
  ('bunting','cards-gifts-party','party-decorations'),
  ('candles','cards-gifts-party','candles'),
  ('carrier bags','household-cleaning','bin-bags'),
  ('clipboards','stationery-office','files-folders'),
  ('colouring pencils','stationery-office','colouring'),
  ('copier paper','stationery-office','paper-card'),
  ('craft essentials','arts-crafts','craft-essentials'),
  ('cups','household-cleaning','disposables'),
  ('cutlery & straws','household-cleaning','disposables'),
  ('display books','stationery-office','files-folders'),
  ('dividers','stationery-office','files-folders'),
  ('document wallets','stationery-office','files-folders'),
  ('double sided tape','stationery-office','tapes-glue'),
  ('envelopes','stationery-office','envelopes'),
  ('exercise books','stationery-office','notebooks'),
  ('files & folders','stationery-office','files-folders'),
  ('foil containers','household-cleaning','food-storage'),
  ('foil rolls','household-cleaning','foil-cling'),
  ('food containers','household-cleaning','food-storage'),
  ('gift bags','cards-gifts-party','gift-bags'),
  ('gift wrap','cards-gifts-party','gift-wrap'),
  ('glue sticks','stationery-office','tapes-glue'),
  ('greeting cards','cards-gifts-party','greeting-cards'),
  ('grip seal bags','packaging-post','grip-seal'),
  ('highlighters','stationery-office','markers-highlighters'),
  ('ink & refills','stationery-office','ink-refills'),
  ('labels & tags','stationery-office','labels-tags'),
  ('latex balloons','cards-gifts-party','latex-balloons'),
  ('mailing bags','packaging-post','mailing-bags'),
  ('markers','stationery-office','markers-highlighters'),
  ('maths & geometry sets','stationery-office','maths-geometry'),
  ('napkins','household-cleaning','disposables'),
  ('notebooks','stationery-office','notebooks'),
  ('notepads','stationery-office','notepads'),
  ('number & age balloons','cards-gifts-party','number-balloons'),
  ('other disposables','household-cleaning','disposables'),
  ('padded & bubble envelopes','packaging-post','padded-envelopes'),
  ('paint brushes','arts-crafts','paint-brushes'),
  ('paints','arts-crafts','paints'),
  ('parcel tapes','packaging-post','parcel-tape'),
  ('party poppers','cards-gifts-party','party-poppers'),
  ('pencil cases','stationery-office','pencil-cases'),
  ('pencils','stationery-office','pencils'),
  ('pens','stationery-office','pens'),
  ('plates & bowls','household-cleaning','disposables'),
  ('postal tubes','packaging-post','postal-tubes'),
  ('pumps & helium','cards-gifts-party','balloon-accessories'),
  ('punched pockets','stationery-office','files-folders'),
  ('pva & liquid glue','stationery-office','tapes-glue'),
  ('ribbons','cards-gifts-party','gift-wrap'),
  ('sketch pads','arts-crafts','sketch-pads'),
  ('sticky notes','stationery-office','notepads'),
  ('sticky tack & pads','stationery-office','tapes-glue'),
  ('string & twine','packaging-post','string-twine'),
  ('super glue','stationery-office','tapes-glue'),
  ('activity books','arts-crafts','activity-books'),
  ('batteries','hardware-diy','batteries'),
  ('christmas acetate cards','cards-gifts-party','greeting-cards'),
  ('christmas crackers','cards-gifts-party','party-poppers'),
  ('christmas giftwrap / rollwrap','cards-gifts-party','gift-wrap'),
  ('desk essentials','stationery-office','desk-essentials'),
  ('diaries & calendars','stationery-office','diaries-calendars'),
  ('disposables','household-cleaning','disposables'),
  ('giftwrap','cards-gifts-party','gift-wrap'),
  ('lighters + smokers accessories','tobacco-vapes','lighters-matches'),
  ('packaging & mailing','packaging-post','mailing-bags'),
  ('pens pencils','stationery-office','pencils'),
  ('road signs','cards-gifts-party','party-decorations'),
  ('smoking accessories','tobacco-vapes','lighters-matches'),
  ('summer toys','cards-gifts-party','toys-games'),
  ('tapes','stationery-office','tapes-glue'),
  ('tapes & adhesives','stationery-office','tapes-glue'),
  ('toys','cards-gifts-party','toys-games'),
  ('umbrella','hardware-diy','umbrellas-travel')
on conflict (source) do nothing;

-- Re-run the assignment on every existing product (labels mapped above get their category now).
update public.shop_listings set category_source = 'auto' where category_source is null;
