-- 2026-12-11 피킹·검품 사용자 등록 · 작업 기록 · 관리자 (사장님 요청)
--   · 업무 관리 › 사용자 등록: 피킹팀/검품팀 이름 등록·삭제 (삭제는 표시만 — 지난 기록은 남음)
--   · 피킹·검품 화면: 작업 전에 이름 선택 → 처리한 송장마다 (이름 · 시각 · 송장 · 그때의 상품 목록) 기록
--       같은 날 · 같은 팀 · 같은 이름 · 같은 송장은 1줄 (처음 시각 · 마지막 시각 · 횟수)
--   · 업무 관리 › 관리자: 비밀번호가 맞을 때만 기록을 돌려줌 (비밀번호는 암호화해 저장 · 서버에서 확인)
--   주문 · 피킹 데이터는 읽기만 함. 새 표 3개와 함수만 추가
--   되돌리기: 맨 끝 주석의 drop 문

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.work_staff (
  id bigserial primary key,
  team text not null check (team in ('picking', 'inspection')),
  name text not null,
  created_at timestamptz not null default now(),
  removed_at timestamptz
);
create unique index if not exists work_staff_active_uq on public.work_staff (team, name) where removed_at is null;

create table if not exists public.work_staff_log (
  id bigserial primary key,
  day date not null,
  team text not null,
  staff_name text not null,
  invoice_no text not null,
  order_group_no text not null default '',
  device text not null default '',
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  hits integer not null default 1,
  items jsonb not null default '[]'::jsonb,
  unique (day, team, staff_name, invoice_no)
);
create index if not exists work_staff_log_day_idx on public.work_staff_log (day);

create table if not exists public.work_admin (
  id integer primary key default 1 check (id = 1),
  pw_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.work_staff enable row level security;
alter table public.work_staff_log enable row level security;
alter table public.work_admin enable row level security;
-- 표는 함수로만 다룸 (직접 읽기·쓰기 권한 없음)

-- 등록된 이름 (삭제 안 된 것)
create or replace function public.work_staff_list()
returns table (id bigint, team text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.team, s.name from public.work_staff s where s.removed_at is null order by s.team, s.name;
$$;

-- 이름 등록 (같은 팀에 같은 이름이 있으면 그 번호)
create or replace function public.work_staff_add(p_team text, p_staff text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare n text := left(btrim(coalesce(p_staff, '')), 20); v bigint;
begin
  if p_team not in ('picking', 'inspection') then raise exception '팀을 골라 주세요'; end if;
  if n = '' then raise exception '이름을 넣어 주세요'; end if;
  select s.id into v from public.work_staff s where s.team = p_team and s.name = n and s.removed_at is null;
  if v is not null then return v; end if;
  insert into public.work_staff (team, name) values (p_team, n) returning id into v;
  return v;
end;
$$;

-- 이름 삭제 (표시만 · 지난 기록은 남음)
create or replace function public.work_staff_remove(p_id bigint)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.work_staff set removed_at = now() where id = p_id and removed_at is null;
$$;

-- 처리한 송장 기록 (같은 날 · 팀 · 이름 · 송장은 1줄 — 마지막 시각 · 횟수만 갱신). 상품 목록은 그때 주문에서 읽어 둠
create or replace function public.work_staff_log(p_team text, p_staff text, p_invoice text, p_order_group text default '', p_device text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv text := regexp_replace(coalesce(p_invoice, ''), '\D', '', 'g');
  nm text := left(btrim(coalesce(p_staff, '')), 20);
  its jsonb;
begin
  if p_team not in ('picking', 'inspection') or length(inv) < 8 then return; end if;
  if nm = '' then nm := '(미선택)'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'code', coalesce(nullif(oi.p_code, ''), oi.prod_code, ''),
           'name', coalesce(oi.p_name, ''),
           'option', coalesce(oi.p_option, ''),
           'qty', oi.qty) order by oi.item_no), '[]'::jsonb)
    into its
    from public.order_items oi
   where regexp_replace(coalesce(oi.inv_no, ''), '\D', '', 'g') = inv;
  insert into public.work_staff_log as l (day, team, staff_name, invoice_no, order_group_no, device, items)
  values ((now() at time zone 'Asia/Seoul')::date, p_team, nm, inv, left(coalesce(p_order_group, ''), 40), left(coalesce(p_device, ''), 40), its)
  on conflict (day, team, staff_name, invoice_no) do update
    set last_at = now(), hits = l.hits + 1,
        items = case when excluded.items <> '[]'::jsonb then excluded.items else l.items end;
end;
$$;

-- 관리자 비밀번호가 정해졌는지
create or replace function public.work_admin_ready()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.work_admin);
$$;

