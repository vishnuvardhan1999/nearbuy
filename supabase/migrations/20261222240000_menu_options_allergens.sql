-- ShopNip · Restaurant menus: options/modifiers (size, extras, sauces) and the 14 UK allergens on any listing.
-- shop_listings.options = [{"name":"Size","min":1,"max":1,"choices":[{"name":"Regular","price":0},{"name":"Large","price":1.5}]}, ...]
-- The basket sends each line's picks as items[].options = [{"g":"Size","c":["Large"]}]. place_order checks them against
-- the listing, adds the extra prices on the server, and saves the line as "Burger (Large, Cheese)" so every existing
-- order screen, receipt and alert shows the choices. The same item with different choices can be in one basket.
-- place_order below is the live definition (tips, coupons, bag fee, card-only delivery) with only the options added.
-- Safe to re-run.

alter table public.shop_listings add column if not exists options jsonb;
alter table public.shop_listings add column if not exists allergens text[];
alter table public.order_items add column if not exists options jsonb;
do $$ begin
  alter table public.shop_listings add constraint shop_listings_options_chk
    check (options is null or (jsonb_typeof(options) = 'array' and jsonb_array_length(options) <= 12 and octet_length(options::text) <= 20000));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.shop_listings add constraint shop_listings_allergens_chk
    check (allergens is null or allergens <@ array['celery','gluten','crustaceans','eggs','fish','lupin','milk','molluscs','mustard','nuts','peanuts','sesame','soya','sulphites']::text[]);
exception when duplicate_object then null; end $$;

create or replace function menu_line(p_groups jsonb, p_pick jsonb, p_name text) returns jsonb
language plpgsql immutable set search_path = public as $$
declare g jsonb; v_sel jsonb; v_c text; v_ch jsonb; v_n int; v_min int; v_max int;
  v_extra numeric(10,2) := 0; v_labels text[] := '{}'; v_out jsonb := '[]';
begin
  if p_pick is not null and jsonb_typeof(p_pick) = 'null' then p_pick := null; end if;
  if p_pick is not null and jsonb_typeof(p_pick) <> 'array' then raise exception 'Invalid options for %', p_name; end if;
  if coalesce(jsonb_typeof(p_groups), '') <> 'array' or jsonb_array_length(p_groups) = 0 then
    if p_pick is not null and jsonb_array_length(p_pick) > 0 then raise exception 'The options for % have changed. Please add it again', p_name; end if;
    return jsonb_build_object('extra', 0);
  end if;
  if p_pick is not null and exists (select 1 from jsonb_array_elements(p_pick) x
       where not exists (select 1 from jsonb_array_elements(p_groups) y where y->>'name' = x->>'g')) then
    raise exception 'The options for % have changed. Please add it again', p_name;
  end if;
  for g in select * from jsonb_array_elements(p_groups) loop
    v_sel := null;
    select x->'c' into v_sel from jsonb_array_elements(coalesce(p_pick, '[]')) x where x->>'g' = g->>'name' limit 1;
    v_sel := coalesce(v_sel, '[]');
    if jsonb_typeof(v_sel) <> 'array' then raise exception 'Invalid options for %', p_name; end if;
    v_n := jsonb_array_length(v_sel);
    v_min := greatest(0, coalesce((g->>'min')::int, 0));
    v_max := greatest(1, coalesce((g->>'max')::int, 1));
    if v_n < v_min then raise exception 'Choose your % for %', lower(g->>'name'), p_name; end if;
    if v_n > v_max then raise exception 'Choose up to % % for %', v_max, lower(g->>'name'), p_name; end if;
    if (select count(distinct value) from jsonb_array_elements_text(v_sel)) <> v_n then raise exception 'Invalid options for %', p_name; end if;
    for v_c in select * from jsonb_array_elements_text(v_sel) loop
      v_ch := null;
      select c into v_ch from jsonb_array_elements(g->'choices') c
       where c->>'name' = v_c and lower(coalesce(c->>'off', 'false')) not in ('true', 't', '1') limit 1;
      if v_ch is null then raise exception '% is no longer available for %', v_c, p_name; end if;
      v_extra := v_extra + greatest(0, coalesce((v_ch->>'price')::numeric, 0));
      v_labels := v_labels || v_c;
    end loop;
    if v_n > 0 then v_out := v_out || jsonb_build_array(jsonb_build_object('g', g->>'name', 'c', v_sel)); end if;
  end loop;
  return jsonb_build_object('extra', v_extra, 'label', nullif(array_to_string(v_labels, ', '), ''),
                            'options', case when jsonb_array_length(v_out) > 0 then v_out end);
end $$;

