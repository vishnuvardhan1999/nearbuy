-- ShopNip: Direct Debit (Stripe Bacs) for the monthly seller service fee.
-- Run once in the Supabase SQL editor. Safe to re-run. Changes nothing for users while DIRECT_DEBIT is off.
-- Columns are written only by edge functions (service role) and admins; shop owners cannot set them.

alter table public.shops add column if not exists stripe_customer_id text;
alter table public.shops add column if not exists dd_status text not null default 'none';
alter table public.shops add column if not exists dd_subscription_id text;
alter table public.shops add column if not exists dd_last_paid_at timestamptz;
alter table public.shops add column if not exists dd_failed_at timestamptz;

do $$ begin
  alter table public.shops add constraint shops_dd_status_chk check (dd_status in ('none','pending','active','failed'));
exception when duplicate_object then null; end $$;

create index if not exists shops_dd_subscription_idx on public.shops (dd_subscription_id) where dd_subscription_id is not null;
create index if not exists shops_stripe_customer_idx on public.shops (stripe_customer_id) where stripe_customer_id is not null;

-- Owners can't forge Direct Debit status. The service role (auth.uid() is null) and admins can write it.
create or replace function public.shops_dd_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.dd_status := 'none'; new.dd_subscription_id := null; new.dd_last_paid_at := null; new.dd_failed_at := null;
    return new;
  end if;
  new.dd_status := old.dd_status; new.dd_subscription_id := old.dd_subscription_id;
  new.dd_last_paid_at := old.dd_last_paid_at; new.dd_failed_at := old.dd_failed_at;
  return new;
end $$;
drop trigger if exists shops_dd_guard_trg on public.shops;
create trigger shops_dd_guard_trg before insert or update on public.shops
  for each row execute function public.shops_dd_guard();
