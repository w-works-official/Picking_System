-- 2026-12-11 머리 「오늘 주문 N건 (14K M건)」 (사장님 요청)
--   · 오늘 주문 = 오늘 처음 주문 목록에 송장번호가 생긴 송장 수 (검품 리포트가 10분마다 적는 inspection_invoices_seen 의 처음 본 날)
--   · 14K = 그 송장 상품 중 상품명에 14K 가 있거나 자사코드가 GP 로 시작하는 것이 있는 송장
--   · 읽기만 함 (송장 기록 갱신 inspection_snapshot_invoices 는 검품 리포트와 같은 것)
--   되돌리기: drop function if exists public.today_order_summary();

create or replace function public.today_order_summary()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; out jsonb;
begin
  perform public.inspection_snapshot_invoices();
  with t as (
    select s.invoice_no from public.inspection_invoices_seen s
    where (s.first_seen_at at time zone 'Asia/Seoul')::date = d
  ), k14 as (
    select regexp_replace(coalesce(oi.inv_no, ''), '\D', '', 'g') as inv
      from public.order_items oi
     where coalesce(oi.p_name, '') ilike '%14k%' or coalesce(oi.p_code, '') ilike 'GP%'
    union
    select regexp_replace(coalesce(p.inv_no, ''), '\D', '', 'g')
      from public.picking p
     where coalesce(p.p_code, '') ilike 'GP%'
  )
  select jsonb_build_object(
    'day', d,
    'total', (select count(*) from t),
    'k14', (select count(*) from t where t.invoice_no in (select inv from k14)),
    'at', now()
  ) into out;
  return out;
end;
$$;

revoke all on function public.today_order_summary() from public;
grant execute on function public.today_order_summary() to anon, authenticated;