-- 관리자 비밀번호 정하기 / 바꾸기 (처음엔 p_old 없이, 그 뒤엔 지금 비밀번호가 맞아야)
create or replace function public.work_admin_set(p_old text, p_new text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare h text;
begin
  if length(coalesce(p_new, '')) < 4 then raise exception '비밀번호는 4자 이상'; end if;
  select a.pw_hash into h from public.work_admin a where a.id = 1;
  if h is not null and extensions.crypt(coalesce(p_old, ''), h) <> h then
    perform pg_sleep(1);
    raise exception '비밀번호가 맞지 않습니다';
  end if;
  insert into public.work_admin (id, pw_hash) values (1, extensions.crypt(p_new, extensions.gen_salt('bf')))
  on conflict (id) do update set pw_hash = excluded.pw_hash, updated_at = now();
  return true;
end;
$$;

-- 관리자 기록 보기 (비밀번호가 맞을 때만 · 최대 93일)
create or replace function public.work_admin_logs(p_pw text, p_from date, p_to date)
returns table (day date, team text, staff_name text, invoice_no text, order_group_no text, device text, first_at timestamptz, last_at timestamptz, hits integer, items jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare h text;
begin
  select a.pw_hash into h from public.work_admin a where a.id = 1;
  if h is null or extensions.crypt(coalesce(p_pw, ''), h) <> h then
    perform pg_sleep(1);
    raise exception '비밀번호가 맞지 않습니다';
  end if;
  if p_to < p_from or p_to - p_from > 93 then raise exception '기간은 93일까지'; end if;
  return query
    select l.day, l.team, l.staff_name, l.invoice_no, l.order_group_no, l.device, l.first_at, l.last_at, l.hits, l.items
      from public.work_staff_log l
     where l.day between p_from and p_to
     order by l.first_at;
end;
$$;

revoke all on function public.work_staff_list() from public;
revoke all on function public.work_staff_add(text, text) from public;
revoke all on function public.work_staff_remove(bigint) from public;
revoke all on function public.work_staff_log(text, text, text, text, text) from public;
revoke all on function public.work_admin_ready() from public;
revoke all on function public.work_admin_set(text, text) from public;
revoke all on function public.work_admin_logs(text, date, date) from public;
grant execute on function public.work_staff_list() to anon, authenticated;
grant execute on function public.work_staff_add(text, text) to anon, authenticated;
grant execute on function public.work_staff_remove(bigint) to anon, authenticated;
grant execute on function public.work_staff_log(text, text, text, text, text) to anon, authenticated;
grant execute on function public.work_admin_ready() to anon, authenticated;
grant execute on function public.work_admin_set(text, text) to anon, authenticated;
grant execute on function public.work_admin_logs(text, date, date) to anon, authenticated;

-- 되돌리기:
-- drop function if exists public.work_admin_logs(text, date, date);
-- drop function if exists public.work_admin_set(text, text);
-- drop function if exists public.work_admin_ready();
-- drop function if exists public.work_staff_log(text, text, text, text, text);
-- drop function if exists public.work_staff_remove(bigint);
-- drop function if exists public.work_staff_add(text, text);
-- drop function if exists public.work_staff_list();
-- drop table if exists public.work_admin;
-- drop table if exists public.work_staff_log;
-- drop table if exists public.work_staff;
