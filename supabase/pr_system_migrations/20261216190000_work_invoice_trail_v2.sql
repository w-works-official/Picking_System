-- 2026-12-16 v2: 피킹 기록이 검품과 다른 송장번호로 남는 주문이 있어(같은 주문번호) 주문번호로도 묶음
--   → 「피킹: 채린 > 검품: 희진 > 검품: 성수」 오늘 거친 사람 모두
--   되돌리기: 20261216180000_work_invoice_trail.sql 다시 실행 (이 함수는 drop)
drop function if exists public.work_invoice_trail(text);
create or replace function public.work_invoice_trail(p_invoice text, p_order_group text default '')
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with d as (select (now() at time zone 'Asia/Seoul')::date as day,
                    regexp_replace(coalesce(p_invoice, ''), '\D', '', 'g') as inv,
                    btrim(coalesce(p_order_group, '')) as og),
  groups as (
    select og from d where og <> ''
    union
    select l.order_group_no from public.work_staff_log l, d
     where l.day = d.day and l.invoice_no = d.inv and l.order_group_no <> ''
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'team', l.team, 'staff', l.staff_name, 'first_at', l.first_at, 'last_at', l.last_at, 'hits', l.hits)
           order by l.first_at, l.id), '[]'::jsonb)
    from public.work_staff_log l, d
   where l.day = d.day
     and ((d.inv <> '' and l.invoice_no = d.inv) or l.order_group_no in (select og from groups));
$$;

revoke all on function public.work_invoice_trail(text, text) from public;
grant execute on function public.work_invoice_trail(text, text) to anon, authenticated;
