-- ShopNip · app install and usage tracking.
-- Run once in the Supabase SQL editor. Safe to re-run.
-- Clients write only through track_app_open / track_app_user. Admins read via is_admin().

create table if not exists public.app_installs (
  id uuid primary key default gen_random_uuid(),
  device_id text unique not null,
  platform text not null check (platform in ('android', 'ios', 'web')),
  app_version text,
  user_id uuid null references auth.users(id) on delete set null,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  launch_count int not null default 1
);

create index if not exists app_installs_last_seen_idx on public.app_installs (last_seen desc);
create index if not exists app_installs_user_id_idx on public.app_installs (user_id);
create index if not exists app_installs_first_seen_idx on public.app_installs (first_seen desc);
create index if not exists app_installs_platform_idx on public.app_installs (platform);

alter table public.app_installs enable row level security;

revoke all on table public.app_installs from public, anon, authenticated;
grant select on table public.app_installs to authenticated;

drop policy if exists "app_installs admin read" on public.app_installs;
create policy "app_installs admin read"
  on public.app_installs
  for select
  to authenticated
  using ((select public.is_admin()));

create or replace function public.track_app_open(
  p_device_id text,
  p_platform text,
  p_app_version text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_device text := trim(coalesce(p_device_id, ''));
  v_platform text := lower(trim(coalesce(p_platform, '')));
  v_version text := nullif(left(trim(coalesce(p_app_version, '')), 40), '');
  v_uid uuid := auth.uid();
begin
  if v_device !~ '^[A-Za-z0-9_-]{16,80}$' then
    raise exception 'Invalid device';
  end if;
  if v_platform not in ('android', 'ios', 'web') then
    raise exception 'Invalid platform';
  end if;

  insert into public.app_installs as t (
    device_id, platform, app_version, user_id, first_seen, last_seen, launch_count
  ) values (
    v_device, v_platform, v_version, v_uid, now(), now(), 1
  )
  on conflict (device_id) do update set
    platform = excluded.platform,
    app_version = coalesce(excluded.app_version, t.app_version),
    user_id = coalesce(excluded.user_id, t.user_id),
    last_seen = now(),
    launch_count = case
      when t.last_seen > now() - interval '20 seconds' then t.launch_count
      else t.launch_count + 1
    end;
end;
$$;

create or replace function public.track_app_user(p_device_id text)
returns void
language plpgsql
security definer
set search_path = public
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
   where device_id = v_device;
end;
$$;

revoke all on function public.track_app_open(text, text, text) from public;
revoke all on function public.track_app_user(text) from public, anon;
grant execute on function public.track_app_open(text, text, text) to anon, authenticated;
grant execute on function public.track_app_user(text) to authenticated;
