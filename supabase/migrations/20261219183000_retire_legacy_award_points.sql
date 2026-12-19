-- ShopNip: retire the legacy points trigger so only public.reward_ledger awards points.
-- The old award_points_trg wrote shopper points into public.reward_points for every completed order,
-- including a seller's own Suman Bros restock orders (customer_id = the seller). reward_ledger_award_trg
-- now handles both shopper earnings and seller restock points.
-- The legacy table public.reward_points and its existing rows are kept (read-only history); nothing is deleted.
drop trigger if exists award_points_trg on public.orders;
