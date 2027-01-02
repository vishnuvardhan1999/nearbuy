-- Fuzzy catalogue search for the shop-agent Edge Function.
-- Public listing columns only. Never returns trade_price.
-- The owner applies this in the SQL editor. The function also falls back to ilike if the RPC is missing.

create extension if not exists pg_trgm;

create index if not exists shop_listings_name_trgm_idx
  on public.shop_listings using gin (name gin_trgm_ops);

create index if not exists shop_listings_category_trgm_idx
  on public.shop_listings using gin (category gin_trgm_ops);

create or replace function public.search_shop_listings(
  p_query text,
  p_shop_id uuid default null,
  p_max_price numeric default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_radius_miles numeric default 5,
  p_limit integer default 12
)
returns table (
  listing_id uuid,
  shop_id uuid,
  sku text,
  name text,
  image text,
  category text,
  retail_price numeric,
  stock integer,
  shop_name text,
  shop_type text,
  score real
)
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  with q as (
    select trim(both from coalesce(p_query, '')) as query
  )
  select
    l.id as listing_id,
    l.shop_id,
    l.sku,
    l.name,
    l.image,
    l.category,
    l.retail_price,
    l.stock,
    s.name as shop_name,
    lower(coalesce(s.delivery_options->>'shop_type', '')) as shop_type,
    greatest(
      similarity(coalesce(l.name, ''), q.query),
      word_similarity(q.query, coalesce(l.name, '')),
      similarity(coalesce(l.category, ''), q.query)
    )::real as score
  from public.shop_listings l
  join public.shops s on s.id = l.shop_id
  cross join q
  where l.active = true
    and coalesce(l.discontinued, false) = false
    and l.retail_price > 0
    and s.active = true
    and s.status = 'approved'
    and q.query <> ''
    and (p_shop_id is null or l.shop_id = p_shop_id)
    and (p_max_price is null or l.retail_price <= p_max_price)
    and (
      p_lat is null or p_lng is null or s.lat is null or s.lng is null
      or (
        3959 * acos(least(1::float, greatest(-1::float,
          cos(radians(p_lat)) * cos(radians(s.lat)) * cos(radians(s.lng) - radians(p_lng))
          + sin(radians(p_lat)) * sin(radians(s.lat))
        )))
      ) <= coalesce(p_radius_miles, 5)
    )
    and (
      l.name ilike '%' || q.query || '%'
      or coalesce(l.category, '') ilike '%' || q.query || '%'
      or similarity(coalesce(l.name, ''), q.query) > 0.18
      or word_similarity(q.query, coalesce(l.name, '')) > 0.35
    )
  order by score desc, l.retail_price asc
  limit least(greatest(coalesce(p_limit, 12), 1), 20);
$$;

revoke all on function public.search_shop_listings(text, uuid, numeric, double precision, double precision, numeric, integer) from public, anon, authenticated;
grant execute on function public.search_shop_listings(text, uuid, numeric, double precision, double precision, numeric, integer) to service_role;
