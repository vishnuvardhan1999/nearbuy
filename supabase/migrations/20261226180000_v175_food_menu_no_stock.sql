-- v175: restaurant and takeaway menu items are never out of stock
create or replace function public.shopnip_food_stock_pin() returns trigger
language plpgsql security definer set search_path = public as $$
declare st text; nm text;
begin
  select lower(coalesce(s.delivery_options->>'shop_type','')), lower(coalesce(s.name,'')) into st, nm from shops s where s.id = new.shop_id;
  if st in ('rest','take','restaurant','takeaway')
     or (coalesce(st,'') = '' and nm ~ '(takeaway|restaurant)') then
    new.stock := 9999;
  end if;
  return new;
end $$;
drop trigger if exists shopnip_food_stock_pin_trg on public.shop_listings;
create trigger shopnip_food_stock_pin_trg before insert or update on public.shop_listings
for each row execute function public.shopnip_food_stock_pin();
update public.shop_listings l set stock = 9999
from public.shops s
where s.id = l.shop_id
  and (lower(coalesce(s.delivery_options->>'shop_type','')) in ('rest','take','restaurant','takeaway')
       or (coalesce(s.delivery_options->>'shop_type','') = '' and lower(s.name) ~ '(takeaway|restaurant)'))
  and coalesce(l.stock,0) <> 9999;
