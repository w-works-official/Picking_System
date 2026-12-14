-- 2026-12-14 머리 「오늘 주문 N건 (14K M건)」 집계 기준 변경 (사장님 확인)
--   · 이전: 주문 목록(order_items)에 송장번호가 적힌 송장 중 오늘 처음 본 것 → 송장번호가 대부분 피킹 목록(picking)에만 있어 37건만 잡힘
--   · 지금: 오늘 접수(receipt_date = 오늘, 한국 시각) 주문의 송장 수 (송장번호는 picking.inv_no)
--   · 14K = 그 송장 중 상품명에 14K 가 있거나 상품코드가 GP 로 시작하는 상품이 있는 송장
--   · 읽기만 함. 되돌리기: 20261211150000_today_order_summary.sql 다시 실행
create or replace function public.today_order_summary()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; out jsonb;
begin
  with o as (
    select oi.ord_no, oi.p_name, oi.p_code from public.order_items oi where oi.receipt_date = d
  ), inv as (
    select distinct regexp_replace(p.inv_no, '\D', '', 'g') as inv, p.ord_no, p.p_code
      from public.picking p
     where coalesce(p.inv_no, '') <> '' and p.ord_no in (select ord_no from o)
  ), k14 as (
    select inv.inv from inv
     where coalesce(inv.p_code, '') ilike 'GP%'
        or exists (select 1 from o where o.ord_no = inv.ord_no and (coalesce(o.p_name, '') ilike '%14k%' or coalesce(o.p_code, '') ilike 'GP%'))
  )
  select jsonb_build_object(
    'day', d,
    'total', (select count(distinct inv) from inv where inv <> ''),
    'k14', (select count(distinct inv) from k14 where inv <> ''),
    'at', now()
  ) into out;
  return out;
end;
$$;

revoke all on function public.today_order_summary() from public;
grant execute on function public.today_order_summary() to anon, authenticated;
