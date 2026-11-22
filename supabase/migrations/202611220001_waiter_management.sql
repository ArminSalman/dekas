begin;

-- Keep names and historical order foreign keys after staff removal.
alter table public.waiters add column deleted_at timestamptz;
alter table public.waiters add constraint removed_waiter_inactive check (deleted_at is null or not active);
alter table public.dining_tables add column assignment_version bigint not null default 0;

create or replace function public.staff_snapshot(p_restaurant uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  perform dekas_private.require_staff(p_restaurant);
  -- Read all parts in one statement so a concurrent transfer cannot mix generations.
  select jsonb_build_object('version',1,'online',true,'restaurantName',r.name,'settings',jsonb_build_object('routing',r.routing),
    'tables',coalesce((select jsonb_agg(jsonb_build_object('id',t.number,'seats',t.seats,'area',t.area,'waiterId',t.waiter_id,'token',t.token,'assignmentVersion',t.assignment_version) order by t.number) from public.dining_tables t where t.restaurant_id=r.id),'[]'::jsonb),
    'waiters',coalesce((select jsonb_agg(jsonb_build_object('id',w.id,'name',w.name,'active',w.active,'color',w.color,'deleted',w.deleted_at is not null) order by w.id) from public.waiters w where w.restaurant_id=r.id),'[]'::jsonb),
    'orders',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'tableId',o.table_number,'waiterId',o.waiter_id,'status',o.status,'items',o.items,'createdAt',extract(epoch from o.created_at)*1000) order by o.created_at,o.id) from public.orders o where o.restaurant_id=r.id and (o.status<>'served' or o.created_at>now()-interval '1 day')),'[]'::jsonb),
    'calls',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'tableId',c.table_number,'createdAt',extract(epoch from c.created_at)*1000) order by c.created_at) from public.waiter_calls c where c.restaurant_id=r.id and c.resolved_at is null),'[]'::jsonb))
    into result from public.restaurants r where r.id=p_restaurant;
  return result;
end $$;

