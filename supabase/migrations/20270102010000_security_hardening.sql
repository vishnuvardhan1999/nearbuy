-- ShopNip security hardening. Idempotent. The owner applies this in the SQL editor.
-- Does not drop shop, order, or catalogue data.

-- ---------------------------------------------------------------------------
-- 1. trade_price is not selectable by anon/authenticated.
--    Shop owners, admins, and approved wholesale buyers read it through RPCs.
-- ---------------------------------------------------------------------------

do $$
declare
  cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into cols
    from information_schema.columns
   where table_schema = 'public'
     and table_name = 'shop_listings'
     and column_name <> 'trade_price';

  execute 'revoke select on table public.shop_listings from public, anon, authenticated';
  execute format('grant select (%s) on table public.shop_listings to anon, authenticated', cols);

  select string_agg(quote_ident(column_name), ', ' order by ordinal_position)
    into cols
    from information_schema.columns
   where table_schema = 'public'
     and table_name = 'products'
     and column_name <> 'trade_price';

  execute 'revoke select on table public.products from public, anon, authenticated';
  execute format('grant select (%s) on table public.products to anon, authenticated', cols);
end $$;

-- catalog_pricing holds the wholesale-derived retail map used by checkout RPCs.
-- It is not a public catalogue.
revoke all on table public.catalog_pricing from public, anon;
revoke select, insert, update, delete, truncate, references, trigger on table public.catalog_pricing from authenticated;
grant select on table public.catalog_pricing to authenticated;

drop policy if exists "catalog_pricing read" on public.catalog_pricing;
drop policy if exists "catalog_pricing staff read" on public.catalog_pricing;
create policy "catalog_pricing staff read"
  on public.catalog_pricing
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.shops s where s.owner_id = auth.uid())
  );

create or replace function public.my_trade_prices()
returns table (listing_id uuid, shop_id uuid, sku text, trade_price numeric)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_suman constant uuid := 'c4d4152c-ee20-4cac-a513-5a709f692b5d';
  v_buyer boolean := false;
begin
  if v_uid is null then
    raise exception 'Please log in';
  end if;

  if public.is_admin() then
    return query
      select l.id, l.shop_id, l.sku, l.trade_price
        from public.shop_listings l;
    return;
  end if;

  select exists (
    select 1 from public.shops s
     where s.owner_id = v_uid
       and s.status = 'approved'
       and s.id <> v_suman
  ) into v_buyer;

  return query
    select l.id, l.shop_id, l.sku, l.trade_price
      from public.shop_listings l
      join public.shops s on s.id = l.shop_id
     where s.owner_id = v_uid
        or (v_buyer and l.shop_id = v_suman);
end;
$$;

create or replace function public.catalog_trade_prices()
returns table (sku text, trade_price numeric)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Please log in';
  end if;
  if not (
    public.is_admin()
    or exists (select 1 from public.shops s where s.owner_id = auth.uid())
  ) then
    raise exception 'Trade prices are only available to shop owners';
  end if;

  return query
    select p.sku, p.trade_price
      from public.products p;
end;
$$;

revoke all on function public.my_trade_prices() from public, anon;
revoke all on function public.catalog_trade_prices() from public, anon;
grant execute on function public.my_trade_prices() to authenticated;
grant execute on function public.catalog_trade_prices() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. shop_month_trade_spend: caller must own the shop or be an admin
-- ---------------------------------------------------------------------------

create or replace function public.shop_month_trade_spend(
  p_shop uuid,
  p_month date default (date_trunc('month', now()))::date
)
returns numeric
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Please log in';
  end if;
  if not (
    public.is_admin()
    or exists (
      select 1 from public.shops s
       where s.id = p_shop and s.owner_id = auth.uid()
    )
  ) then
    raise exception 'Not allowed';
  end if;

  return (
    select coalesce(sum(w.qty * coalesce(w.trade_price, p.trade_price, 0)), 0)::numeric(12,2)
      from public.shops s
      join public.wholesale_orders w
        on (
          w.shop_id = s.id
          or (
            coalesce(trim(s.bluepark_customer_email), '') <> ''
            and lower(trim(w.trade_email)) = lower(trim(s.bluepark_customer_email))
          )
        )
      left join public.products p on p.sku = w.sku
     where s.id = p_shop
       and w.shipped_at >= p_month
       and w.shipped_at < (p_month + interval '1 month')
  );
