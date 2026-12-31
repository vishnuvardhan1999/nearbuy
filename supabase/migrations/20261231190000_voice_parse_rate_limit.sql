-- Rate-limit hits for the voice-parse Edge Function. No public access; service role only.
create table if not exists public.voice_parse_hits (
  device_id text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

alter table public.voice_parse_hits enable row level security;

revoke all on public.voice_parse_hits from anon, authenticated;
