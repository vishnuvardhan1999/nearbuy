-- Security advisor tidy-up after the alert sweep and alcohol hours migrations.
-- pg_net belongs in the extensions schema (its functions stay in schema net, so the cron job is unchanged).
drop extension if exists pg_net;
create extension if not exists pg_net with schema extensions;
-- Only the order_items trigger needs this.
revoke execute on function public.alcohol_hours_ok(uuid) from authenticated;
