-- ShopNip cleanup of unused objects. Idempotent. The owner applies this after review.
-- Does not touch shops, orders, wallets, listings or subscribers.
-- Keeps public.catalog_trade_prices (seller catalogue pricing).

-- Legacy shopper points table. Live rewards use public.reward_ledger.
drop function if exists public.award_points();
drop table if exists public.reward_points;

-- Unused backup and waitlist tables.
drop table if exists public._bk_022_suman_active;
drop table if exists public.area_waitlist;

-- Older fee helper. Seller pricing is now stated from seller terms / config (£10/month, 0% commission).
drop function if exists public.shop_fee_info(uuid);

-- Test leftover from voice parse rate-limit checks.
delete from public.voice_parse_hits where device_id = 'test-device-1';
