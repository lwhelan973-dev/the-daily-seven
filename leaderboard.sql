-- The Daily Seven — worldwide leaderboard
-- Paste this whole file into Supabase → SQL Editor → New query, then click Run. Safe to run again.

-- 1. One row per device per day
create table if not exists public.scores (
  id         bigint generated always as identity primary key,
  day        integer     not null,
  device     uuid        not null,
  name       text        not null,
  total      integer     not null check (total between 0 and 700),
  rounds     integer[]   not null,
  created_at timestamptz not null default now(),
  unique (day, device)
);
create index if not exists scores_day_total on public.scores (day, total desc);

-- 2. Lock the table: no direct reads or writes from the browser.
--    Players only reach it through the two functions below.
alter table public.scores enable row level security;

-- 3. Save a finished day's score (the score itself can't be changed afterwards; the name can)
create or replace function public.submit_score(p_day integer, p_device uuid, p_name text, p_total integer, p_rounds integer[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  today integer := current_date - date '2026-01-01';
  clean_name text := left(coalesce(nullif(btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g')), ''), 'Player'), 20);
begin
  if abs(p_day - today) > 1 then raise exception 'wrong day'; end if;
  if p_rounds is null or array_length(p_rounds, 1) <> 7 then raise exception 'need 7 rounds'; end if;
  if exists (select 1 from unnest(p_rounds) r where r is null or r < 0 or r > 100) then raise exception 'bad round score'; end if;
  if (select sum(r) from unnest(p_rounds) r) <> p_total then raise exception 'bad total'; end if;

  insert into scores (day, device, name, total, rounds)
  values (p_day, p_device, clean_name, p_total, p_rounds)
  on conflict (day, device) do update set name = excluded.name;
end;
$$;

-- 4. Today's numbers: players, how many you beat, your rank, and the top 10
create or replace function public.day_stats(p_day integer, p_device uuid)
returns json
language sql
stable
security definer
set search_path = public
as $$
  with mine as (
    select name, total, rounds from scores where day = p_day and device = p_device
  )
  select json_build_object(
    'players', (select count(*) from scores where day = p_day),
    'below',   (select count(*) from scores s, mine where s.day = p_day and s.total < mine.total),
    'above',   (select count(*) from scores s, mine where s.day = p_day and s.total > mine.total),
    'me',      (select row_to_json(mine) from mine),
    'top',     coalesce((
                 select json_agg(t)
                 from (select name, total, rounds, (device = p_device) as is_me
                       from scores where day = p_day
                       order by total desc, created_at asc
                       limit 10) t
               ), '[]'::json)
  );
$$;

-- 5. Only these two functions are callable from the website
revoke all on function public.submit_score(integer, uuid, text, integer, integer[]) from public;
revoke all on function public.day_stats(integer, uuid) from public;
grant execute on function public.submit_score(integer, uuid, text, integer, integer[]) to anon, authenticated;
grant execute on function public.day_stats(integer, uuid) to anon, authenticated;

-- ============================================================
-- 5. Crowd answers for the "Rarest answer" and "Crowd pleaser" games (added 29 Nov 2026)
--    One answer per device per question per day. Players only see counts, never who said what.
create table if not exists public.crowd (
  day        integer     not null,
  qid        text        not null,
  device     uuid        not null,
  answer     text        not null,
  created_at timestamptz not null default now(),
  primary key (day, qid, device)
);
alter table public.crowd enable row level security;

create or replace function public.crowd_answer(p_day integer, p_qid text, p_device uuid, p_answer text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  today integer := current_date - date '2026-01-01';
begin
  if abs(p_day - today) > 1 then raise exception 'wrong day'; end if;
  if p_qid is null or p_qid !~ '^[a-z0-9_]{1,24}$' then raise exception 'bad question'; end if;
  if p_answer is null or p_answer !~ '^[a-z0-9_]{1,32}$' then raise exception 'bad answer'; end if;

  insert into crowd (day, qid, device, answer)
  values (p_day, p_qid, p_device, p_answer)
  on conflict (day, qid, device) do nothing;

  return coalesce((
    select json_object_agg(answer, n)
    from (select answer, count(*) as n from crowd where day = p_day and qid = p_qid group by answer) t
  ), '{}'::json);
end;
$$;

revoke all on function public.crowd_answer(integer, text, uuid, text) from public;
grant execute on function public.crowd_answer(integer, text, uuid, text) to anon, authenticated;
