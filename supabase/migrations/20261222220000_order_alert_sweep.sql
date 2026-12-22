-- Server-side order reminders: pg_cron calls the order-sweep Edge Function every minute so shops get the
-- 3-minute reminder and 8-minute call even when ShopNip Seller isn't open.
-- One-off setup outside this file: store the shared secret in Vault as 'order_sweep_secret'. The function reads
-- it through order_sweep_secret() (service role only), so no separate function secret is needed.

create table if not exists public.order_alert_log (
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null check (kind in ('reminder', 'call')),
  sent_at timestamptz not null default now(),
  primary key (order_id, kind)
);
alter table public.order_alert_log enable row level security;
revoke all on public.order_alert_log from anon, authenticated;
comment on table public.order_alert_log is 'Reminder/call alerts already sent per order. Service role only.';

create extension if not exists pg_net with schema extensions;

create or replace function public.order_sweep_secret() returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'order_sweep_secret' limit 1
$$;
revoke all on function public.order_sweep_secret() from public, anon, authenticated;
grant execute on function public.order_sweep_secret() to service_role;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'order_alert_sweep') then
    perform cron.unschedule('order_alert_sweep');
  end if;
  perform cron.schedule(
    'order_alert_sweep',
    '* * * * *',
    $job$
      select net.http_post(
        url := 'https://nvkfatgnlydgznzczehj.supabase.co/functions/v1/order-sweep',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', coalesce((select decrypted_secret from vault.decrypted_secrets where name = 'order_sweep_secret'), '')
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 20000
      )
      where exists (
        select 1 from public.orders
        where status = 'placed' and created_at < now() - interval '3 minutes' and created_at > now() - interval '30 minutes'
      );
    $job$
  );
end $$;
