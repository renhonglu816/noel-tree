create extension if not exists pg_cron;
select cron.schedule('noel-expiration','*/10 * * * *',
  $$delete from noel_private.gifts where expires<=now()$$);
