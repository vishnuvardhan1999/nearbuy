-- ShopNip · admin-managed categories and subcategories (two levels).
-- Managed in Admin → Categories. Everyone can read active rows; only admins (is_admin()) can change them.
-- The storefront still uses master-cats.js until the final list is decided and wired in.
-- Safe to re-run.

create table if not exists public.categories (
  id             uuid primary key default gen_random_uuid(),
  parent_id      uuid references public.categories(id) on delete cascade,
  slug           text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60),
  name           text not null check (length(btrim(name)) between 1 and 60),
  sort           int not null default 0,
  active         boolean not null default true,
  age_restricted boolean not null default false,
  image          text check (image is null or image like 'https://%' or image like '/%'),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint categories_slug_uniq unique nulls not distinct (parent_id, slug)
);
create index if not exists categories_parent_idx on public.categories (parent_id, sort);

-- only two levels: a subcategory's parent must be a top-level category
create or replace function public.categories_two_levels() returns trigger language plpgsql as $$
begin
  if new.parent_id is not null then
    if new.parent_id = new.id then raise exception 'A category cannot be its own parent'; end if;
    if exists (select 1 from public.categories p where p.id = new.parent_id and p.parent_id is not null) then
      raise exception 'Subcategories can only sit under a top-level category';
    end if;
    if exists (select 1 from public.categories c where c.parent_id = new.id) then
      raise exception 'This category has subcategories, so it cannot become a subcategory';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists categories_two_levels on public.categories;
create trigger categories_two_levels before insert or update on public.categories
  for each row execute function public.categories_two_levels();

alter table public.categories enable row level security;

drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories for select to anon, authenticated
  using (active or public.is_admin());

drop policy if exists "categories admin insert" on public.categories;
create policy "categories admin insert" on public.categories for insert to authenticated
  with check (public.is_admin());

drop policy if exists "categories admin update" on public.categories;
create policy "categories admin update" on public.categories for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "categories admin delete" on public.categories;
create policy "categories admin delete" on public.categories for delete to authenticated
  using (public.is_admin());

grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