end;
$$;

revoke all on function public.shop_month_trade_spend(uuid, date) from public, anon;
grant execute on function public.shop_month_trade_spend(uuid, date) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. expire_unaccepted_orders: cron / service role only
-- ---------------------------------------------------------------------------

revoke all on function public.expire_unaccepted_orders() from public, anon, authenticated;
grant execute on function public.expire_unaccepted_orders() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      perform cron.unschedule(j.jobid)
        from cron.job j
       where j.jobname = 'expire_unaccepted_orders';
    exception when others then
      raise notice 'Could not unschedule previous expire job: %', sqlerrm;
    end;
    begin
      perform cron.schedule(
        'expire_unaccepted_orders',
        '* * * * *',
        'select public.expire_unaccepted_orders()'
      );
    exception when others then
      raise notice 'Could not schedule expire_unaccepted_orders: %', sqlerrm;
    end;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 4. order_refundable_left: customer, shop owner, or admin
-- ---------------------------------------------------------------------------

create or replace function public.order_refundable_left(p_order uuid)
returns numeric
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_left numeric(10,2);
  v_role text := coalesce(auth.role(), '');
begin
  if v_role <> 'service_role' then
    if auth.uid() is null then
      raise exception 'Not allowed';
    end if;
    if not exists (
      select 1
        from public.orders o
        join public.shops s on s.id = o.shop_id
       where o.id = p_order
         and (
           o.customer_id = auth.uid()
           or s.owner_id = auth.uid()
           or public.is_admin()
         )
    ) then
      raise exception 'Not allowed';
    end if;
  end if;

  select greatest(0,
           (case when o.status = 'completed' and o.payment_method <> 'card' then o.total else o.wallet_applied end)
           - (o.refunded_to_wallet - o.card_refunded_to_wallet)
           - case when o.wallet_reversed then o.wallet_applied else 0 end
         )::numeric(10,2)
    into v_left
    from public.orders o
   where o.id = p_order;

  return v_left;
end;
$$;

