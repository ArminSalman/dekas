begin;

create schema dekas_private;
revoke all on schema dekas_private from public, anon, authenticated;

alter table public.memberships
  add column role text not null default 'staff' check (role in ('staff','waiter')),
  add column waiter_id text,
  add constraint membership_waiter foreign key (restaurant_id,waiter_id)
    references public.waiters(restaurant_id,id),
  add constraint membership_role check (
    (role='staff' and waiter_id is null) or (role='waiter' and waiter_id is not null)
  );
create unique index one_account_per_waiter on public.memberships(restaurant_id,waiter_id)
  where waiter_id is not null;

create function dekas_private.require_staff(p_restaurant uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.memberships
    where restaurant_id=p_restaurant and user_id=auth.uid() and role='staff'
  ) then raise exception 'Bu restorana erişim yetkiniz yok.'; end if;
end $$;

-- Preserve the existing desktop response contract behind a role-checked wrapper.
alter function public.staff_snapshot(uuid) set schema dekas_private;
create function public.staff_snapshot(p_restaurant uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform dekas_private.require_staff(p_restaurant);
  return dekas_private.staff_snapshot(p_restaurant);
end $$;

create function dekas_private.current_waiter(p_restaurant uuid) returns text
language plpgsql security definer set search_path='' as $$
declare waiter text;
begin
  select m.waiter_id into waiter from public.memberships m
  join public.waiters w on w.restaurant_id=m.restaurant_id and w.id=m.waiter_id
  where m.restaurant_id=p_restaurant and m.user_id=auth.uid() and m.role='waiter' and w.active;
  if waiter is null then raise exception 'Garson erişim yetkiniz yok veya hesabınız aktif değil.'; end if;
  return waiter;
end $$;

create function public.waiter_profiles() returns jsonb
language sql security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'restaurantId',r.id,'restaurantName',r.name,'waiterId',w.id,'waiterName',w.name,'active',w.active
  ) order by r.name,r.id),'[]'::jsonb)
  from public.memberships m join public.restaurants r on r.id=m.restaurant_id
  join public.waiters w on w.restaurant_id=m.restaurant_id and w.id=m.waiter_id
  where m.user_id=auth.uid() and m.role='waiter';
$$;

create function public.waiter_snapshot(p_restaurant uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare wid text;
begin
  wid:=dekas_private.current_waiter(p_restaurant);
  return jsonb_build_object(
    'restaurantId',p_restaurant,
    'restaurantName',(select name from public.restaurants where id=p_restaurant),
    'waiter',(select jsonb_build_object('id',id,'name',name) from public.waiters where restaurant_id=p_restaurant and id=wid),
    'tables',coalesce((select jsonb_agg(jsonb_build_object('id',number,'seats',seats,'area',area) order by number)
      from public.dining_tables where restaurant_id=p_restaurant and waiter_id=wid),'[]'::jsonb),
    'orders',coalesce((select jsonb_agg(jsonb_build_object(
      'id',o.id,'tableId',o.table_number,'status',o.status,'items',o.items,'createdAt',extract(epoch from o.created_at)*1000
    ) order by o.created_at,o.id) from public.orders o
      join public.dining_tables t on t.restaurant_id=o.restaurant_id and t.number=o.table_number
      where o.restaurant_id=p_restaurant and o.waiter_id=wid and t.waiter_id=wid and o.status<>'served'),'[]'::jsonb),
    'calls',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'tableId',c.table_number,'createdAt',extract(epoch from c.created_at)*1000)
      order by c.created_at,c.id) from public.waiter_calls c
      join public.dining_tables t on t.restaurant_id=c.restaurant_id and t.number=c.table_number
      where c.restaurant_id=p_restaurant and t.waiter_id=wid and c.resolved_at is null),'[]'::jsonb)
  );
end $$;

create function dekas_private.release_idle_table(p_restaurant uuid,p_table integer) returns void
language sql security definer set search_path='' as $$
  update public.dining_tables t set waiter_id=null
  where t.restaurant_id=p_restaurant and t.number=p_table
    and not exists(select 1 from public.orders where restaurant_id=p_restaurant and table_number=p_table and status<>'served')
    and not exists(select 1 from public.waiter_calls where restaurant_id=p_restaurant and table_number=p_table and resolved_at is null);
$$;