create or replace function public.place_order(p_shop uuid, p_items jsonb, p_fulfilment text, p_name text, p_phone text, p_address text DEFAULT NULL::text, p_postcode text DEFAULT NULL::text, p_note text DEFAULT NULL::text, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid(); v_shop shops%rowtype; v_order orders%rowtype;
  v_item jsonb; v_l shop_listings%rowtype; v_qty int; v_sub numeric(10,2) := 0; v_fee numeric(10,2) := 0;
  v_dist double precision; v_seen text[] := '{}'; v_key text; v_m jsonb; v_unit numeric(10,2);
  v_prep int := 15; v_travel int := 5; v_prom timestamptz; v_driver text;
  v_note text; v_tag text; v_pay text;
  v_lid_raw text; v_sku_raw text; v_from_cat boolean;
  v_tip numeric(10,2) := 0; v_bag numeric(10,2) := 0; v_disc numeric(10,2) := 0;
  v_tip_raw text; v_code text; v_cp jsonb; v_cps jsonb; v_total numeric(10,2);
begin
  if v_uid is null then raise exception 'Please log in to place an order'; end if;
  if p_fulfilment not in ('collect','delivery') then raise exception 'Choose collection or delivery'; end if;
  if coalesce(trim(p_name),'') = '' or coalesce(trim(p_phone),'') = '' then raise exception 'Name and phone are required'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your basket is empty'; end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Too many items in one order'; end if;

  select * into v_shop from shops where id = p_shop;
  if not found or not v_shop.active or v_shop.status <> 'approved' then raise exception 'This shop is not taking orders right now'; end if;
  if lower(coalesce(v_shop.delivery_options->>'closed_perm','')) in ('true','t','1') then raise exception 'This shop is permanently closed'; end if;
  if lower(coalesce(v_shop.delivery_options->>'paused','')) in ('true','t','1')
     or lower(coalesce(v_shop.delivery_options->>'busy','')) in ('true','t','1') then raise exception 'This shop is temporarily closed'; end if;

  v_pay := substring(coalesce(p_note,'') from '\[\[pay:(card|shop)\]\]');
  v_note := regexp_replace(coalesce(p_note,''), '\s*\[\[window:[^]]+\]\]', '', 'g');
  v_note := regexp_replace(v_note, '\s*\[\[pay:[^]]+\]\]', '', 'g');
  v_tag := substring(coalesce(p_note,'') from '\[\[window:([^]]+)\]\]');

  -- v138: optional driver tip and coupon code, passed as note tags [[tip:2]] / [[coupon:CODE]]
  v_tip_raw := substring(coalesce(p_note,'') from '\[\[tip:([0-9]+(?:\.[0-9]{1,2})?)\]\]');
  v_code := upper(substring(coalesce(p_note,'') from '\[\[coupon:([A-Za-z0-9_-]{1,32})\]\]'));
  v_note := regexp_replace(v_note, '\s*\[\[(tip|coupon):[^]]+\]\]', '', 'g');
  if p_fulfilment = 'delivery' and v_tip_raw is not null then
    v_tip := v_tip_raw::numeric;
    if v_tip not in (0, 1, 2, 3) then raise exception 'Choose a driver tip of £0, £1, £2 or £3'; end if;
  end if;
  begin
    v_bag := greatest(0, coalesce((v_shop.delivery_options->>'bag_fee')::numeric, 0));
  exception when others then v_bag := 0;
  end;

  if p_fulfilment = 'collect' and coalesce((v_shop.delivery_options->>'collect')::boolean, true) = false then
    raise exception 'This shop does not offer click & collect'; end if;
  if p_fulfilment = 'delivery' then
    if coalesce((v_shop.delivery_options->>'delivery')::boolean, false) = false then raise exception 'This shop does not deliver'; end if;
    if coalesce(trim(p_address),'') = '' then raise exception 'Delivery address is required'; end if;
    if p_lat is null or p_lng is null then raise exception 'Delivery postcode could not be located'; end if;
    if v_shop.lat is null or v_shop.lng is null then raise exception 'This shop has not set its location yet'; end if;
    v_dist := 3958.8 * 2 * asin(sqrt(power(sin(radians(p_lat - v_shop.lat)/2),2)
              + cos(radians(v_shop.lat)) * cos(radians(p_lat)) * power(sin(radians(p_lng - v_shop.lng)/2),2)));
    if v_dist > coalesce((v_shop.delivery_options->>'delivery_radius_miles')::numeric, 0) then
      raise exception 'Sorry, % is outside this shop''s delivery area', coalesce(p_postcode,'that address'); end if;
    v_fee := coalesce((v_shop.delivery_options->>'delivery_fee')::numeric, 0);
    begin
      v_prep := least(90, greatest(5, coalesce((v_shop.delivery_options->>'prep_minutes')::int, 15)));
    exception when others then
      v_prep := 15;
    end;
    v_travel := greatest(5, ceil(v_dist * 1.4 * 60.0 / 16.0)::int + 2);
    v_prom := now() + ((v_prep + v_travel) * interval '1 minute');
    v_driver := case when v_shop.delivery_options->>'delivery_by' = 'shopnip' then 'shopnip' else 'shop' end;
    if v_driver = 'shopnip' and v_tag is not null and v_tag <> '' then
      begin
        v_prom := v_tag::timestamptz;
      exception when others then
        null;
      end;
    end if;
  end if;

  insert into orders(shop_id, customer_id, customer_name, customer_phone, customer_email, fulfilment, delivery_address, delivery_postcode,
                     note, payment_method, payment_status, status, delivery_fee,
                     delivery_lat, delivery_lng, shop_lat, shop_lng, distance_miles, prep_minutes, travel_minutes, promised_at, driver)
  values (p_shop, v_uid, trim(p_name), trim(p_phone), (select email from auth.users where id = v_uid), p_fulfilment,
          case when p_fulfilment = 'delivery' then trim(p_address) end, case when p_fulfilment = 'delivery' then upper(trim(p_postcode)) end,
          nullif(left(trim(coalesce(v_note,'')), 500), ''),
          case when v_pay = 'card' then 'card' else 'pay_at_shop' end, 'unpaid', 'placed', v_fee,
          case when p_fulfilment = 'delivery' then p_lat end, case when p_fulfilment = 'delivery' then p_lng end,
          case when p_fulfilment = 'delivery' then v_shop.lat end, case when p_fulfilment = 'delivery' then v_shop.lng end,
          case when p_fulfilment = 'delivery' then round(v_dist::numeric, 2) end,
          case when p_fulfilment = 'delivery' then v_prep end, case when p_fulfilment = 'delivery' then v_travel end,
          case when p_fulfilment = 'delivery' then v_prom end, v_driver)
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'Invalid quantity'; end if;

    v_lid_raw := nullif(trim(coalesce(v_item->>'listing_id','')), '');
    v_sku_raw := nullif(trim(coalesce(v_item->>'sku','')), '');
    v_from_cat := false;

    if v_lid_raw is not null and v_lid_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      select * into v_l from shop_listings where id = v_lid_raw::uuid for update;
      if not found or v_l.shop_id <> p_shop then raise exception 'An item in your basket is no longer available'; end if;
    else
      if v_lid_raw is not null and lower(v_lid_raw) like 'cat:%' then
        v_sku_raw := coalesce(nullif(substr(v_lid_raw, 5), ''), v_sku_raw);
        v_from_cat := true;
      end if;
      if coalesce(v_sku_raw,'') = '' then
        raise exception 'An item in your basket is no longer available';
      end if;
      select * into v_l from shop_listings where shop_id = p_shop and sku = v_sku_raw for update;
      if not found then
        if not exists (select 1 from shop_listings x where x.shop_id = p_shop and x.source = 'wholesale') then
          raise exception 'An item in your basket is no longer available';
        end if;
        insert into shop_listings(shop_id, sku, name, image, category, trade_price, retail_price, stock, active, source, updated_at)
        select p_shop, p.sku, p.name,
               case when jsonb_typeof(p.images) = 'array' then nullif(p.images->>0, '') else null end,
               p.category, p.trade_price, cp.retail_price,
               greatest(20, v_qty), true, 'wholesale', now()
        from products p
        join catalog_pricing cp on cp.sku = p.sku
        where p.sku = v_sku_raw and cp.retail_price is not null and cp.retail_price > 0
        on conflict (shop_id, sku) do nothing;
        select * into v_l from shop_listings where shop_id = p_shop and sku = v_sku_raw for update;
        if not found then raise exception 'An item in your basket is no longer available'; end if;
      end if;
      v_from_cat := true;
    end if;

    v_m := menu_line(v_l.options, v_item->'options', coalesce(v_l.name, v_l.sku));
    v_key := v_l.id::text || coalesce((v_m->'options')::text, '');
    if (v_key = any(v_seen)) then raise exception 'Duplicate item in basket'; end if;
    v_seen := v_seen || v_key;
    -- Catalogue offers may point at an existing but inactive row. Sell against
    -- that row at its stored price; do not flip active (the shop hid it on purpose).
    -- Ordinary UUID checkout of a hidden listing still fails below.
    if v_from_cat then
      if v_l.retail_price is null or v_l.retail_price <= 0 then raise exception '% is no longer available', coalesce(v_l.name, v_l.sku); end if;
    else
      if not v_l.active or v_l.retail_price is null or v_l.retail_price <= 0 then raise exception '% is no longer available', v_l.name; end if;
    end if;
    if v_l.stock < v_qty then raise exception 'Only % left of %', v_l.stock, v_l.name; end if;
    update shop_listings set stock = stock - v_qty, updated_at = now() where id = v_l.id;
    v_unit := v_l.retail_price + coalesce((v_m->>'extra')::numeric, 0);
    insert into order_items(order_id, listing_id, sku, name, image, unit_price, qty, options)
    values (v_order.id, v_l.id, v_l.sku,
            left(coalesce(v_l.name, v_l.sku) || coalesce(' (' || (v_m->>'label') || ')', ''), 300),
            v_l.image, v_unit, v_qty, v_m->'options');
    v_sub := v_sub + v_unit * v_qty;
  end loop;

  -- coupon: delivery_options.coupons = {"CODE": 10} | {"CODE": {"pct":10}} | {"CODE": {"amount":2,"min":10}} | [{"code":"CODE","pct":10}]
  if v_code is not null then
    v_cps := v_shop.delivery_options->'coupons';
    if jsonb_typeof(v_cps) = 'object' then
      select value into v_cp from jsonb_each(v_cps) where upper(key) = v_code limit 1;
    elsif jsonb_typeof(v_cps) = 'array' then
      select e into v_cp from jsonb_array_elements(v_cps) e where upper(e->>'code') = v_code limit 1;
    end if;
    if v_cp is null then raise exception 'That coupon code isn’t valid for this shop'; end if;
    if jsonb_typeof(v_cp) = 'object' then
      if coalesce(v_cp->>'until','') <> '' and (v_cp->>'until')::timestamptz < now() then raise exception 'That coupon has expired'; end if;
      if coalesce((v_cp->>'min')::numeric, 0) > v_sub then raise exception 'This coupon needs a basket of at least £%', to_char((v_cp->>'min')::numeric, 'FM999990.00'); end if;
      if v_cp ? 'amount' then v_disc := (v_cp->>'amount')::numeric;
      else v_disc := round(v_sub * coalesce((v_cp->>'pct')::numeric, 0) / 100, 2); end if;
    elsif jsonb_typeof(v_cp) = 'number' then
      v_disc := round(v_sub * (v_cp#>>'{}')::numeric / 100, 2);
    end if;
    v_disc := least(greatest(coalesce(v_disc, 0), 0), v_sub);
    if v_disc <= 0 then raise exception 'That coupon code isn’t valid for this shop'; end if;
  end if;

  v_total := v_sub + v_fee + v_bag + v_tip - v_disc;
  -- P1: delivery orders must be paid by card (unless wallet covers 100%)
  if p_fulfilment = 'delivery' and coalesce(v_pay,'') <> 'card' and v_total > 0 and coalesce((select balance from wallets where user_id = v_uid), 0) < v_total then
    raise exception 'Delivery orders must be paid by card';
  end if;
  update orders set subtotal = v_sub, total = v_total,
    note = nullif(concat_ws(E'\n', nullif(note, ''),
             case when v_bag > 0 then 'Bag fee: £' || to_char(v_bag, 'FM999990.00') end,
             case when v_tip > 0 then 'Driver tip: £' || to_char(v_tip, 'FM999990.00') end,
             case when v_disc > 0 then 'Coupon ' || v_code || ': −£' || to_char(v_disc, 'FM999990.00') end), '')
  where id = v_order.id;
  insert into order_events(order_id, status, by_user) values (v_order.id, 'placed', v_uid);
  return jsonb_build_object(
    'id', v_order.id, 'order_number', v_order.order_number, 'total', v_total,
    'tip', v_tip, 'bag_fee', v_bag, 'discount', v_disc,
    'distance_miles', case when p_fulfilment = 'delivery' then round(v_dist::numeric, 2) else null end,
    'prep_minutes', case when p_fulfilment = 'delivery' then v_prep else null end,
    'travel_minutes', case when p_fulfilment = 'delivery' then v_travel else null end,
    'promised_at', case when p_fulfilment = 'delivery' then v_prom else null end,
    'driver', v_driver, 'payment_method', case when v_pay = 'card' then 'card' else 'pay_at_shop' end, 'payment_status', 'unpaid');
end $function$;

revoke all on function place_order(uuid,jsonb,text,text,text,text,text,text,double precision,double precision) from public, anon;
grant execute on function place_order(uuid,jsonb,text,text,text,text,text,text,double precision,double precision) to authenticated;
