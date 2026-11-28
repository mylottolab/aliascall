-- 통역: 출입증 함수(interp-token)가 통역을 열지 못하던 것 고침 (2026-11-29)
--   원인: 서버 전용 함수의 실행 권한을 막으면서 서버 열쇠(service_role)에도 따로 주지 않았습니다.
--   부름 서버 · 가림콜 서버 둘 다 Run 해 주세요. 다시 돌려도 안전합니다.
grant execute on function public.interp_open(uuid, text, text, text) to service_role;
grant execute on function public._interp_charge(uuid, boolean, text) to service_role;
grant execute on function public.interp_credit(uuid, int, text, text, text) to service_role;
grant execute on function public.interp_sweep() to service_role;
grant select, insert, update on public.interp_wallet, public.interp_ledger, public.interp_sessions to service_role;
grant usage, select on all sequences in schema public to service_role;
select 'interp grant ok' as result,
       has_function_privilege('service_role', 'public.interp_open(uuid,text,text,text)', 'execute') as open_ok,
       has_function_privilege('service_role', 'public.interp_credit(uuid,integer,text,text,text)', 'execute') as credit_ok;