create function dekas_private.assign_open_tables(p_restaurant uuid) returns void
language plpgsql security definer set search_path='' as $$
declare t record; wid text;
begin
  perform 1 from public.restaurants where id=p_restaurant for update;
  for t in select d.number from public.dining_tables d
    where d.restaurant_id=p_restaurant and d.waiter_id is null and (
      exists(select 1 from public.orders o where o.restaurant_id=p_restaurant and o.table_number=d.number and o.status<>'served')
      or exists(select 1 from public.waiter_calls c where c.restaurant_id=p_restaurant and c.table_number=d.number and c.resolved_at is null)
    ) order by d.number
  loop
    select w.id into wid from public.waiters w where w.restaurant_id=p_restaurant and w.active
      order by (select count(*) from public.dining_tables d where d.restaurant_id=p_restaurant and d.waiter_id=w.id),w.id limit 1;
    if wid is null then return; end if;
    update public.dining_tables set waiter_id=wid where restaurant_id=p_restaurant and number=t.number;
    update public.orders set waiter_id=wid where restaurant_id=p_restaurant and table_number=t.number and status<>'served';
  end loop;
end $$;

create or replace function public.call_waiter(p_token uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.dining_tables; c public.waiter_calls;
begin
  select * into t from public.dining_tables where token=p_token;
  if not found then raise exception 'Masa bağlantısı geçersiz.'; end if;
  perform 1 from public.restaurants where id=t.restaurant_id for update;
  select * into c from public.waiter_calls where restaurant_id=t.restaurant_id and table_number=t.number and resolved_at is null;
  if not found then
    if exists(select 1 from public.waiter_calls where restaurant_id=t.restaurant_id and table_number=t.number and created_at>now()-interval '30 seconds') then
      raise exception 'Lütfen çağrıyı tekrarlamadan önce bekleyin.';
    end if;
    insert into public.waiter_calls(restaurant_id,table_number) values(t.restaurant_id,t.number) returning * into c;
  end if;
  perform dekas_private.assign_open_tables(t.restaurant_id);
  return jsonb_build_object('id',c.id,'message','Çağrınız restoran ekranına iletildi.');
end $$;

create function public.waiter_command(p_restaurant uuid,p_command jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare wid text; o public.orders; table_id integer; next_status text;
begin
  perform 1 from public.restaurants where id=p_restaurant for update;
  wid:=dekas_private.current_waiter(p_restaurant);
  if p_command->>'type' in ('approve','serve') then
    select o1.* into o from public.orders o1
      join public.dining_tables t on t.restaurant_id=o1.restaurant_id and t.number=o1.table_number
      where o1.restaurant_id=p_restaurant and o1.id=(p_command->>'id')::uuid and o1.waiter_id=wid and t.waiter_id=wid;
    if not found then raise exception 'Siparişe erişim yetkiniz yok.'; end if;
    if o.status is distinct from p_command->>'expected' then raise exception 'Sipariş değişti. Listeyi yenileyin.'; end if;
    if p_command->>'type'='approve' and o.status='pending' then next_status:='queued';
    elsif p_command->>'type'='serve' and o.status='ready' then next_status:='served';
    else raise exception 'Bu sipariş işlemini yapamazsınız.'; end if;
    update public.orders set status=next_status where id=o.id;
    table_id:=o.table_number;
  elsif p_command->>'type'='resolveCall' then
    update public.waiter_calls c set resolved_at=now()
      where c.restaurant_id=p_restaurant and c.id=(p_command->>'id')::uuid and c.resolved_at is null
        and exists(select 1 from public.dining_tables t where t.restaurant_id=p_restaurant and t.number=c.table_number and t.waiter_id=wid)
      returning c.table_number into table_id;
    if not found then raise exception 'Çağrı değişti veya erişim yetkiniz yok.'; end if;
  else raise exception 'Geçersiz garson işlemi.'; end if;
  perform dekas_private.release_idle_table(p_restaurant,table_id);
  return public.waiter_snapshot(p_restaurant);
end $$;

create or replace function public.staff_command(p_restaurant uuid,p_command jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare o public.orders; next_status text; wid text; table_id integer;
begin
  perform dekas_private.require_staff(p_restaurant);
  perform 1 from public.restaurants where id=p_restaurant for update;
  case p_command->>'type'
  when 'advance' then
    select * into o from public.orders where restaurant_id=p_restaurant and id=(p_command->>'id')::uuid;
    if not found or o.status is distinct from p_command->>'expected' or o.status='served' then raise exception 'Sipariş değişti. Listeyi yenileyin.'; end if;
    next_status:=case o.status when 'pending' then 'queued' when 'queued' then 'preparing' when 'preparing' then 'ready' when 'ready' then 'served' end;
    update public.orders set status=next_status where id=o.id;
    perform dekas_private.release_idle_table(p_restaurant,o.table_number);
  when 'routing' then
    if p_command->>'value' is null or p_command->>'value' not in ('direct','approval') then raise exception 'Geçersiz sipariş akışı.'; end if;
    update public.restaurants set routing=p_command->>'value' where id=p_restaurant;
  when 'waiter' then
    wid:=p_command->>'id';
    if jsonb_typeof(p_command->'active') is distinct from 'boolean' or not exists(select 1 from public.waiters where restaurant_id=p_restaurant and id=wid) then raise exception 'Garson bilgisi geçersiz.'; end if;
    if not (p_command->>'active')::boolean and exists(select 1 from public.dining_tables where restaurant_id=p_restaurant and waiter_id=wid) then raise exception 'Önce garsonun aktif siparişlerini tamamlayın.'; end if;
    update public.waiters set active=(p_command->>'active')::boolean where restaurant_id=p_restaurant and id=wid;
    perform dekas_private.assign_open_tables(p_restaurant);
  when 'resolveCall' then
    update public.waiter_calls set resolved_at=now() where restaurant_id=p_restaurant and id=(p_command->>'id')::uuid and resolved_at is null
      returning table_number into table_id;
    if not found then raise exception 'Çağrı zaten tamamlandı veya bulunamadı.'; end if;
    perform dekas_private.release_idle_table(p_restaurant,table_id);
  else raise exception 'Geçersiz işlem.'; end case;
  return public.staff_snapshot(p_restaurant);
end $$;

create table public.waiter_devices (
  installation_id uuid primary key,
  user_id uuid not null references auth.users on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  token text not null,
  version bigint not null default 1,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
create unique index one_active_push_token on public.waiter_devices(token) where enabled;
alter table public.waiter_devices enable row level security;
revoke all on public.waiter_devices from public,anon,authenticated;

create table public.push_events (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  waiter_id text not null,
  kind text not null check(kind in ('order','ready','call')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  unique(kind,target_id,waiter_id)
);
create table public.push_jobs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.push_events on delete cascade,
  installation_id uuid not null references public.waiter_devices on delete cascade,
  device_version bigint not null,
  user_id uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check(status in ('pending','sending','ticket','receipt','accepted','failed','cancelled')),
  attempts integer not null default 0,
  receipt_attempts integer not null default 0,
  next_attempt timestamptz not null default now(),
  lease uuid,
  leased_until timestamptz,
  ticket text,
  last_error text,
  unique(event_id,installation_id,device_version)
);
create index push_work on public.push_jobs(status,next_attempt);
alter table public.push_events enable row level security;
alter table public.push_jobs enable row level security;
revoke all on public.push_events,public.push_jobs from public,anon,authenticated;

create function public.register_waiter_device(p_restaurant uuid,p_installation uuid,p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result public.waiter_devices;
begin
  perform dekas_private.current_waiter(p_restaurant);
  if p_installation is null or p_token is null or length(p_token)>256
    or p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$' then raise exception 'Bildirim cihazı geçersiz.'; end if;
  -- Serialize rare registrations, including token/account replacement on one installation.
  perform pg_catalog.pg_advisory_xact_lock(7823672);
  update public.waiter_devices set enabled=false,version=version+1
    where token=p_token and installation_id<>p_installation and enabled;
  insert into public.waiter_devices(installation_id,user_id,restaurant_id,token)
    values(p_installation,auth.uid(),p_restaurant,p_token)
    on conflict(installation_id) do update set
      user_id=excluded.user_id,restaurant_id=excluded.restaurant_id,token=excluded.token,enabled=true,updated_at=now(),
      version=case when (waiter_devices.user_id,waiter_devices.restaurant_id,waiter_devices.token,waiter_devices.enabled)
        is distinct from (excluded.user_id,excluded.restaurant_id,excluded.token,true)
        then waiter_devices.version+1 else waiter_devices.version end
    returning * into result;
  return jsonb_build_object('version',result.version);
end $$;

create function public.unregister_waiter_device(p_installation uuid) returns void
language sql security definer set search_path='' as $$
  update public.waiter_devices set enabled=false,version=version+1
    where installation_id=p_installation and user_id=auth.uid() and enabled;
$$;

create function dekas_private.enqueue_push(p_restaurant uuid,p_waiter text,p_kind text,p_target uuid) returns void
language plpgsql security definer set search_path='' as $$
declare event_id uuid;
begin
  if p_waiter is null then return; end if;
  insert into public.push_events(restaurant_id,waiter_id,kind,target_id)
    values(p_restaurant,p_waiter,p_kind,p_target) on conflict do nothing returning id into event_id;
  if event_id is null then return; end if;
  insert into public.push_jobs(event_id,installation_id,device_version,user_id)
    select event_id,d.installation_id,d.version,d.user_id from public.waiter_devices d
    join public.memberships m on m.restaurant_id=d.restaurant_id and m.user_id=d.user_id
    join public.waiters w on w.restaurant_id=m.restaurant_id and w.id=m.waiter_id
    where d.restaurant_id=p_restaurant and d.enabled and m.role='waiter' and m.waiter_id=p_waiter and w.active;
end $$;

create function dekas_private.order_push() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    perform dekas_private.enqueue_push(new.restaurant_id,new.waiter_id,'order',new.id);
  else
    if new.waiter_id is distinct from old.waiter_id and new.status<>'served' then
      perform dekas_private.enqueue_push(new.restaurant_id,new.waiter_id,'order',new.id);
    end if;
    if new.status='ready' and (old.status is distinct from 'ready' or new.waiter_id is distinct from old.waiter_id) then
      perform dekas_private.enqueue_push(new.restaurant_id,new.waiter_id,'ready',new.id);
    end if;
  end if;
  return new;
end $$;
create trigger notify_order after insert or update on public.orders for each row execute function dekas_private.order_push();

create function dekas_private.call_push() returns trigger
language plpgsql security definer set search_path='' as $$
declare wid text;
begin
  select waiter_id into wid from public.dining_tables where restaurant_id=new.restaurant_id and number=new.table_number;
  perform dekas_private.enqueue_push(new.restaurant_id,wid,'call',new.id);
  return new;
end $$;
create trigger notify_call after insert on public.waiter_calls for each row execute function dekas_private.call_push();

create function dekas_private.assignment_push() returns trigger
language plpgsql security definer set search_path='' as $$
declare target record;
begin
  if new.waiter_id is null or new.waiter_id is not distinct from old.waiter_id then return new; end if;
  for target in select id from public.waiter_calls where restaurant_id=new.restaurant_id and table_number=new.number and resolved_at is null loop
    perform dekas_private.enqueue_push(new.restaurant_id,new.waiter_id,'call',target.id);
  end loop;
  -- Order updates in assign_open_tables generate order/ready events with the new owner.
  return new;
end $$;
create trigger notify_assignment after update of waiter_id on public.dining_tables for each row execute function dekas_private.assignment_push();

create function dekas_private.push_job_valid(job public.push_jobs) returns boolean
language sql security definer set search_path='' as $$
  select exists(
    select 1 from public.push_events e
    join public.waiter_devices d on d.installation_id=job.installation_id
    join public.memberships m on m.user_id=job.user_id and m.restaurant_id=e.restaurant_id
    join public.waiters w on w.restaurant_id=m.restaurant_id and w.id=m.waiter_id
    where e.id=job.event_id and d.enabled and d.version=job.device_version and d.user_id=job.user_id
      and d.restaurant_id=e.restaurant_id and m.role='waiter' and m.waiter_id=e.waiter_id and w.active
      and e.created_at>now()-interval '1 hour'
      and (
        (e.kind in ('order','ready') and exists(
          select 1 from public.orders o join public.dining_tables t on t.restaurant_id=o.restaurant_id and t.number=o.table_number
          where o.id=e.target_id and o.restaurant_id=e.restaurant_id and o.waiter_id=e.waiter_id and t.waiter_id=e.waiter_id
            and o.status<>'served' and (e.kind='order' or o.status='ready')
        )) or (e.kind='call' and exists(
          select 1 from public.waiter_calls c join public.dining_tables t on t.restaurant_id=c.restaurant_id and t.number=c.table_number
          where c.id=e.target_id and c.restaurant_id=e.restaurant_id and c.resolved_at is null and t.waiter_id=e.waiter_id
        ))
      )
  );
$$;

create function public.claim_push_jobs(p_limit integer default 50) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  update public.push_jobs j set status='cancelled' where status in ('pending','sending') and not dekas_private.push_job_valid(j);
  update public.push_jobs set status='failed',last_error='Tekrar sınırı aşıldı.'
    where status in ('pending','sending') and attempts>=5 and (leased_until is null or leased_until<now());
  with selected as (
    select id from public.push_jobs where attempts<5 and next_attempt<=now()
      and (status='pending' or (status='sending' and leased_until<now()))
      order by next_attempt,id for update skip locked limit greatest(1,least(p_limit,100))
  ), claimed as (
    update public.push_jobs j set status='sending',lease=gen_random_uuid(),leased_until=now()+interval '90 seconds',attempts=attempts+1
    from selected s where j.id=s.id returning j.*
  ) select coalesce(jsonb_agg(jsonb_build_object('id',j.id,'lease',j.lease,'token',d.token,'eventId',e.id,
      'restaurantId',e.restaurant_id,'kind',e.kind,'targetId',e.target_id) order by e.created_at,e.kind desc),'[]'::jsonb)
    into result from claimed j join public.push_events e on e.id=j.event_id join public.waiter_devices d on d.installation_id=j.installation_id;
  return result;
end $$;

create function public.push_job_is_current(p_id uuid,p_lease uuid) returns boolean
language sql security definer set search_path='' as $$
  select exists(select 1 from public.push_jobs j where id=p_id and lease=p_lease
    and status in ('sending','receipt') and leased_until>now() and dekas_private.push_job_valid(j));
$$;

create function public.claim_push_receipts(p_limit integer default 100) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  -- Receipts describe an already-sent message and remain useful after the task ends.
  update public.push_jobs set status='failed',last_error='Receipt sorgulama sınırı aşıldı.'
    where status in ('ticket','receipt') and receipt_attempts>=5 and (leased_until is null or leased_until<now());
  with selected as (
    select id from public.push_jobs where receipt_attempts<5 and next_attempt<=now()
      and (status='ticket' or (status='receipt' and leased_until<now()))
      order by next_attempt,id for update skip locked limit greatest(1,least(p_limit,100))
  ), claimed as (
    update public.push_jobs j set status='receipt',lease=gen_random_uuid(),leased_until=now()+interval '90 seconds',receipt_attempts=receipt_attempts+1
    from selected s where j.id=s.id returning j.*
  ) select coalesce(jsonb_agg(jsonb_build_object('id',id,'lease',lease,'ticket',ticket)),'[]'::jsonb) into result from claimed;
  return result;
end $$;

create function public.finish_push_job(p_id uuid,p_lease uuid,p_result text,p_detail text default '') returns void
language plpgsql security definer set search_path='' as $$
declare j public.push_jobs;
begin
  select * into j from public.push_jobs where id=p_id and lease=p_lease and status in ('sending','receipt') and leased_until>now() for update;
  if not found then return; end if;
  if j.status='sending' and not dekas_private.push_job_valid(j) then
    update public.push_jobs set status='cancelled' where id=j.id; return;
  end if;
  case p_result
  when 'ticket' then
    update public.push_jobs set status='ticket',ticket=p_detail,next_attempt=now()+interval '15 minutes',leased_until=null where id=j.id;
  when 'accepted' then update public.push_jobs set status='accepted',leased_until=null where id=j.id;
  when 'unregistered' then
    update public.waiter_devices set enabled=false,version=version+1 where installation_id=j.installation_id and version=j.device_version;
    update public.push_jobs set status='failed',last_error='DeviceNotRegistered',leased_until=null where id=j.id;
  when 'retry' then
    update public.push_jobs set status=case when j.status='receipt' then 'ticket' else 'pending' end,
      next_attempt=now()+least(300,power(2,greatest(j.attempts,j.receipt_attempts))::integer)*interval '10 seconds',
      leased_until=null,last_error=left(p_detail,200) where id=j.id;
  when 'failed' then update public.push_jobs set status='failed',last_error=left(p_detail,200),leased_until=null where id=j.id;
  else raise exception 'Geçersiz bildirim sonucu.'; end case;
end $$;

revoke all on all functions in schema dekas_private from public,anon,authenticated;
revoke all on function public.staff_snapshot(uuid),public.waiter_profiles(),public.waiter_snapshot(uuid),public.waiter_command(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.staff_snapshot(uuid),public.waiter_profiles(),public.waiter_snapshot(uuid),public.waiter_command(uuid,jsonb) to authenticated;
revoke all on function public.register_waiter_device(uuid,uuid,text),public.unregister_waiter_device(uuid),
  public.claim_push_jobs(integer),public.claim_push_receipts(integer),public.push_job_is_current(uuid,uuid),public.finish_push_job(uuid,uuid,text,text)
  from public,anon,authenticated;
grant execute on function public.register_waiter_device(uuid,uuid,text),public.unregister_waiter_device(uuid) to authenticated;
grant execute on function public.claim_push_jobs(integer),public.claim_push_receipts(integer),public.push_job_is_current(uuid,uuid),public.finish_push_job(uuid,uuid,text,text) to service_role;

-- Backfill call-only assignments created by the earlier server version.
do $$
declare restaurant record;
begin
  for restaurant in select id from public.restaurants loop
    perform dekas_private.assign_open_tables(restaurant.id);
  end loop;
end $$;
commit;
