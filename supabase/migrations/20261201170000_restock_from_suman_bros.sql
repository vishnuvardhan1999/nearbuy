-- ShopNip: one-tap restock from Suman Bros.
-- A shop owner builds a list of products that are low, selling fast, or
-- usually bought from Suman Bros, then places a normal order with Suman Bros
-- at the shop's trade price. Pay on the shop's Suman Bros trade account.
-- Safe to re-run. Does not change existing order totals.

-- Suman Bros shop on ShopNip (supplier for restock orders).
-- c4d4152c-ee20-4cac-a513-5a709f692b5d

-- 1. Columns ---------------------------------------------------------------------------------------------------------
alter table public.orders add column if not exists kind text;
alter table public.orders add column if not exists restock_shop_id uuid references public.shops(id);

do $$ begin
  alter table public.orders add constraint orders_kind_chk
    check (kind is null or kind in ('customer','restock'));
exception when duplicate_object then null; end $$;

create index if not exists orders_restock_shop_idx
  on public.orders (restock_shop_id, created_at desc)
  where kind = 'restock';

grant select (kind, restock_shop_id) on public.orders to anon, authenticated;

-- 2. Trade orders must not auto-decline after 15 minutes ------------------------------------------
create or replace function public.expire_unaccepted_orders()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int := 0;
  v_ids uuid[] := '{}';
  v_o record;
  v_reason text := 'Not accepted within 15 minutes';
  v_updated int;
begin
  for v_o in
    select id
      from orders
     where status = 'placed'
       and created_at <= now() - interval '15 minutes'
       and kind is distinct from 'restock'
     for update skip locked
  loop
    update shop_listings l
       set stock = l.stock + i.qty,
           updated_at = now()
      from order_items i
     where i.order_id = v_o.id
       and i.listing_id = l.id;

    update orders
       set status = 'rejected',
           updated_at = now(),
           reject_reason = coalesce(nullif(btrim(reject_reason), ''), v_reason)
     where id = v_o.id
       and status = 'placed';

    get diagnostics v_updated = row_count;
    if v_updated = 1 then
      insert into order_events(order_id, status, note, by_user)
      values (v_o.id, 'rejected', v_reason, null);
      v_count := v_count + 1;
      v_ids := array_append(v_ids, v_o.id);
    end if;
  end loop;

  return jsonb_build_object('expired', v_count, 'ids', to_jsonb(v_ids));
end $$;

-- 3. SKU / barcode matching (Sage barcodes vs Suman Bros product codes) ---------------------------
create or replace function public.restock_sku_key(p text)
returns text
language sql
immutable
as $$
  select case
    when s is null then null
    when s ~ '^[0-9]+$' then coalesce(nullif(ltrim(s, '0'), ''), s)
    else s
  end
  from (select nullif(upper(trim(coalesce(p, ''))), '') as s) x
$$;

