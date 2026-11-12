begin;
create table public.restaurants(id uuid primary key default gen_random_uuid(), name text not null, routing text not null default 'direct' check(routing in ('direct','approval')));
create table public.memberships(restaurant_id uuid references public.restaurants on delete cascade, user_id uuid references auth.users on delete cascade, primary key(restaurant_id,user_id));
create table public.waiters(restaurant_id uuid references public.restaurants on delete cascade, id text, name text not null, active boolean not null default true, color text not null default 'peach', primary key(restaurant_id,id));
create table public.dining_tables(restaurant_id uuid references public.restaurants on delete cascade, number integer check(number>0), seats integer not null check(seats>0), area text not null, token uuid not null unique default gen_random_uuid(), waiter_id text, primary key(restaurant_id,number), foreign key(restaurant_id,waiter_id) references public.waiters(restaurant_id,id));
create table public.products(restaurant_id uuid references public.restaurants on delete cascade, id text, name text not null, category text not null, price numeric(10,2) not null check(price>=0), available boolean not null default true, primary key(restaurant_id,id));
create table public.orders(id uuid primary key, restaurant_id uuid not null references public.restaurants, table_number integer not null, waiter_id text, status text not null check(status in ('pending','queued','preparing','ready','served')), items jsonb not null, request_items jsonb not null, created_at timestamptz not null default now(), foreign key(restaurant_id,table_number) references public.dining_tables(restaurant_id,number), foreign key(restaurant_id,waiter_id) references public.waiters(restaurant_id,id));
create index orders_restaurant_status on public.orders(restaurant_id,status);
create table public.waiter_calls(id uuid primary key default gen_random_uuid(), restaurant_id uuid not null, table_number integer not null, created_at timestamptz not null default now(), resolved_at timestamptz, foreign key(restaurant_id,table_number) references public.dining_tables(restaurant_id,number));
create unique index one_open_call on public.waiter_calls(restaurant_id,table_number) where resolved_at is null;

-- No direct client table access. All public operations are narrow RPCs.
alter table public.restaurants enable row level security;
alter table public.memberships enable row level security;
alter table public.waiters enable row level security;
alter table public.dining_tables enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.waiter_calls enable row level security;
revoke all on public.restaurants,public.memberships,public.waiters,public.dining_tables,public.products,public.orders,public.waiter_calls from anon,authenticated;

create function public.menu_for_table(p_token uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare t public.dining_tables; result jsonb;
begin
 select * into t from public.dining_tables where token=p_token;
 if not found then raise exception 'Masa bağlantısı geçersiz.'; end if;
 select jsonb_build_object('restaurantName',r.name,'tableNumber',t.number,'products',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'category',p.category,'price',p.price) order by p.category,p.id) from public.products p where p.restaurant_id=t.restaurant_id and p.available),'[]'::jsonb)) into result from public.restaurants r where r.id=t.restaurant_id;
 return result;
end $$;