revoke all on function public.order_refundable_left(uuid) from public, anon;
grant execute on function public.order_refundable_left(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 5. track_app_user: link only an unclaimed device, or the same user
-- ---------------------------------------------------------------------------

create or replace function public.track_app_user(p_device_id text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_device text := trim(coalesce(p_device_id, ''));
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return;
  end if;
  if v_device !~ '^[A-Za-z0-9_-]{16,80}$' then
    raise exception 'Invalid device';
  end if;

  update public.app_installs
     set user_id = v_uid
   where device_id = v_device
     and (user_id is null or user_id = v_uid);
end;
$$;

revoke all on function public.track_app_user(text) from public, anon;
grant execute on function public.track_app_user(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Fixed search_path on advisor-flagged functions; trigger functions
--    are not callable by anon.
-- ---------------------------------------------------------------------------

alter function public.age_kind_guess(text, text) set search_path = public, pg_temp;
alter function public.cat_norm(text) set search_path = public, pg_temp;
alter function public.categories_two_levels() set search_path = public, pg_temp;
alter function public.gen_collection_pin() set search_path = public, pg_temp;
alter function public.orders_age_tag() set search_path = public, pg_temp;
alter function public.orders_id_check_guard() set search_path = public, pg_temp;
alter function public.orders_keep_collection_pin() set search_path = public, pg_temp;
alter function public.orders_set_collection_pin() set search_path = public, pg_temp;
alter function public.promotions_touch() set search_path = public, pg_temp;
alter function public.regular_display_name(text) set search_path = public, pg_temp;
alter function public.restock_sku_key(text) set search_path = public, pg_temp;
alter function public.shop_banner_requests_limit() set search_path = public, pg_temp;
alter function public.shopnip_orders_stock_guard() set search_path = public, pg_temp;

do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 9. New tables and functions in public are not granted to anon by default.
--    Existing explicit grants stay in place.
-- ---------------------------------------------------------------------------

alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on functions from anon;

do $$
begin
  alter default privileges for role supabase_admin in schema public revoke all on tables from anon;
  alter default privileges for role supabase_admin in schema public revoke all on functions from anon;
exception when insufficient_privilege then
  raise notice 'Could not alter supabase_admin default privileges';
end $$;

-- ---------------------------------------------------------------------------
-- 10. shop-media: size and type limits. Public URLs still serve files.
--     Listing the bucket requires an owner or admin session.
-- ---------------------------------------------------------------------------

update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'shop-media';

drop policy if exists "shop-media public read" on storage.objects;
drop policy if exists "shop-media owner read" on storage.objects;
drop policy if exists "shop-media admin read" on storage.objects;

create policy "shop-media owner read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'shop-media'
    and (storage.foldername(name))[1] = (auth.uid())::text
  );

create policy "shop-media admin read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'shop-media'
    and public.is_admin()
  );

-- ---------------------------------------------------------------------------
-- 11. Newsletter / waitlist spam protection.
--     Direct inserts still work, including the sumanbros.com banner that
--     posts to public.subscribers with source sumanbros-reseller-interest.
--     A filled honeypot column is rejected. Empty or absent is accepted.
-- ---------------------------------------------------------------------------

alter table public.subscribers add column if not exists website text;
alter table public.newsletter_subscribers add column if not exists website text;

create table if not exists public.signup_rate_hits (
  hit_key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

alter table public.signup_rate_hits enable row level security;
revoke all on table public.signup_rate_hits from public, anon, authenticated;

create or replace function public.signup_client_ip()
returns text
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  headers json;
  forwarded text;
begin
  begin
    headers := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    headers := null;
  end;
  forwarded := coalesce(headers->>'cf-connecting-ip', headers->>'x-forwarded-for', '');
  forwarded := split_part(forwarded, ',', 1);
  return left(trim(forwarded), 80);
end;
$$;

create or replace function public.signup_rate_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(trim(coalesce(new.email, '')));
  v_ip text := public.signup_client_ip();
  v_key text;
  v_hits int;
  v_start timestamptz;
begin
  if coalesce(trim(new.website), '') <> '' then
    raise exception 'Could not save right now';
  end if;
  new.website := null;

  if v_email = '' then
    raise exception 'Please enter a valid email address';
  end if;

  foreach v_key in array array[
    'email:' || v_email,
    case when v_ip <> '' then 'ip:' || v_ip else null end
  ]
  loop
    if v_key is null then
      continue;
    end if;
    insert into public.signup_rate_hits as h (hit_key, window_start, hits)
    values (v_key, now(), 1)
    on conflict (hit_key) do update
      set hits = case
            when h.window_start < now() - interval '1 hour' then 1
            else h.hits + 1
          end,
          window_start = case
            when h.window_start < now() - interval '1 hour' then now()
            else h.window_start
          end
    returning hits, window_start into v_hits, v_start;

    if v_hits > 8 then
      raise exception 'Please try again later';
    end if;
  end loop;

  return new;
end;
$$;

revoke all on function public.signup_client_ip() from public, anon, authenticated;
revoke all on function public.signup_rate_guard() from public, anon, authenticated;

drop trigger if exists subscribers_spam_guard on public.subscribers;
create trigger subscribers_spam_guard
  before insert on public.subscribers
  for each row execute function public.signup_rate_guard();

drop trigger if exists newsletter_subscribers_spam_guard on public.newsletter_subscribers;
create trigger newsletter_subscribers_spam_guard
  before insert on public.newsletter_subscribers
  for each row execute function public.signup_rate_guard();

-- Clients may send the honeypot column. It is cleared before the row is stored.
grant insert (website) on table public.subscribers to anon, authenticated;
grant insert (website) on table public.newsletter_subscribers to anon, authenticated;
