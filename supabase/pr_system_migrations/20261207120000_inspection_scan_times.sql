-- 2026-12-07 검품 인원 계산용 읽기 함수 (사장님 요청)
--   · 검품 화면 송장 조회 기록(inspection_lookups, 11/18부터)의 컴퓨터 번호 · 송장 · 시각만 돌려줌
--   · 읽기만 함 — 표·데이터는 바꾸지 않음
--   되돌리기: drop function if exists public.inspection_scan_times(integer);

create or replace function public.inspection_scan_times(p_days integer default 14)
returns table (pc_no integer, invoice_no text, at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select l.pc_no, l.invoice_no, l.created_at
  from public.inspection_lookups l
  where l.day >= ((now() at time zone 'Asia/Seoul')::date - greatest(1, least(coalesce(p_days, 14), 60)))
  order by l.created_at;
$$;

revoke all on function public.inspection_scan_times(integer) from public;
grant execute on function public.inspection_scan_times(integer) to anon, authenticated;
