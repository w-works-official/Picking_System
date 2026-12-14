-- 2026-12-14 주문제작: 피킹 완료 → 입고 완료 자동 연결 (사장님 요청)
--   · custom_received_at     입고 완료 시각 (피킹 완료한 날짜·시간)
--   · custom_received_source 'picking'(피킹 완료로 자동) / 'manual'(직접 입력)
--   · 기존 데이터는 바꾸지 않습니다 (빈 칸 2개 추가).
--   되돌리기: alter table public.order_item_operations drop column if exists custom_received_at, drop column if exists custom_received_source;

alter table public.order_item_operations
  add column if not exists custom_received_at timestamptz,
  add column if not exists custom_received_source text;

alter table public.order_item_operations
  drop constraint if exists order_item_operations_custom_received_source_check;
alter table public.order_item_operations
  add constraint order_item_operations_custom_received_source_check
  check (custom_received_source is null or custom_received_source in ('picking', 'manual'));

grant update (custom_received_at, custom_received_source)
  on table public.order_item_operations to anon, authenticated;