-- 4. Suggestions for the signed-in shop owner ------------------------------------------------------
create or replace function public.restock_suggestions(p_q text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_shop shops%rowtype;
  v_suman constant uuid := 'c4d4152c-ee20-4cac-a513-5a709f692b5d';
  v_q text := nullif(lower(trim(coalesce(p_q, ''))), '');
begin
  if v_uid is null then raise exception 'Please log in'; end if;

  select * into v_shop from shops where owner_id = v_uid;
  if not found then raise exception 'No shop is linked to this account'; end if;
  if v_shop.id = v_suman then return '[]'::jsonb; end if;

  return coalesce((
    with sb as (
      select l.*, p.trade_price as catalog_trade
        from shop_listings l
        left join products p on p.sku = l.sku
       where l.shop_id = v_suman
    ),
    sold as (
      select restock_sku_key(i.sku) as k, sum(i.qty)::int as qty
        from orders o
        join order_items i on i.order_id = o.id
       where o.shop_id = v_shop.id
         and o.created_at >= now() - interval '30 days'
         and o.status not in ('cancelled','rejected')
         and o.kind is distinct from 'restock'
       group by 1
    ),
    matched as (
      select distinct on (sb.id)
             sb.id as listing_id,
             sb.sku,
             coalesce(sb.name, mine.name, sb.sku) as name,
             coalesce(mine.image, sb.image) as image,
             coalesce(mine.category, sb.category) as category,
             mine.id as shop_listing_id,
             mine.stock,
             coalesce(nullif(mine.low_stock_threshold, 0), 3) as threshold,
             coalesce(mine.reorder_qty, 0) as reorder_qty,
             mine.source,
             coalesce(s.qty, 0) as sold_30,
             coalesce(nullif(mine.trade_price, 0), nullif(sb.trade_price, 0), nullif(sb.catalog_trade, 0)) as trade_price
        from shop_listings mine
        join sb on restock_sku_key(mine.sku) = restock_sku_key(sb.sku)
                or (mine.barcode is not null and restock_sku_key(mine.barcode) = restock_sku_key(sb.sku))
                or (sb.barcode is not null and restock_sku_key(sb.barcode) = restock_sku_key(mine.sku))
                or (mine.barcode is not null and sb.barcode is not null
                    and restock_sku_key(mine.barcode) = restock_sku_key(sb.barcode))
        left join sold s on s.k = restock_sku_key(mine.sku) or s.k = restock_sku_key(sb.sku)
       where mine.shop_id = v_shop.id
         and coalesce(mine.source, '') is distinct from 'own'
       order by sb.id, case when sb.active then 0 else 1 end, mine.updated_at desc
    ),
    ranked as (
      select m.*,
             case
               when m.stock is not null and m.stock <= 0 then 'out'
               when m.stock is not null and m.stock <= m.threshold then 'low'
               when m.sold_30 >= 3 then 'selling'
               else 'usual'
             end as reason,
             greatest(1, least(999, coalesce(nullif(m.reorder_qty, 0),
               case
                 when m.stock is not null and m.stock <= 0 then greatest(6, m.sold_30)
                 when m.stock is not null and m.stock <= m.threshold
                   then greatest(1, m.sold_30, (m.threshold * 2) - m.stock)
                 else greatest(1, m.sold_30)
               end))) as suggested_qty
        from matched m
       where m.trade_price is not null and m.trade_price > 0
    ),
    searched as (
      select sb.id as listing_id,
             sb.sku,
             coalesce(sb.name, sb.sku) as name,
             sb.image,
             sb.category,
             mine.id as shop_listing_id,
             mine.stock,
             coalesce(nullif(mine.low_stock_threshold, 0), 3) as threshold,
             coalesce(s.qty, 0) as sold_30,
             coalesce(nullif(mine.trade_price, 0), nullif(sb.trade_price, 0), nullif(sb.catalog_trade, 0)) as trade_price,
             'search'::text as reason,
             greatest(1, least(999, coalesce(nullif(mine.reorder_qty, 0), 1))) as suggested_qty
        from sb
        left join shop_listings mine
          on mine.shop_id = v_shop.id
         and (restock_sku_key(mine.sku) = restock_sku_key(sb.sku)
              or (mine.barcode is not null and restock_sku_key(mine.barcode) = restock_sku_key(sb.sku)))
        left join sold s on s.k = restock_sku_key(sb.sku)
       where v_q is not null
         and length(v_q) >= 2
         and sb.active
         and (lower(coalesce(sb.name, '')) like '%' || v_q || '%'
              or lower(coalesce(sb.sku, '')) like '%' || v_q || '%'
              or lower(coalesce(sb.barcode, '')) like '%' || v_q || '%')
         and coalesce(nullif(sb.trade_price, 0), nullif(sb.catalog_trade, 0), nullif(mine.trade_price, 0)) > 0
       order by case when mine.id is not null then 0 else 1 end, sb.name
       limit 40
    ),
    picked as (
      select listing_id, sku, name, image, category, shop_listing_id, stock, threshold, sold_30, trade_price, reason, suggested_qty
        from searched
       where v_q is not null
      union all
      select listing_id, sku, name, image, category, shop_listing_id, stock, threshold, sold_30, trade_price, reason, suggested_qty
        from (
          select * from ranked
           where v_q is null
           order by case reason when 'out' then 0 when 'low' then 1 when 'selling' then 2 else 3 end,
                    sold_30 desc, name
           limit 80
        ) r
    )
    select jsonb_agg(jsonb_build_object(
      'listing_id', listing_id,
      'sku', sku,
      'name', name,
      'image', image,
      'category', category,
      'shop_listing_id', shop_listing_id,
      'stock', stock,
      'threshold', threshold,
      'sold_30', sold_30,
      'trade_price', trade_price,
      'reason', reason,
      'suggested_qty', suggested_qty
    ) order by case reason when 'out' then 0 when 'low' then 1 when 'selling' then 2 when 'search' then 3 else 4 end,
              sold_30 desc, name)
    from picked
  ), '[]'::jsonb);
end $$;

revoke all on function public.restock_suggestions(text) from public, anon;
grant execute on function public.restock_suggestions(text) to authenticated;

-- 5. Place a trade order with Suman Bros at the shop's trade price --------------------------------
create or replace function public.place_restock_order(p_items jsonb, p_fulfilment text default 'delivery')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_shop shops%rowtype;
  v_suman shops%rowtype;
  v_suman_id constant uuid := 'c4d4152c-ee20-4cac-a513-5a709f692b5d';
  v_order orders%rowtype;
  v_item jsonb;
  v_l shop_listings%rowtype;
  v_mine shop_listings%rowtype;
  v_qty int;
  v_price numeric(10,2);
  v_sub numeric(10,2) := 0;
  v_sku text;
  v_seen uuid[] := '{}';
  v_dist numeric(6,2);
begin
  if v_uid is null then raise exception 'Please log in to place a restock order'; end if;
  if p_fulfilment not in ('collect','delivery') then raise exception 'Choose delivery or collection'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one product to your restock order'; end if;
  if jsonb_array_length(p_items) > 80 then raise exception 'Too many items in one order'; end if;

  select * into v_shop from shops where owner_id = v_uid;
  if not found then raise exception 'No shop is linked to this account'; end if;
  if v_shop.id = v_suman_id then raise exception 'The Suman Bros shop cannot restock from itself'; end if;
  if v_shop.status is distinct from 'approved' then
    raise exception 'Your shop needs to be approved before you can place a restock order'; end if;
  if p_fulfilment = 'delivery' and coalesce(trim(v_shop.address), '') = '' then
    raise exception 'Add your shop address in settings so Suman Bros can deliver'; end if;
  if p_fulfilment = 'delivery' and coalesce(trim(v_shop.postcode), '') = '' then
    raise exception 'Add your shop postcode in settings so Suman Bros can deliver'; end if;
  if coalesce(trim(v_shop.phone), '') = '' then
    raise exception 'Add your shop phone number in settings first'; end if;

  select * into v_suman from shops where id = v_suman_id;
  if not found or not v_suman.active or v_suman.status <> 'approved' then
    raise exception 'Suman Bros is not taking restock orders right now'; end if;

  if p_fulfilment = 'delivery' and v_shop.lat is not null and v_shop.lng is not null
     and v_suman.lat is not null and v_suman.lng is not null then
    v_dist := round((3958.8 * 2 * asin(sqrt(power(sin(radians(v_shop.lat - v_suman.lat)/2),2)
              + cos(radians(v_suman.lat)) * cos(radians(v_shop.lat))
              * power(sin(radians(v_shop.lng - v_suman.lng)/2),2))))::numeric, 2);
  end if;

  insert into orders(
    shop_id, customer_id, customer_name, customer_phone, customer_email,
    fulfilment, delivery_address, delivery_postcode, note,
    payment_method, payment_status, status, delivery_fee,
    delivery_lat, delivery_lng, shop_lat, shop_lng, distance_miles, driver,
    kind, restock_shop_id)
  values (
    v_suman_id, v_uid, v_shop.name, trim(v_shop.phone),
    (select email from auth.users where id = v_uid),
    p_fulfilment,
    case when p_fulfilment = 'delivery' then trim(v_shop.address) end,
    case when p_fulfilment = 'delivery' then upper(trim(v_shop.postcode)) end,
    left('Trade restock for ' || v_shop.name || '. Pay on your Suman Bros account.', 500),
    'pay_at_shop', 'unpaid', 'placed', 0,
    case when p_fulfilment = 'delivery' then v_shop.lat end,
    case when p_fulfilment = 'delivery' then v_shop.lng end,
    case when p_fulfilment = 'delivery' then v_suman.lat end,
    case when p_fulfilment = 'delivery' then v_suman.lng end,
    case when p_fulfilment = 'delivery' then v_dist end,
    case when p_fulfilment = 'delivery' then 'shop' end,
    'restock', v_shop.id)
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 999 then raise exception 'Invalid quantity'; end if;
    v_sku := nullif(trim(coalesce(v_item->>'sku','')), '');
    if v_sku is null then raise exception 'An item in your restock order is missing a product code'; end if;

    select * into v_l
      from shop_listings
     where shop_id = v_suman_id
       and (restock_sku_key(sku) = restock_sku_key(v_sku)
            or (barcode is not null and restock_sku_key(barcode) = restock_sku_key(v_sku)))
     order by case when active then 0 else 1 end
     for update
     limit 1;
    if not found then raise exception '% is not on the Suman Bros list', v_sku; end if;
    if v_l.id = any (v_seen) then raise exception 'Duplicate item in the order'; end if;
    v_seen := v_seen || v_l.id;

    select * into v_mine
      from shop_listings
     where shop_id = v_shop.id
       and (restock_sku_key(sku) = restock_sku_key(v_l.sku)
            or restock_sku_key(sku) = restock_sku_key(v_sku)
            or (barcode is not null and restock_sku_key(barcode) = restock_sku_key(v_l.sku))
            or (v_l.barcode is not null and restock_sku_key(sku) = restock_sku_key(v_l.barcode)))
     order by updated_at desc
     limit 1;

    v_price := coalesce(nullif(v_mine.trade_price, 0), nullif(v_l.trade_price, 0),
                        (select nullif(p.trade_price, 0) from products p where p.sku = v_l.sku));
    if v_price is null or v_price <= 0 then
      raise exception 'No trade price for %', coalesce(v_l.name, v_l.sku);
    end if;

    -- Warehouse fulfilment: never block a trade order on the retail listing's stock figure.
    update shop_listings
       set stock = greatest(0, stock - v_qty), updated_at = now()
     where id = v_l.id;

    insert into order_items(order_id, listing_id, sku, name, image, unit_price, qty)
    values (v_order.id, v_l.id, v_l.sku, coalesce(v_l.name, v_l.sku), v_l.image, v_price, v_qty);
    v_sub := v_sub + v_price * v_qty;
  end loop;

  update orders set subtotal = v_sub, total = v_sub, total_at_place = v_sub where id = v_order.id;
  insert into order_events(order_id, status, by_user) values (v_order.id, 'placed', v_uid);

  return jsonb_build_object(
    'id', v_order.id,
    'order_number', 'NB-' || v_order.order_no,
    'total', v_sub,
    'fulfilment', p_fulfilment,
    'payment_method', 'pay_at_shop',
    'payment_status', 'unpaid');
end $$;

revoke all on function public.place_restock_order(jsonb, text) from public, anon;
grant execute on function public.place_restock_order(jsonb, text) to authenticated;

comment on function public.restock_suggestions(text) is
  'Seller restock list: low or fast-selling products, plus usual Suman Bros lines, at trade price.';
comment on function public.place_restock_order(jsonb, text) is
  'Places a trade restock order with Suman Bros at the calling shop''s trade prices.';

-- 6. Shop-owned regulars (opt-in texts, off by default) ------------------------------------------
-- Sellers only see a first name or initial and an order count. Phone numbers stay on the server
-- and are used only by the order-alert SMS path when the customer has opted in.

create or replace function public.regular_display_name(p_name text)
returns text
language sql
immutable
as $$
  select case
    when n is null then 'Regular'
    when n ~ '@' then upper(left(n, 1)) || '.'
    when split[1] ~ '^[A-Za-z][A-Za-z''’\-]{1,39}$' then initcap(split[1])
    else upper(left(n, 1)) || '.'
  end
  from (
    select n, regexp_split_to_array(n, '\s+') as split
    from (select nullif(btrim(p_name), '') as n) x
  ) y
$$;

create table if not exists public.shop_regular_optins (
  shop_id uuid not null references public.shops(id) on delete cascade,
  customer_id uuid not null references auth.users(id) on delete cascade,
  opted_in boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (shop_id, customer_id)
);
alter table public.shop_regular_optins enable row level security;
drop policy if exists "regular optin own" on public.shop_regular_optins;
create policy "regular optin own" on public.shop_regular_optins
  for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());

