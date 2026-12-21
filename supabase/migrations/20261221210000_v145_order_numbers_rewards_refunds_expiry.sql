-- v145: per-shop order numbers, reward reversal on cancel/reject, card-to-wallet refunds,
-- and unpaid card orders cancelled (not rejected) after 15 minutes so the shopper's basket can be restored.

-- ---------------------------------------------------------------------------
-- 1. Per-shop order numbers (SB-001 for Suman Bros, BS-001 for Bright Stationers)
-- ---------------------------------------------------------------------------
-- Counters live in their own table so customer inserts never touch public.shops (and its guard triggers).
create table if not exists public.shop_order_counters (
  shop_id    uuid primary key references public.shops(id) on delete cascade,
  prefix     text not null unique check (prefix ~ '^[A-Z0-9]{2,6}$'),
  seq        integer not null default 0 check (seq >= 0),
  updated_at timestamptz not null default now()
);
alter table public.shop_order_counters enable row level security;
drop policy if exists shop_order_counters_read on public.shop_order_counters;
create policy shop_order_counters_read on public.shop_order_counters for select
  using (is_admin() or exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

create or replace function public.shop_order_prefix_base(p_name text) returns text
language sql immutable set search_path = public as $$
  with w as (
    select array_agg(x) filter (where x <> '' and x not in ('THE','AND','OF','LTD','LIMITED','CO')) a
      from regexp_split_to_table(upper(regexp_replace(coalesce(p_name, ''), '[^A-Za-z0-9]+', ' ', 'g')), '\s+') x
  )
  select case
    when coalesce(cardinality(a), 0) >= 2 then left(a[1], 1) || left(a[2], 1)
    when coalesce(cardinality(a), 0) = 1 then rpad(left(a[1], 2), 2, 'X')
    else 'SH' end
  from w
$$;

create or replace function public.orders_assign_number() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_c shop_order_counters%rowtype; v_base text; v_try text; v_n int := 1;
begin
  if coalesce(new.order_number, '') <> '' then return new; end if;
  if new.shop_id is null then new.order_number := 'SN-' || new.order_no; return new; end if;
  update shop_order_counters set seq = seq + 1, updated_at = now() where shop_id = new.shop_id returning * into v_c;
  if not found then
    perform pg_advisory_xact_lock(hashtext('shop_order_prefix'));
    v_base := shop_order_prefix_base((select name from shops where id = new.shop_id));
    v_try := v_base;
    -- NB and SN are reserved: legacy order numbers are NB-<n>, shop-less orders SN-<n>
    while v_try in ('NB', 'SN') or exists (select 1 from shop_order_counters where prefix = v_try) loop
      v_n := v_n + 1; v_try := v_base || v_n;
    end loop;
    insert into shop_order_counters (shop_id, prefix, seq) values (new.shop_id, v_try, 0) on conflict (shop_id) do nothing;
    update shop_order_counters set seq = seq + 1, updated_at = now() where shop_id = new.shop_id returning * into v_c;
  end if;
  new.order_number := v_c.prefix || '-' || case when v_c.seq < 1000 then lpad(v_c.seq::text, 3, '0') else v_c.seq::text end;
  return new;
end $$;

-- existing orders keep their NB-<n> numbers; new ones get the shop prefix
alter table public.orders alter column order_number drop expression if exists;
create unique index if not exists orders_order_number_uidx on public.orders (order_number) where order_number is not null;
drop trigger if exists orders_assign_number_trg on public.orders;
create trigger orders_assign_number_trg before insert on public.orders
  for each row execute function public.orders_assign_number();

-- place_order / place_restock_order returned 'NB-' || order_no; return the stored number instead
do $$
declare f record; v_def text;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('place_order', 'place_restock_order') loop
    v_def := pg_get_functiondef(f.oid);
    if position($q$'NB-' || v_order.order_no$q$ in v_def) > 0 then
      execute replace(v_def, $q$'NB-' || v_order.order_no$q$, 'v_order.order_number');
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Reward points: never kept on cancelled / rejected orders
-- ---------------------------------------------------------------------------
create or replace function public.reward_ledger_award() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_pts int;
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
    -- an order brought back to completed by an admin gets its points back
    delete from public.reward_ledger where order_id = new.id and reason = 'order_reversed';
    v_pts := greatest(0, floor(coalesce(new.subtotal, new.total, 0)))::int;
    if v_pts > 0 then
      if new.kind = 'restock' then
        if new.restock_shop_id is not null then
          insert into public.reward_ledger (user_id, shop_id, audience, points, reason, order_id, meta)
          values (new.customer_id, new.restock_shop_id, 'seller', v_pts, 'suman_bros_restock', new.id,
                  jsonb_build_object('order_number', new.order_number, 'subtotal', coalesce(new.subtotal, new.total)))
          on conflict do nothing;
        end if;
      elsif new.customer_id is not null then
        insert into public.reward_ledger (user_id, shop_id, audience, points, reason, order_id, meta)
        values (new.customer_id, new.shop_id, 'shopper', v_pts, 'order_earned', new.id,
                jsonb_build_object('order_number', new.order_number, 'subtotal', coalesce(new.subtotal, new.total)))
        on conflict do nothing;
      end if;
    end if;
  end if;
  return new;
end $$;

create or replace function public.reward_ledger_reverse() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('cancelled', 'rejected') and old.status not in ('cancelled', 'rejected') then
    insert into public.reward_ledger (user_id, shop_id, audience, points, reason, order_id, meta)
    select l.user_id, l.shop_id, l.audience, -sum(l.points)::int, 'order_reversed', new.id,
           jsonb_build_object('order_number', new.order_number, 'status', new.status)
      from public.reward_ledger l
     where l.order_id = new.id and l.reason in ('order_earned', 'suman_bros_restock')
     group by l.user_id, l.shop_id, l.audience
    having sum(l.points) > 0
    on conflict do nothing;
    if to_regclass('public.reward_points') is not null then
      execute 'delete from public.reward_points where order_id = $1' using new.id;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists reward_ledger_reverse_trg on public.orders;
create trigger reward_ledger_reverse_trg after update of status on public.orders
  for each row execute function public.reward_ledger_reverse();

-- one-off: reverse points already sitting on cancelled / rejected orders
insert into public.reward_ledger (user_id, shop_id, audience, points, reason, order_id, meta)
select l.user_id, l.shop_id, l.audience, -sum(l.points)::int, 'order_reversed', o.id,
       jsonb_build_object('order_number', o.order_number, 'status', o.status)
  from public.reward_ledger l join public.orders o on o.id = l.order_id
 where o.status in ('cancelled', 'rejected') and l.reason in ('order_earned', 'suman_bros_restock')
 group by l.user_id, l.shop_id, l.audience, o.id, o.order_number, o.status
having sum(l.points) > 0
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- 3. Card order refunds: shop chooses card (stripe-refund) or ShopNip wallet
-- ---------------------------------------------------------------------------
alter table public.orders add column if not exists card_refunded_to_wallet numeric(10,2) not null default 0;
do $$ begin
  alter table public.orders add constraint orders_card_refunded_to_wallet_chk
    check (card_refunded_to_wallet >= 0 and amount_refunded + card_refunded_to_wallet <= amount_paid + 0.001);
exception when duplicate_object then null; end $$;

-- wallet-refundable money that is NOT card money (card money goes through card_refund_to_wallet / stripe-refund)
create or replace function public.order_refundable_left(p_order uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select greatest(0,
           (case when o.status = 'completed' and o.payment_method <> 'card' then o.total else o.wallet_applied end)
           - (o.refunded_to_wallet - o.card_refunded_to_wallet)
           - case when o.wallet_reversed then o.wallet_applied else 0 end)::numeric(10,2)
  from orders o where o.id = p_order
$$;

-- called only by the stripe-refund Edge Function (service role) after it has checked the caller owns the shop
create or replace function public.card_refund_to_wallet(p_order uuid, p_amount numeric, p_by uuid, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_o orders%rowtype; v_amt numeric(10,2); v_left numeric(10,2); v_bal numeric(10,2);
begin
  select * into v_o from orders where id = p_order for update;
  if not found then raise exception 'Order not found'; end if;
  if v_o.payment_method <> 'card' then raise exception 'This order was not paid by card'; end if;
  if v_o.customer_id is null then raise exception 'This order has no customer account to refund to'; end if;
  v_amt := round(coalesce(p_amount, 0), 2);
  if v_amt <= 0 then raise exception 'Refund amount must be more than £0'; end if;
  v_left := round(coalesce(v_o.amount_paid, 0) - coalesce(v_o.amount_refunded, 0) - coalesce(v_o.card_refunded_to_wallet, 0), 2);
  if v_left <= 0 then raise exception 'Nothing left to refund on the card'; end if;
  if v_amt > v_left then raise exception 'You can refund at most £% of the card payment', v_left; end if;
  v_bal := wallet_post(v_o.customer_id, v_amt, 'refund', v_o.id,
                       coalesce(nullif(trim(p_reason), ''), 'Card payment refunded to wallet: order ' || coalesce(v_o.order_number, v_o.id::text)), p_by);
  update orders set card_refunded_to_wallet = card_refunded_to_wallet + v_amt,
                    refunded_to_wallet = refunded_to_wallet + v_amt, updated_at = now()
   where id = v_o.id;
  insert into order_events (order_id, status, note, by_user)
  values (v_o.id, 'refunded_to_wallet', '£' || v_amt::text || ' of the card payment refunded to ShopNip wallet'
          || coalesce(' · ' || nullif(left(trim(p_reason), 200), ''), ''), p_by);
  return jsonb_build_object('order_id', v_o.id, 'refunded', v_amt, 'card_left', v_left - v_amt, 'customer_balance', v_bal);
end $$;
revoke all on function public.card_refund_to_wallet(uuid, numeric, uuid, text) from public, anon, authenticated;
grant execute on function public.card_refund_to_wallet(uuid, numeric, uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 4. 15-minute hold: unpaid card orders are cancelled (items go back to the shopper's basket client-side);
--    other orders the shop didn't accept in time are rejected as before.
-- ---------------------------------------------------------------------------
create or replace function public.expire_unaccepted_orders() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_count int := 0; v_ids uuid[] := '{}'; v_unpaid uuid[] := '{}';
  v_o record; v_card boolean; v_updated int;
  v_reason text := 'Not accepted within 15 minutes';
  v_card_note text := 'Card payment not finished within 15 minutes';
begin
  for v_o in
    select id, payment_method, payment_status, total, wallet_applied
      from orders
     where status = 'placed'
       and created_at <= now() - interval '15 minutes'
       and kind is distinct from 'restock'
     for update skip locked
  loop
    v_card := v_o.payment_method = 'card'
              and coalesce(v_o.payment_status, 'unpaid') not in ('authorised', 'paid')
              and coalesce(v_o.total, 0) - coalesce(v_o.wallet_applied, 0) >= 0.30;

    update shop_listings l set stock = l.stock + i.qty, updated_at = now()
      from order_items i where i.order_id = v_o.id and i.listing_id = l.id;

    if v_card then
      update orders set status = 'cancelled', updated_at = now(), cancelled_at = now(),
                        cancel_note = v_card_note
       where id = v_o.id and status = 'placed';
    else
      update orders set status = 'rejected', updated_at = now(),
                        reject_reason = coalesce(nullif(btrim(reject_reason), ''), v_reason)
       where id = v_o.id and status = 'placed';
    end if;

    get diagnostics v_updated = row_count;
    if v_updated = 1 then
      insert into order_events (order_id, status, note, by_user)
      values (v_o.id, case when v_card then 'cancelled' else 'rejected' end, case when v_card then v_card_note else v_reason end, null);
      v_count := v_count + 1;
      v_ids := array_append(v_ids, v_o.id);
      if v_card then v_unpaid := array_append(v_unpaid, v_o.id); end if;
    end if;
  end loop;

  return jsonb_build_object('expired', v_count, 'ids', to_jsonb(v_ids), 'unpaid_card', to_jsonb(v_unpaid));
end $$;
