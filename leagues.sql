-- ============================================================
-- 6. Private leagues (added 30 Nov 2026)
--    A league adds up each member's daily totals from Monday to Sunday.
--    When a week ends, the top total is crowned champion. Nothing is stored
--    per week: it's all worked out from the scores table when someone looks.
--    Weeks start on Monday. Day 0 = Thursday 1 Jan 2026, so Monday of day d's week is d - ((d + 3) % 7).
create table if not exists public.leagues (
  id         bigint generated always as identity primary key,
  code       text        not null unique,
  name       text        not null,
  owner      uuid        not null,
  start_week integer     not null,
  created_at timestamptz not null default now()
);
create table if not exists public.league_members (
  league_id bigint      not null references public.leagues(id) on delete cascade,
  device    uuid        not null,
  name      text        not null,
  joined_at timestamptz not null default now(),
  primary key (league_id, device)
);
create index if not exists league_members_device_idx on public.league_members (device);
alter table public.leagues enable row level security;
alter table public.league_members enable row level security;

create or replace function public.d7_clean(p text, maxlen integer, fallback text)
returns text language sql immutable set search_path = public as $$
  select left(coalesce(nullif(btrim(regexp_replace(coalesce(p, ''), '[[:cntrl:]<>]', '', 'g')), ''), fallback), maxlen)
$$;

create or replace function public.d7_check_day(p_day integer)
returns void language plpgsql set search_path = public as $$
begin
  if p_day is null or abs(p_day - (current_date - date '2026-01-01')) > 1 then raise exception 'wrong day'; end if;
end $$;

-- Create a league. Returns its 6-character invite code.
create or replace function public.league_create(p_device uuid, p_league text, p_name text, p_day integer)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_code text; v_id bigint; tries integer := 0;
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  perform d7_check_day(p_day);
  if p_device is null then raise exception 'no device'; end if;
  if (select count(*) from leagues where owner = p_device) >= 10 then raise exception 'too many leagues created'; end if;
  if (select count(*) from league_members where device = p_device) >= 20 then raise exception 'too many leagues joined'; end if;
  loop
    v_code := '';
    for i in 1..6 loop v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
    exit when not exists (select 1 from leagues where code = v_code);
    tries := tries + 1; if tries > 20 then raise exception 'could not make a code'; end if;
  end loop;
  insert into leagues (code, name, owner, start_week)
  values (v_code, d7_clean(p_league, 30, 'My league'), p_device, p_day - ((p_day + 3) % 7))
  returning id into v_id;
  insert into league_members (league_id, device, name) values (v_id, p_device, d7_clean(p_name, 20, 'Player'));
  return json_build_object('code', v_code);
end $$;

-- Look up a league by code before joining: name and member count only.
create or replace function public.league_peek(p_code text)
returns json language sql security definer set search_path = public as $$
  select json_build_object('name', l.name, 'code', l.code,
         'members', (select count(*) from league_members m where m.league_id = l.id))
  from leagues l where l.code = upper(btrim(p_code))
$$;

-- Join (or, if already a member, just update your name).
create or replace function public.league_join(p_code text, p_device uuid, p_name text)
returns json language plpgsql security definer set search_path = public as $$
declare l leagues;
begin
  select * into l from leagues where code = upper(btrim(p_code));
  if not found then raise exception 'no such league'; end if;
  if exists (select 1 from league_members where league_id = l.id and device = p_device) then
    update league_members set name = d7_clean(p_name, 20, 'Player') where league_id = l.id and device = p_device;
  else
    if (select count(*) from league_members where league_id = l.id) >= 50 then raise exception 'league full'; end if;
    if (select count(*) from league_members where device = p_device) >= 20 then raise exception 'too many leagues joined'; end if;
    insert into league_members (league_id, device, name) values (l.id, p_device, d7_clean(p_name, 20, 'Player'));
  end if;
  return json_build_object('code', l.code);
end $$;

-- Leave a league. An empty league is deleted.
create or replace function public.league_leave(p_code text, p_device uuid)
returns void language plpgsql security definer set search_path = public as $$
declare l leagues;
begin
  select * into l from leagues where code = upper(btrim(p_code));
  if not found then return; end if;
  delete from league_members where league_id = l.id and device = p_device;
  if not exists (select 1 from league_members where league_id = l.id) then delete from leagues where id = l.id; end if;
end $$;

-- The leagues this device is in, with this week's total.
create or replace function public.my_leagues(p_device uuid, p_day integer)
returns json language plpgsql security definer set search_path = public as $$
declare ws integer;
begin
  perform d7_check_day(p_day);
  ws := p_day - ((p_day + 3) % 7);
  return coalesce((
    select json_agg(json_build_object('code', l.code, 'name', l.name,
      'members', (select count(*) from league_members x where x.league_id = l.id),
      'my_total', coalesce((select sum(s.total) from scores s where s.device = p_device and s.day between ws and ws + 6), 0))
      order by m.joined_at)
    from league_members m join leagues l on l.id = m.league_id where m.device = p_device), '[]'::json);
end $$;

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

-- Change your name in all your leagues at once.
create or replace function public.league_rename(p_device uuid, p_name text)
returns void language sql security definer set search_path = public as $$
  update league_members set name = d7_clean(p_name, 20, 'Player') where device = p_device
$$;

revoke all on function public.league_rename(uuid, text) from public;
grant execute on function public.league_rename(uuid, text) to anon, authenticated;
revoke all on function public.league_create(uuid, text, text, integer) from public;
revoke all on function public.league_peek(text) from public;
revoke all on function public.league_join(text, uuid, text) from public;
revoke all on function public.league_leave(text, uuid) from public;
revoke all on function public.my_leagues(uuid, integer) from public;
revoke all on function public.league_view(text, uuid, integer) from public;
grant execute on function public.league_create(uuid, text, text, integer) to anon, authenticated;
grant execute on function public.league_peek(text) to anon, authenticated;
grant execute on function public.league_join(text, uuid, text) to anon, authenticated;
grant execute on function public.league_leave(text, uuid) to anon, authenticated;
grant execute on function public.my_leagues(uuid, integer) to anon, authenticated;
grant execute on function public.league_view(text, uuid, integer) to anon, authenticated;
