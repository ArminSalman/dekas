-- Run after deploying push-dispatch and adding the two secrets in Supabase Vault.
-- dekas_push_url = https://<project-ref>.supabase.co/functions/v1/push-dispatch
-- dekas_push_secret must match the Edge Function PUSH_DISPATCH_SECRET.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
begin
  if not exists(select 1 from vault.decrypted_secrets where name='dekas_push_url')
    or not exists(select 1 from vault.decrypted_secrets where name='dekas_push_secret') then
    raise exception 'Önce dekas_push_url ve dekas_push_secret Vault değerlerini oluşturun.';
  end if;
end $$;

select cron.schedule('dekas-push-dispatch','10 seconds',$job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name='dekas_push_url' limit 1),
    headers := jsonb_build_object('Content-Type','application/json','Authorization',
      'Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='dekas_push_secret' limit 1)),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
$job$);