create table if not exists public.shop_regular_sends (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  created_at timestamptz not null default now(),
  recipient_count integer not null default 0,
  kind text not null check (kind in ('message','deal')),
  listing_id uuid
);
alter table public.shop_regular_sends enable row level security;
drop policy if exists "regular sends owner read" on public.shop_regular_sends;
create policy "regular sends owner read" on public.shop_regular_sends
  for select using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()) or is_admin());
create index if not exists shop_regular_sends_shop_idx
  on public.shop_regular_sends (shop_id, created_at desc);

grant select, insert, update, delete on public.shop_regular_optins to authenticated;
grant select on public.shop_regular_sends to authenticated;

-- Customer: switch texts from a shop on or off (off unless they opt in).
create or replace function public.set_regular_optin(p_shop uuid, p_on boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_shop shops%rowtype;
begin
  if v_uid is null then raise exception 'Please log in'; end if;
  if p_shop is null then raise exception 'Choose a shop'; end if;
  if p_on is null then raise exception 'Choose on or off'; end if;
  select * into v_shop from shops where id = p_shop;
  if not found or not v_shop.active or v_shop.status is distinct from 'approved' then
    raise exception 'That shop is not available'; end if;
  if v_shop.owner_id = v_uid then raise exception 'You cannot opt in to texts from your own shop'; end if;
  insert into shop_regular_optins(shop_id, customer_id, opted_in, updated_at)
  values (p_shop, v_uid, p_on, now())
  on conflict (shop_id, customer_id) do update
    set opted_in = excluded.opted_in, updated_at = now();
  return p_on;
end $$;

revoke all on function public.set_regular_optin(uuid, boolean) from public, anon;
grant execute on function public.set_regular_optin(uuid, boolean) to authenticated;

create or replace function public.regular_optin_get(p_shop uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_on boolean;
begin
  if v_uid is null or p_shop is null then return false; end if;
  select opted_in into v_on from shop_regular_optins
   where shop_id = p_shop and customer_id = v_uid;
  return coalesce(v_on, false);
end $$;

revoke all on function public.regular_optin_get(uuid) from public, anon;
grant execute on function public.regular_optin_get(uuid) to authenticated;

-- Shops the signed-in customer has ordered from, with their opt-in (false if never switched on).
create or replace function public.my_regular_optins()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Please log in'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'shop_id', s.id,
      'name', s.name,
      'opted_in', coalesce(o.opted_in, false),
      'order_count', c.n
    ) order by s.name)
    from (
      select shop_id, count(*)::int as n
        from orders
       where customer_id = v_uid
         and status not in ('cancelled','rejected')
         and kind is distinct from 'restock'
       group by shop_id
    ) c
    join shops s on s.id = c.shop_id
    left join shop_regular_optins o on o.shop_id = s.id and o.customer_id = v_uid
  ), '[]'::jsonb);
