-- ShopNip · realistic delivery drive times
-- place_order (and place_order_wallet, which calls it): straight-line miles × 1.4 typical road detour,
--   at 16 mph town speed, plus 2 minutes to park and hand over. Was straight line at 20 mph.
-- set_order_route: right after a delivery order is placed, the customer's browser sends the real road
--   distance (OSRM). The server bounds it against the straight line and recomputes travel and promised time.
-- Safe to re-run.

do $$
declare d text;
begin
  d := pg_get_functiondef('public.place_order(uuid,jsonb,text,text,text,text,text,text,double precision,double precision)'::regprocedure);
  if position('greatest(5, ceil(v_dist * 60.0 / 20.0)::int)' in d) > 0 then
    d := replace(d, 'greatest(5, ceil(v_dist * 60.0 / 20.0)::int)', 'greatest(5, ceil(v_dist * 1.4 * 60.0 / 16.0)::int + 2)');
    execute d;
  elsif position('v_dist * 1.4 * 60.0 / 16.0' in d) = 0 then
    raise exception 'place_order travel formula not found; not changed';
  end if;
end $$;

create or replace function public.set_order_route(p_order uuid, p_road_miles double precision)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  v_line double precision;
  v_road double precision;
  v_travel int;
  v_prom timestamptz;
begin
  select * into o from public.orders where id = p_order for update;
  if not found or o.customer_id is distinct from auth.uid() then
    raise exception 'Order not found';
  end if;
  if o.fulfilment <> 'delivery' or o.shop_lat is null or o.delivery_lat is null or p_road_miles is null
     or o.created_at < now() - interval '15 minutes'
     or o.status in ('cancelled', 'rejected', 'completed', 'delivered') then
    return jsonb_build_object('ok', false);
  end if;
  v_line := 3958.8 * 2 * asin(sqrt(
      power(sin(radians(o.delivery_lat - o.shop_lat) / 2), 2)
    + cos(radians(o.shop_lat)) * cos(radians(o.delivery_lat)) * power(sin(radians(o.delivery_lng - o.shop_lng) / 2), 2)));
  -- a road is never shorter than the straight line, and rarely more than 3× it in town
  v_road := least(greatest(p_road_miles, v_line), v_line * 3 + 0.5);
  v_travel := greatest(5, ceil(v_road * 60.0 / 16.0)::int + 2);
  v_prom := case when o.driver = 'shopnip' then o.promised_at
                 else o.created_at + make_interval(mins => coalesce(o.prep_minutes, 15) + v_travel) end;
  update public.orders
     set distance_miles = round(v_road::numeric, 2), travel_minutes = v_travel, promised_at = v_prom
   where id = p_order;
  return jsonb_build_object('ok', true, 'distance_miles', round(v_road::numeric, 2), 'travel_minutes', v_travel, 'promised_at', v_prom);
end $$;

revoke all on function public.set_order_route(uuid, double precision) from public, anon;
grant execute on function public.set_order_route(uuid, double precision) to authenticated;
