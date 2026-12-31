-- Calls the daily product job every 5 minutes. Each call does a small part and the job itself stops once the day is done.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select cron.schedule(
  'tiktok-api-products',
  '*/5 * * * *',
  $$select net.http_get(url := 'https://picnicclub.id/api/cron/tiktok-produk', timeout_milliseconds := 60000)$$
);
