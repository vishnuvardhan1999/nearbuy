-- ShopNip reward points ledger (shoppers + sellers). Safe to re-run.
-- Shoppers: 1 pt per £1 (subtotal, floored) when a customer order is completed. 100 pts = £1 ShopNip wallet credit.
-- Sellers: 1 pt per £1 (floored) when a Suman Bros restock order (orders.kind='restock') is completed. 1,000 pts = £10 fee credit (applied by ShopNip/admin).
-- Existing public.reward_points (p28 "local rewards") keeps working; its rows are copied here as shopper earnings.

create table if not exists public.reward_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  shop_id uuid references public.shops(id) on delete cascade,
  audience text not null check (audience in ('shopper','seller')),
  points integer not null check (points <> 0),
  reason text not null,
  order_id uuid references public.orders(id) on delete set null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint reward_ledger_owner_chk check (
    (audience = 'shopper' and user_id is not null) or (audience = 'seller' and shop_id is not null))
);
create unique index if not exists reward_ledger_order_once
  on public.reward_ledger (order_id, audience, reason) where order_id is not null;
create index if not exists reward_ledger_user_idx on public.reward_ledger (user_id, audience);
create index if not exists reward_ledger_shop_idx on public.reward_ledger (shop_id, audience);

alter table public.reward_ledger enable row level security;
revoke all on public.reward_ledger from anon, authenticated;
grant select, insert on public.reward_ledger to authenticated;

drop policy if exists "reward ledger shopper reads own" on public.reward_ledger;
create policy "reward ledger shopper reads own" on public.reward_ledger for select to authenticated
  using (audience = 'shopper' and user_id = (select auth.uid()));
drop policy if exists "reward ledger seller reads own shop" on public.reward_ledger;
create policy "reward ledger seller reads own shop" on public.reward_ledger for select to authenticated
  using (audience = 'seller' and exists (select 1 from public.shops s where s.id = reward_ledger.shop_id and s.owner_id = (select auth.uid())));
drop policy if exists "reward ledger admin reads" on public.reward_ledger;
create policy "reward ledger admin reads" on public.reward_ledger for select to authenticated
  using (public.is_admin());
drop policy if exists "reward ledger admin inserts" on public.reward_ledger;
create policy "reward ledger admin inserts" on public.reward_ledger for insert to authenticated
  with check (public.is_admin());

-- Copy existing shopper earnings (idempotent).
insert into public.reward_ledger (user_id, shop_id, audience, points, reason, order_id, meta, created_at)
select rp.customer_id, rp.shop_id, 'shopper', rp.points, 'order_earned', rp.order_id, '{"source":"reward_points"}'::jsonb, rp.created_at
from public.reward_points rp
where rp.customer_id is not null and rp.points > 0
on conflict do nothing;

-- Award points when an order becomes completed.
create or replace function public.reward_ledger_award() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_pts int;
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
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
revoke all on function public.reward_ledger_award() from public, anon, authenticated;
drop trigger if exists reward_ledger_award_trg on public.orders;
create trigger reward_ledger_award_trg after insert or update of status on public.orders
  for each row execute function public.reward_ledger_award();

-- Balances (RLS applies: security invoker).
create or replace function public.shopper_points_balance() returns integer
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(points), 0)::int from public.reward_ledger
  where audience = 'shopper' and user_id = (select auth.uid());
$$;
create or replace function public.seller_points_balance() returns integer
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(l.points), 0)::int from public.reward_ledger l
  join public.shops s on s.id = l.shop_id
  where l.audience = 'seller' and s.owner_id = (select auth.uid());
$$;
revoke all on function public.shopper_points_balance() from public, anon;
revoke all on function public.seller_points_balance() from public, anon;
grant execute on function public.shopper_points_balance() to authenticated;
grant execute on function public.seller_points_balance() to authenticated;

-- Shopper redeems points for ShopNip wallet credit: 100 pts = £1. Minimum 100, multiples of 100.
-- p_order_id is optional and only recorded for reference (must be the caller's own order).
create or replace function public.redeem_shopper_points(p_points int, p_order_id uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_bal int; v_credit numeric(10,2); v_wallet numeric;
begin
  if v_uid is null then raise exception 'Please log in to use your points'; end if;
  if p_points is null or p_points < 100 then raise exception 'You need at least 100 points to redeem'; end if;
  if p_points % 100 <> 0 then raise exception 'Redeem points in multiples of 100'; end if;
  if p_order_id is not null and not exists (select 1 from orders where id = p_order_id and customer_id = v_uid) then
    raise exception 'Order not found'; end if;
  perform pg_advisory_xact_lock(hashtext('reward:' || v_uid::text));
  select coalesce(sum(points), 0) into v_bal from reward_ledger where audience = 'shopper' and user_id = v_uid;
  if v_bal < p_points then raise exception 'You do not have enough points'; end if;
  v_credit := round(p_points / 100.0, 2);
  insert into reward_ledger (user_id, audience, points, reason, order_id, meta)
  values (v_uid, 'shopper', -p_points, 'order_redeemed', p_order_id, jsonb_build_object('wallet_credit', v_credit));
  v_wallet := wallet_post(v_uid, v_credit, 'adjustment', p_order_id, 'Reward points: ' || p_points || ' pts = £' || v_credit::text, v_uid);
  return jsonb_build_object('redeemed', p_points, 'credit', v_credit, 'points_balance', v_bal - p_points, 'wallet_balance', v_wallet);
end $$;
revoke all on function public.redeem_shopper_points(int, uuid) from public, anon;
grant execute on function public.redeem_shopper_points(int, uuid) to authenticated;