create function public.order_receipt(p_token uuid,p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 select jsonb_build_object('id',o.id,'tableNumber',o.table_number,'status',o.status,'items',o.items,'createdAt',extract(epoch from o.created_at)*1000) into result
 from public.orders o join public.dining_tables t on t.restaurant_id=o.restaurant_id and t.number=o.table_number where t.token=p_token and o.id=p_id;
 if result is null then raise exception 'Sipariş bulunamadı.'; end if;
 return result;
end $$;

create function public.place_order(p_token uuid,p_id uuid,p_items jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare t public.dining_tables; r public.restaurants; old public.orders; p public.products; item jsonb; qty integer; normalized jsonb; priced jsonb:='[]'; w text;
begin
 if p_id is null or jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Sipariş bilgisi geçersiz.'; end if;
 if jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>30 then raise exception '1–30 ürün seçin.'; end if;
 select * into t from public.dining_tables where token=p_token;
 if not found then raise exception 'Masa bağlantısı geçersiz.'; end if;
 -- One restaurant lock serializes assignment, settings and mutations across clients.
 select * into r from public.restaurants where id=t.restaurant_id for update;
 select * into t from public.dining_tables where token=p_token;
 for item in select * from jsonb_array_elements(p_items) loop
   if jsonb_typeof(item->'quantity') is distinct from 'number' or (item->>'quantity') !~ '^[0-9]+$' or length(item->>'quantity')>2 then raise exception 'Ürün adedi 1–99 arasında olmalı.'; end if;
   qty:=(item->>'quantity')::integer;
   if qty<1 or qty>99 or nullif(item->>'productId','') is null then raise exception 'Ürün bilgisi geçersiz.'; end if;
 end loop;
 if (select count(distinct x->>'productId') from jsonb_array_elements(p_items) x)<>jsonb_array_length(p_items) then raise exception 'Tekrarlanan ürün satırı.'; end if;
 select jsonb_agg(jsonb_build_object('productId',x->>'productId','quantity',(x->>'quantity')::integer) order by x->>'productId') into normalized from jsonb_array_elements(p_items) x;
 select * into old from public.orders where id=p_id;
 if found then
   if old.restaurant_id<>t.restaurant_id or old.table_number<>t.number or old.request_items<>normalized then raise exception 'Bu istek anahtarı farklı bir siparişe ait.'; end if;
   return public.order_receipt(p_token,p_id);
 end if;
 for item in select * from jsonb_array_elements(normalized) loop
   select * into p from public.products where restaurant_id=t.restaurant_id and id=item->>'productId' and available;
   if not found then raise exception 'Ürün artık menüde yok. Menüyü yenileyin.'; end if;
   priced:=priced||jsonb_build_array(jsonb_build_object('productId',p.id,'name',p.name,'quantity',(item->>'quantity')::integer,'unitPrice',p.price));
 end loop;
 -- Bounded public test access; not a substitute for an edge/IP rate limit before production.
 if (select count(*) from public.orders where restaurant_id=t.restaurant_id and table_number=t.number and created_at>now()-interval '1 minute')>=10 then raise exception 'Çok sık sipariş gönderildi. Bir dakika sonra deneyin.'; end if;
 w:=t.waiter_id;
 if w is null then
   select v.id into w from public.waiters v where v.restaurant_id=t.restaurant_id and v.active order by (select count(*) from public.dining_tables z where z.restaurant_id=v.restaurant_id and z.waiter_id=v.id),v.id limit 1;
   update public.dining_tables set waiter_id=w where restaurant_id=t.restaurant_id and number=t.number;
 end if;
 insert into public.orders(id,restaurant_id,table_number,waiter_id,status,items,request_items) values(p_id,t.restaurant_id,t.number,w,case when r.routing='direct' then 'queued' else 'pending' end,priced,normalized);
 return public.order_receipt(p_token,p_id);
end $$;

create function public.call_waiter(p_token uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare t public.dining_tables; c public.waiter_calls;
begin
 select * into t from public.dining_tables where token=p_token;
 if not found then raise exception 'Masa bağlantısı geçersiz.'; end if;
 perform 1 from public.restaurants where id=t.restaurant_id for update;
 select * into c from public.waiter_calls where restaurant_id=t.restaurant_id and table_number=t.number and resolved_at is null;
 if not found then
   if exists(select 1 from public.waiter_calls where restaurant_id=t.restaurant_id and table_number=t.number and created_at>now()-interval '30 seconds') then raise exception 'Lütfen çağrıyı tekrarlamadan önce bekleyin.'; end if;
   insert into public.waiter_calls(restaurant_id,table_number) values(t.restaurant_id,t.number) returning * into c;
 end if;
 return jsonb_build_object('id',c.id,'message','Çağrınız restoran ekranına iletildi.');
end $$;

create function public.staff_snapshot(p_restaurant uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.memberships where restaurant_id=p_restaurant and user_id=auth.uid()) then raise exception 'Bu restorana erişim yetkiniz yok.'; end if;
 select jsonb_build_object('version',1,'online',true,'restaurantName',r.name,'settings',jsonb_build_object('routing',r.routing),
 'tables',coalesce((select jsonb_agg(jsonb_build_object('id',t.number,'seats',t.seats,'area',t.area,'waiterId',t.waiter_id,'token',t.token) order by t.number) from public.dining_tables t where t.restaurant_id=r.id),'[]'::jsonb),
 'waiters',coalesce((select jsonb_agg(jsonb_build_object('id',w.id,'name',w.name,'active',w.active,'color',w.color) order by w.id) from public.waiters w where w.restaurant_id=r.id),'[]'::jsonb),
 'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'tableId',o.table_number,'waiterId',o.waiter_id,'status',o.status,'items',o.items,'createdAt',extract(epoch from o.created_at)*1000) order by o.created_at,o.id) from public.orders o where o.restaurant_id=r.id and (o.status<>'served' or o.created_at>now()-interval '1 day')),'[]'::jsonb),
 'calls',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'tableId',c.table_number,'createdAt',extract(epoch from c.created_at)*1000) order by c.created_at) from public.waiter_calls c where c.restaurant_id=r.id and c.resolved_at is null),'[]'::jsonb)) into result from public.restaurants r where r.id=p_restaurant;
 return result;
