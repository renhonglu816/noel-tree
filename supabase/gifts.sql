begin;
create schema if not exists noel_private;
revoke all on schema noel_private from public, anon, authenticated;
create table if not exists noel_private.gifts (
 id uuid primary key default gen_random_uuid(),
 owner_hash bytea not null,
 created_at timestamptz not null default now(),
 expires timestamptz not null default now()+interval '30 days',
 payload bytea not null
);
alter table noel_private.gifts enable row level security;
revoke all on noel_private.gifts from public, anon, authenticated;
create index if not exists gifts_expiration on noel_private.gifts(expires);

create or replace function public.noel_create(ciphertext text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 secret text := replace(gen_random_uuid()::text || gen_random_uuid()::text,'-','');
 content bytea;
 gift uuid;
 expiration timestamptz;
begin
 if ciphertext is null or length(ciphertext)>11184812 then
   raise exception 'too_large';
 end if;
 content := decode(ciphertext,'base64');
 if octet_length(content) not between 29 and 8388608 then
   raise exception 'too_large';
 end if;
 perform pg_advisory_xact_lock(604125319);
 delete from noel_private.gifts where expires<=now();
 if (select count(*) from noel_private.gifts where created_at>now()-interval '1 minute')>=20 then
   raise exception 'slow_down';
 end if;
 if (select coalesce(sum(octet_length(payload)),0) from noel_private.gifts)+octet_length(content)>262144000 then
   raise exception 'quota_full';
 end if;
 insert into noel_private.gifts(owner_hash,payload)
 values (sha256(convert_to(secret,'UTF8')),content)
 returning id,expires into gift,expiration;
 return jsonb_build_object('id',replace(gift::text,'-',''),'token',secret,
   'expires',floor(extract(epoch from expiration)*1000)::bigint);
end;
$$;

create or replace function public.noel_read(gift_id uuid)
returns text language sql stable security definer set search_path = '' as $$
 select encode(payload,'base64') from noel_private.gifts where id=gift_id and expires>now();
$$;
create or replace function public.noel_delete(gift_id uuid, secret text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
 delete from noel_private.gifts where id=gift_id and owner_hash=sha256(convert_to(secret,'UTF8'));
 return found;
end;
$$;
revoke all on function public.noel_create(text), public.noel_read(uuid), public.noel_delete(uuid,text) from public, anon, authenticated;
grant execute on function public.noel_create(text), public.noel_read(uuid), public.noel_delete(uuid,text) to anon;
commit;