-- Recheck access after waiting for a concurrent removal/rebind transaction.
alter function public.register_waiter_device(uuid,uuid,text) set schema dekas_private;
create function public.register_waiter_device(p_restaurant uuid,p_installation uuid,p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform dekas_private.current_waiter(p_restaurant);
  perform 1 from public.restaurants where id=p_restaurant for update;
  perform pg_catalog.pg_advisory_xact_lock(7823672);
  return dekas_private.register_waiter_device(p_restaurant,p_installation,p_token);
end $$;

-- A table returning to a former waiter is a new assignment, not the old event.
alter table public.push_events add column assignment_version bigint not null default 0;
alter table public.push_events drop constraint push_events_kind_target_id_waiter_id_key;
alter table public.push_events add constraint push_event_assignment unique(kind,target_id,waiter_id,assignment_version);

create function dekas_private.bump_assignment_version() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.waiter_id is distinct from old.waiter_id then
    new.assignment_version:=old.assignment_version+1;
  end if;
  return new;
end $$;
create trigger bump_assignment_version before update of waiter_id on public.dining_tables
  for each row execute function dekas_private.bump_assignment_version();

create or replace function dekas_private.enqueue_push(p_restaurant uuid,p_waiter text,p_kind text,p_target uuid) returns void
language plpgsql security definer set search_path='' as $$
declare event_id uuid; version_id bigint;
begin
  if p_waiter is null then return; end if;
  if p_kind='call' then
    select t.assignment_version into version_id from public.waiter_calls c
      join public.dining_tables t on t.restaurant_id=c.restaurant_id and t.number=c.table_number
      where c.id=p_target and c.restaurant_id=p_restaurant;
  else
    select t.assignment_version into version_id from public.orders o
      join public.dining_tables t on t.restaurant_id=o.restaurant_id and t.number=o.table_number
      where o.id=p_target and o.restaurant_id=p_restaurant;
  end if;
  if version_id is null then return; end if;
  insert into public.push_events(restaurant_id,waiter_id,kind,target_id,assignment_version)
    values(p_restaurant,p_waiter,p_kind,p_target,version_id) on conflict do nothing returning id into event_id;
  if event_id is null then return; end if;
  insert into public.push_jobs(event_id,installation_id,device_version,user_id)
    select event_id,d.installation_id,d.version,d.user_id from public.waiter_devices d
    join public.memberships m on m.restaurant_id=d.restaurant_id and m.user_id=d.user_id
    join public.waiters w on w.restaurant_id=m.restaurant_id and w.id=m.waiter_id
    where d.restaurant_id=p_restaurant and d.enabled and m.role='waiter' and m.waiter_id=p_waiter and w.active;
end $$;

alter function dekas_private.push_job_valid(public.push_jobs) rename to push_job_valid_base;
create function dekas_private.push_job_valid(job public.push_jobs) returns boolean
language sql security definer set search_path='' as $$
  select dekas_private.push_job_valid_base(job) and exists(
    select 1 from public.push_events e where e.id=job.event_id and (
      (e.kind in ('order','ready') and exists(
        select 1 from public.orders o join public.dining_tables t on t.restaurant_id=o.restaurant_id and t.number=o.table_number
        where o.id=e.target_id and o.restaurant_id=e.restaurant_id and t.assignment_version=e.assignment_version
      )) or (e.kind='call' and exists(
        select 1 from public.waiter_calls c join public.dining_tables t on t.restaurant_id=c.restaurant_id and t.number=c.table_number
        where c.id=e.target_id and c.restaurant_id=e.restaurant_id and t.assignment_version=e.assignment_version
      ))
    )
  );
$$;

-- Reuse existing order/routing/call commands, with new role-checked operations.
alter function public.staff_command(uuid,jsonb) set schema dekas_private;
create function public.staff_command(p_restaurant uuid,p_command jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target public.dining_tables; worker public.waiters; recipient text; table_row record;
begin
  perform dekas_private.require_staff(p_restaurant);
  perform 1 from public.restaurants where id=p_restaurant for update;
  case p_command->>'type'
  when 'assignWaiter' then
    if jsonb_typeof(p_command->'tableId') is distinct from 'number'
      or jsonb_typeof(p_command->'waiterId') is distinct from 'string'
      or jsonb_typeof(p_command->'expectedAssignmentVersion') is distinct from 'number'
      or not (p_command ? 'expectedWaiterId')
      or jsonb_typeof(p_command->'expectedWaiterId') not in ('string','null') then
      raise exception 'Atama bilgisi geçersiz.';
    end if;
    select * into target from public.dining_tables
      where restaurant_id=p_restaurant and number=(p_command->>'tableId')::integer;
    if not found then raise exception 'Masa bulunamadı.'; end if;
    if target.waiter_id is distinct from p_command->>'expectedWaiterId'
      or target.assignment_version is distinct from (p_command->>'expectedAssignmentVersion')::bigint then
      raise exception 'Masa ataması değişti. Listeyi yenileyin.';
    end if;
    if not exists(select 1 from public.waiters where restaurant_id=p_restaurant and id=p_command->>'waiterId' and active and deleted_at is null) then
      raise exception 'Aktif garson seçin.';
    end if;
    update public.dining_tables set waiter_id=p_command->>'waiterId' where restaurant_id=p_restaurant and number=target.number;
    update public.orders set waiter_id=p_command->>'waiterId'
      where restaurant_id=p_restaurant and table_number=target.number and status<>'served';
  when 'deleteWaiter' then
    select * into worker from public.waiters where restaurant_id=p_restaurant and id=p_command->>'id';
    if not found then raise exception 'Garson bulunamadı.'; end if;
    if worker.deleted_at is not null then return public.staff_snapshot(p_restaurant); end if;
    if exists(select 1 from public.dining_tables where restaurant_id=p_restaurant and waiter_id=worker.id)
      and not exists(select 1 from public.waiters where restaurant_id=p_restaurant and id<>worker.id and active and deleted_at is null) then
      raise exception 'Masaları devretmek için en az bir başka aktif garson gerekli.';
    end if;
    update public.waiters set active=false,deleted_at=now() where restaurant_id=p_restaurant and id=worker.id;
    -- Serialize with installation registration/rebinding before disabling devices.
    perform pg_catalog.pg_advisory_xact_lock(7823672);
    update public.waiter_devices d set enabled=false,version=d.version+1,updated_at=now()
      where d.restaurant_id=p_restaurant and d.enabled and exists(
        select 1 from public.memberships m where m.restaurant_id=p_restaurant and m.user_id=d.user_id and m.role='waiter' and m.waiter_id=worker.id
      );
    delete from public.memberships where restaurant_id=p_restaurant and role='waiter' and waiter_id=worker.id;
    for table_row in select number from public.dining_tables where restaurant_id=p_restaurant and waiter_id=worker.id order by number loop
      select w.id into recipient from public.waiters w where w.restaurant_id=p_restaurant and w.active and w.deleted_at is null
        order by (select count(*) from public.dining_tables t where t.restaurant_id=p_restaurant and t.waiter_id=w.id),w.id limit 1;
      update public.dining_tables set waiter_id=recipient where restaurant_id=p_restaurant and number=table_row.number;
      update public.orders set waiter_id=recipient where restaurant_id=p_restaurant and table_number=table_row.number and status<>'served';
    end loop;
  else
    if p_command->>'type'='waiter' and exists(select 1 from public.waiters where restaurant_id=p_restaurant and id=p_command->>'id' and deleted_at is not null) then
      raise exception 'Garson bulunamadı.';
    end if;
    return dekas_private.staff_command(p_restaurant,p_command);
  end case;
  return public.staff_snapshot(p_restaurant);
end $$;

revoke all on all functions in schema dekas_private from public,anon,authenticated;
revoke all on function public.staff_command(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.staff_command(uuid,jsonb) to authenticated;
revoke all on function public.register_waiter_device(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.register_waiter_device(uuid,uuid,text) to authenticated;
commit;