end $$;

create function public.staff_command(p_restaurant uuid,p_command jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare o public.orders; next_status text; w text; t public.dining_tables; wid text;
begin
 if auth.uid() is null or not exists(select 1 from public.memberships where restaurant_id=p_restaurant and user_id=auth.uid()) then raise exception 'Bu restorana erişim yetkiniz yok.'; end if;
 perform 1 from public.restaurants where id=p_restaurant for update;
 case p_command->>'type'
 when 'advance' then
   select * into o from public.orders where restaurant_id=p_restaurant and id=(p_command->>'id')::uuid;
   if not found or o.status is distinct from p_command->>'expected' or o.status='served' then raise exception 'Sipariş değişti. Listeyi yenileyin.'; end if;
   next_status:=case o.status when 'pending' then 'queued' when 'queued' then 'preparing' when 'preparing' then 'ready' when 'ready' then 'served' end;
   update public.orders set status=next_status where id=o.id;
   if not exists(select 1 from public.orders where restaurant_id=p_restaurant and table_number=o.table_number and status<>'served') then update public.dining_tables set waiter_id=null where restaurant_id=p_restaurant and number=o.table_number; end if;
 when 'routing' then
   if p_command->>'value' is null or p_command->>'value' not in ('direct','approval') then raise exception 'Geçersiz sipariş akışı.'; end if;
   update public.restaurants set routing=p_command->>'value' where id=p_restaurant;
 when 'waiter' then
   wid:=p_command->>'id';
   if jsonb_typeof(p_command->'active') is distinct from 'boolean' or not exists(select 1 from public.waiters where restaurant_id=p_restaurant and id=wid) then raise exception 'Garson bilgisi geçersiz.'; end if;
   if not (p_command->>'active')::boolean and exists(select 1 from public.dining_tables where restaurant_id=p_restaurant and waiter_id=wid) then raise exception 'Önce garsonun aktif siparişlerini tamamlayın.'; end if;
   update public.waiters set active=(p_command->>'active')::boolean where restaurant_id=p_restaurant and id=wid;
   for t in select * from public.dining_tables d where d.restaurant_id=p_restaurant and d.waiter_id is null and exists(select 1 from public.orders x where x.restaurant_id=p_restaurant and x.table_number=d.number and x.status<>'served') order by d.number loop
     select v.id into w from public.waiters v where v.restaurant_id=p_restaurant and v.active order by (select count(*) from public.dining_tables z where z.restaurant_id=p_restaurant and z.waiter_id=v.id),v.id limit 1;
     update public.dining_tables set waiter_id=w where restaurant_id=p_restaurant and number=t.number;
     update public.orders set waiter_id=w where restaurant_id=p_restaurant and table_number=t.number and status<>'served';
   end loop;
 when 'resolveCall' then
   update public.waiter_calls set resolved_at=now() where restaurant_id=p_restaurant and id=(p_command->>'id')::uuid and resolved_at is null;
   if not found then raise exception 'Çağrı zaten tamamlandı veya bulunamadı.'; end if;
 else raise exception 'Geçersiz işlem.';
 end case;
 return public.staff_snapshot(p_restaurant);
end $$;

revoke all on function public.menu_for_table(uuid),public.order_receipt(uuid,uuid),public.place_order(uuid,uuid,jsonb),public.call_waiter(uuid),public.staff_snapshot(uuid),public.staff_command(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.menu_for_table(uuid),public.order_receipt(uuid,uuid),public.place_order(uuid,uuid,jsonb),public.call_waiter(uuid) to anon,authenticated;
grant execute on function public.staff_snapshot(uuid),public.staff_command(uuid,jsonb) to authenticated;
commit;