end $$;

revoke all on function public.my_regular_optins() from public, anon;
grant execute on function public.my_regular_optins() to authenticated;

-- Seller list: first name or initial and order count only. No email or phone.
create or replace function public.shop_regulars()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_shop shops%rowtype;
begin
  if v_uid is null then raise exception 'Please log in'; end if;
  select * into v_shop from shops where owner_id = v_uid;
  if not found then raise exception 'No shop is linked to this account'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', public.regular_display_name(c.nm),
      'order_count', c.n
    ) order by c.n desc, c.last_at desc)
    from (
      select o.customer_id,
             count(*)::int as n,
             max(o.created_at) as last_at,
             (array_agg(o.customer_name order by o.created_at desc))[1] as nm
        from orders o
        join shop_regular_optins opt
          on opt.shop_id = o.shop_id
         and opt.customer_id = o.customer_id
         and opt.opted_in
       where o.shop_id = v_shop.id
         and o.customer_id is not null
         and o.status not in ('cancelled','rejected')
         and o.kind is distinct from 'restock'
       group by o.customer_id
      having count(*) >= 2
    ) c
  ), '[]'::jsonb);
end $$;

revoke all on function public.shop_regulars() from public, anon;
grant execute on function public.shop_regulars() to authenticated;

comment on function public.shop_regulars() is
  'Opted-in repeat customers for the signed-in shop owner: first name or initial and order count only.';
comment on function public.set_regular_optin(uuid, boolean) is
  'Customer opt-in for texts from a shop about that shop’s deals and messages. Off unless switched on.';
