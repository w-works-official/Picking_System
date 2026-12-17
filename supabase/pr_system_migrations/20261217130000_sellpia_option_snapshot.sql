-- 2026-12-17 자사코드 자리: 아침 셀피아 DB1·DB2(.xlsm)를 PC 가 올려 두고, V3 [⟳ 불러오기]가 PC·패드 모두 읽음
--  · 쓰기: PC 스크립트만 (토큰 — 해시만 DB 에 둠)
--  · 읽기: 누구나 (운영 허브 sellpia_stock_latest 와 같은 공개 수준)
create table if not exists public.sellpia_option_snapshot (
  sku text primary key,
  product text not null default '',
  option text not null default '',
  own_sku text not null default '',
  stock_raw numeric not null default 0,
  memo text,
  note text,
  src text not null default '',
  batch text not null,
  updated_at timestamptz not null default now()
);
alter table public.sellpia_option_snapshot enable row level security;

create table if not exists public.sellpia_snapshot_meta (
  id int primary key default 1 check (id = 1),
  token_hash text,
  batch text,
  files text,
  row_count int,
  started_at timestamptz,
  completed_at timestamptz
);
alter table public.sellpia_snapshot_meta enable row level security;
insert into public.sellpia_snapshot_meta (id) values (1) on conflict do nothing;

create or replace function public._sellpia_snapshot_ok(p_token text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select token_hash from sellpia_snapshot_meta where id = 1)
    = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex'), false);
$$;
revoke all on function public._sellpia_snapshot_ok(text) from public, anon, authenticated;

-- 조각 올리기 (2,000줄 안팎씩) — 같은 batch 로
create or replace function public.sellpia_snapshot_put(p_token text, p_batch text, p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not _sellpia_snapshot_ok(p_token) then raise exception 'not allowed'; end if;
  insert into sellpia_option_snapshot (sku, product, option, own_sku, stock_raw, memo, note, src, batch, updated_at)
  select r->>'sku', coalesce(r->>'product', ''), coalesce(r->>'option', ''), coalesce(r->>'own', ''),
         coalesce(nullif(r->>'stock', '')::numeric, 0), r->>'memo', r->>'note', coalesce(r->>'src', ''), p_batch, now()
  from jsonb_array_elements(p_rows) r
  where coalesce(r->>'sku', '') <> ''
  on conflict (sku) do update set product = excluded.product, option = excluded.option, own_sku = excluded.own_sku,
    stock_raw = excluded.stock_raw, memo = excluded.memo, note = excluded.note, src = excluded.src, batch = excluded.batch, updated_at = now();
  get diagnostics n = row_count;
  return n;
end $$;

-- 끝내기: 이번 batch 에 없는 줄(셀피아에서 사라진 옵션)은 지움 · 줄 수가 너무 적으면 거절(파일 깨짐 방지)
create or replace function public.sellpia_snapshot_finish(p_token text, p_batch text, p_files text, p_expected int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare got int; gone int;
begin
  if not _sellpia_snapshot_ok(p_token) then raise exception 'not allowed'; end if;
  select count(*) into got from sellpia_option_snapshot where batch = p_batch;
  if got < greatest(1000, coalesce(p_expected, 0)) then
    raise exception 'too few rows: % (expected %)', got, p_expected;
  end if;
  delete from sellpia_option_snapshot where batch <> p_batch;
  get diagnostics gone = row_count;
  update sellpia_snapshot_meta set batch = p_batch, files = p_files, row_count = got, completed_at = now() where id = 1;
  return jsonb_build_object('rows', got, 'removed', gone);
end $$;

-- 읽기
create or replace function public.sellpia_snapshot_info()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('batch', batch, 'files', files, 'rows', row_count, 'completed_at', completed_at)
  from sellpia_snapshot_meta where id = 1;
$$;

create or replace function public.sellpia_snapshot_page(p_after text default '', p_limit int default 1000)
returns table (sku text, product text, option text, own_sku text, stock_raw numeric, memo text, note text)
language sql stable security definer set search_path = public as $$
  select s.sku, s.product, s.option, s.own_sku, s.stock_raw, s.memo, s.note
  from sellpia_option_snapshot s
  where s.sku > coalesce(p_after, '')
  order by s.sku
  limit least(greatest(coalesce(p_limit, 1000), 1), 5000);
$$;

revoke all on function public.sellpia_snapshot_put(text, text, jsonb) from public;
revoke all on function public.sellpia_snapshot_finish(text, text, text, int) from public;
grant execute on function public.sellpia_snapshot_put(text, text, jsonb) to anon, authenticated;
grant execute on function public.sellpia_snapshot_finish(text, text, text, int) to anon, authenticated;
grant execute on function public.sellpia_snapshot_info() to anon, authenticated;
grant execute on function public.sellpia_snapshot_page(text, int) to anon, authenticated;
-- 토큰 해시는 SQL 편집기에서 따로 넣음 (이 파일에 두지 않음):
--   update public.sellpia_snapshot_meta set token_hash = '<sha256 hex>' where id = 1;
