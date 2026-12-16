-- 2026-12-16 검품창 「오늘 피킹·검품 기록」 (사장님 요청)
--   송장 하나의 오늘 작업 기록을 처음 한 순서대로: [{team, staff, first_at, last_at, hits}]
--   예) 피킹: 채린 > 검품: 채린 > 검품: 성수   (이름을 안 고른 기기는 「컴퓨터3」 처럼 PC 번호)
--   읽기만 함. 되돌리기: drop function if exists public.work_invoice_trail(text);
create or replace function public.work_invoice_trail(p_invoice text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'team', l.team, 'staff', l.staff_name, 'first_at', l.first_at, 'last_at', l.last_at, 'hits', l.hits)
           order by l.first_at, l.id), '[]'::jsonb)
    from public.work_staff_log l
   where l.day = (now() at time zone 'Asia/Seoul')::date
     and l.invoice_no = regexp_replace(coalesce(p_invoice, ''), '\D', '', 'g');
$$;

revoke all on function public.work_invoice_trail(text) from public;
grant execute on function public.work_invoice_trail(text) to anon, authenticated;
