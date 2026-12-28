-- ShopNip · in-app account deletion (Apple Guideline 5.1.1(v)).
-- Run once in the Supabase SQL editor, then deploy the delete-account Edge Function.
-- Safe to re-run.
--
-- shops.owner_id currently cascades from auth.users. Orders keep shop_id without
-- cascade, so deleting a shop owner would fail or wipe live order history.
-- After this migration the shop row stays, unpublished, with owner_id cleared.

alter table shops alter column owner_id drop not null;

alter table shops drop constraint if exists shops_owner_id_fkey;
alter table shops
  add constraint shops_owner_id_fkey
  foreign key (owner_id) references auth.users(id) on delete set null;

create table if not exists account_deletion_log (
  id              bigserial primary key,
  user_id         uuid not null,
  email           text,
  wallet_balance  numeric(10,2) not null default 0,
  shop_id         uuid,
  created_at      timestamptz not null default now()
);
alter table account_deletion_log enable row level security;
revoke all on account_deletion_log from public, anon, authenticated;

create or replace function prepare_account_deletion(p_uid uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_wallet numeric(10,2) := 0;
  v_shop uuid;
begin
  if p_uid is null then
    raise exception 'Missing account';
  end if;

  select email into v_email from profiles where id = p_uid;
  select coalesce(balance, 0) into v_wallet from wallets where user_id = p_uid;
  select id into v_shop from shops where owner_id = p_uid;

  insert into account_deletion_log(user_id, email, wallet_balance, shop_id)
  values (p_uid, v_email, coalesce(v_wallet, 0), v_shop);

  update orders set
    customer_id = null,
    customer_name = 'Deleted customer',
    customer_phone = null,
    customer_email = null,
    delivery_address = case when delivery_address is null then null else 'Deleted' end,
    delivery_postcode = case when delivery_postcode is null then null else left(delivery_postcode, 4) end,
    delivery_lat = null,
    delivery_lng = null,
    note = null,
    collection_pin = null,
    proof_name = null
  where customer_id = p_uid;

  if v_shop is not null then
    update shops set
      owner_id = null,
      active = false,
      status = 'suspended',
      phone = null,
      bluepark_customer_email = null
    where id = v_shop;
  end if;

  return jsonb_build_object(
    'ok', true,
    'wallet_balance', coalesce(v_wallet, 0),
    'shop_id', v_shop
  );
end
$$;

revoke all on function prepare_account_deletion(uuid) from public, anon, authenticated;
grant execute on function prepare_account_deletion(uuid) to service_role;
