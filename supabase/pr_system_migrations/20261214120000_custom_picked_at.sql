-- 2026-12-14 주문제작: (미송)피킹 완료 시각 기록 (사장님 요청)
--   · custom_picked_at     피킹 완료한 날짜·시간 → 주문제작 카드 초록색 + 「피킹완료 (12/14 13:05)」
--   · custom_picked_source 'picking'(피킹 완료) / 'shortage'(미송피킹 완료)
--   · 입고 완료는 지금처럼 사람이 누릅니다. 기존 데이터는 바꾸지 않습니다 (빈 칸 2개 추가).
--   되돌리기: alter table public.order_item_operations drop column if exists custom_picked_at, drop column if exists custom_picked_source;

alter table public.order_item_operations
  add column if not exists custom_picked_at timestamptz,
  add column if not exists custom_picked_source text;

alter table public.order_item_operations
  drop constraint if exists order_item_operations_custom_picked_source_check;
alter table public.order_item_operations
  add constraint order_item_operations_custom_picked_source_check
  check (custom_picked_source is null or custom_picked_source in ('picking', 'shortage'));

grant update (custom_picked_at, custom_picked_source)
  on table public.order_item_operations to anon, authenticated;
