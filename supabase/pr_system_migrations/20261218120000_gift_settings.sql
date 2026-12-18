-- 2026-12-18 사은품 표시 셋팅 (배송시스템 › 대시보드 「사은품 설정」) — 세트 목록을 jsonb 하나로 저장
--  · 읽기·저장 모두 피킹 로그인 세션 필요 (check_api_request 가 막음)
create table if not exists public.gift_settings (
  id int primary key default 1 check (id = 1),
  sets jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);
alter table public.gift_settings enable row level security;

create or replace function public.gift_settings_get()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('sets', sets, 'updated_at', updated_at, 'updated_by', updated_by) from gift_settings where id = 1), '{}'::jsonb);
$$;

create or replace function public.gift_settings_save(p_sets jsonb, p_by text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(p_sets) is distinct from 'array' or jsonb_array_length(p_sets) > 9 or length(p_sets::text) > 60000 then
    raise exception 'bad gift settings';
  end if;
  insert into gift_settings (id, sets, updated_at, updated_by) values (1, p_sets, now(), left(coalesce(p_by, ''), 40))
  on conflict (id) do update set sets = excluded.sets, updated_at = now(), updated_by = excluded.updated_by;
  return public.gift_settings_get();
end $$;

revoke all on function public.gift_settings_get() from public;
revoke all on function public.gift_settings_save(jsonb, text) from public;
grant execute on function public.gift_settings_get() to anon, authenticated;
grant execute on function public.gift_settings_save(jsonb, text) to anon, authenticated;
