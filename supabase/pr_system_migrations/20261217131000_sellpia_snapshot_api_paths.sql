-- 2026-12-17 셀피아 아침 DB 스냅샷 RPC 는 피킹 로그인 없이 통과 (쓰기는 함수 안 토큰 확인, 읽기는 운영 허브와 같은 공개 수준)
create or replace function picking_private.check_api_request()
returns void language plpgsql set search_path = ''
as $$
begin
  if current_setting('role', true) = 'service_role' then return; end if;
  if current_setting('request.method', true) = 'POST' and
    current_setting('request.path', true) in ('/rpc/picking_login_v1','/rpc/picking_check_session_v1','/rpc/picking_logout_v1',
      '/rpc/sellpia_snapshot_put','/rpc/sellpia_snapshot_finish','/rpc/sellpia_snapshot_info','/rpc/sellpia_snapshot_page') then return; end if;
  if not picking_private.has_valid_session() then
    raise exception using errcode = '42501', message = '유효한 피킹 로그인 세션이 필요합니다.';
  end if;
end;
$$;
