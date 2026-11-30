-- The Daily Seven: player cards (30 Nov 2026)
-- Lets the leaderboard and league tables show each player's round-by-round scores.
-- Safe to run more than once.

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

-- Full standings for this week, last week's champion(s) and everyone's title count. Members only.
create or replace function public.league_view(p_code text, p_device uuid, p_day integer)
returns json language plpgsql security definer set search_path = public as $$
declare l leagues; ws integer; result json;
begin
  perform d7_check_day(p_day);
  select * into l from leagues where code = upper(btrim(p_code));
  if not found then raise exception 'no such league'; end if;
  if not exists (select 1 from league_members where league_id = l.id and device = p_device) then raise exception 'not a member'; end if;
  ws := p_day - ((p_day + 3) % 7);
  with m as (
    select lm.device, lm.name from league_members lm where lm.league_id = l.id),
  wk as (select s.device, s.day - ws as dow, s.total from scores s join m using (device) where s.day between ws and ws + 6),
  pw as (select s.device, s.day - ((s.day + 3) % 7) as w, sum(s.total) as t
         from scores s join m using (device) where s.day >= l.start_week and s.day < ws group by 1, 2),
  best as (select w, max(t) as mt from pw group by w),
  wins as (select pw.device, pw.w, pw.t from pw join best b on b.w = pw.w and pw.t = b.mt where b.mt > 0),
  rows as (
    select m.device, m.name,
           coalesce((select sum(total) from wk where wk.device = m.device), 0) as total,
           (select json_agg((select wk.total from wk where wk.device = m.device and wk.dow = g) order by g) from generate_series(0, 6) g) as days,
           (select count(*) from wins where wins.device = m.device) as titles,
           (select json_agg((select s.rounds from scores s where s.device = m.device and s.day = ws + g) order by g) from generate_series(0, 6) g) as rounds
    from m)
  select json_build_object(
    'name', l.name, 'code', l.code, 'week_start', ws, 'start_week', l.start_week,
    'members', (select json_agg(json_build_object('name', r.name, 'is_me', r.device = p_device, 'total', r.total, 'days', r.days, 'titles', r.titles, 'rounds', r.rounds)
                 order by r.total desc, r.name) from rows r),
    'champions', (select json_agg(json_build_object('name', m.name, 'total', wins.t)) from wins join m using (device) where wins.w = ws - 7))
  into result;
  return result;
end $$;
