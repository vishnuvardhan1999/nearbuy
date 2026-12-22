-- ShopNip · Alcohol sale hours from the premises licence.
-- shops.delivery_options->'alcohol_hours' = {"from":"10:00","to":"23:00"} (UK time; "to" earlier than "from" means past midnight).
-- No hours set means no extra limit beyond the shop's normal opening.
-- Safe to re-run.

create or replace function alcohol_hours_ok(p_shop uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_h jsonb; v_from time; v_to time; v_now time := (now() at time zone 'Europe/London')::time;
begin
  select delivery_options->'alcohol_hours' into v_h from shops where id = p_shop;
  if v_h is null or coalesce(v_h->>'from','') = '' or coalesce(v_h->>'to','') = '' then return true; end if;
  begin
    v_from := (v_h->>'from')::time; v_to := (v_h->>'to')::time;
  exception when others then
    return true;
  end;
  if v_from = v_to then return true; end if;
  if v_from < v_to then return v_now >= v_from and v_now < v_to; end if;
  return v_now >= v_from or v_now < v_to;
end $$;
revoke all on function alcohol_hours_ok(uuid) from public, anon;
grant execute on function alcohol_hours_ok(uuid) to authenticated;

create or replace function order_items_age_check() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_flag boolean; v_kind text; v_shop uuid; v_name text; v_ok timestamptz; v_h jsonb;
begin
  select l.age_restricted, l.age_kind, l.shop_id, coalesce(l.name, l.sku) into v_flag, v_kind, v_shop, v_name
    from shop_listings l where l.id = new.listing_id;
  if coalesce(v_flag, false) then
    select age_confirmed_at into v_ok from orders where id = new.order_id;
    if v_ok is null then
      raise exception '% is age-restricted. Please confirm you are 18 or over at checkout', v_name;
    end if;
    new.age_restricted := true;
    update orders set age_check_required = true where id = new.order_id and not age_check_required;
  end if;
  if v_kind = 'alcohol' and not alcohol_hours_ok(v_shop) then
    select delivery_options->'alcohol_hours' into v_h from shops where id = v_shop;
    raise exception 'This shop can only sell alcohol between % and %. Remove % to order now',
      v_h->>'from', v_h->>'to', v_name;
  end if;
  return new;
end $$;
