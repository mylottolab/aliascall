-- 🛡 2026-12-09 랜섬119 보안 영업 — 맡길 팀(담당자)용 따로 된 관리 화면
--  · 가림 서버(Supabase)에서 한 번 실행합니다. weave_sec_leads.sql 을 먼저 실행한 뒤에 실행하세요.
--  · 팀원은 ransom119.kr/staff/ 에서 로그인하고, 보안 영업 신청만 봅니다. (통합 관리자의 다른 앱 · 회원 · 매출은 못 봅니다)
--  · 팀원 등록 · 해제는 통합 관리자 「🔐 보안 영업」 탭 아래 「팀원 관리」에서 합니다. (전체 관리자만)
--  · 여러 번 실행해도 됩니다.

create table if not exists public.sec_staff (
  email      text primary key,
  name       text,
  active     boolean not null default true,
  added_by   text,
  added_at   timestamptz not null default now()
);
alter table public.sec_staff enable row level security;   -- 화면에서 바로 읽지 못하게(함수로만)
grant all on table public.sec_staff to service_role;

-- 지금 로그인한 사람이 보안 영업 화면을 쓸 수 있는지: 전체 관리자 또는 등록된 팀원
create or replace function public.is_sec_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.is_global_admin(), false)
      or exists (select 1 from public.sec_staff s
                  where s.active and lower(s.email) = lower(coalesce((select u.email from auth.users u where u.id = auth.uid()), '')));
$$;

-- 목록 · 단계 저장: 전체 관리자 + 팀원
create or replace function public.admin_sec_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_sec_staff() then raise exception 'not_admin'; end if;
  return jsonb_build_object(
    'leads', coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object('logs',
        coalesce((select jsonb_agg(jsonb_build_object('at', l.at, 'who', l.who, 'status', l.status, 'note', l.note, 'public', l.public) order by l.at)
                    from sec_lead_logs l where l.lead_id = s.id), '[]')) order by (s.kind = 'urgent' and s.status not in ('done','closed')) desc, s.created_at desc)
      from sec_leads s), '[]'));
end $$;

create or replace function public.admin_sec_update(p_id uuid, p_status text default null, p_owner text default null, p_note text default null, p_public boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r sec_leads; v_who text;
begin
  if not public.is_sec_staff() then raise exception 'not_admin'; end if;
  select * into r from sec_leads where id = p_id for update;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if p_status is not null and p_status not in ('new','called','diag','quote','work','done','hold','closed') then return jsonb_build_object('ok', false, 'error', 'status'); end if;
  if p_owner is not null and p_owner not in ('weave','4chains','both') then return jsonb_build_object('ok', false, 'error', 'owner'); end if;
  select email into v_who from auth.users where id = auth.uid();
  update sec_leads set status = coalesce(p_status, status), owner = coalesce(p_owner, owner), updated_at = now() where id = p_id;
  if p_status is not null and p_status is distinct from r.status or nullif(btrim(coalesce(p_note, '')), '') is not null then
    insert into sec_lead_logs (lead_id, who, status, note, public)
    values (p_id, v_who, case when p_status is distinct from r.status then p_status end, nullif(left(btrim(coalesce(p_note, '')), 2000), ''), coalesce(p_public, false));
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- 팀원 관리: 전체 관리자만
create or replace function public.admin_sec_staff_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_global_admin(), false) then raise exception 'not_admin'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('email', s.email, 'name', s.name, 'active', s.active, 'added_at', s.added_at,
           'joined', exists (select 1 from auth.users u where lower(u.email) = lower(s.email))) order by s.added_at)
         from sec_staff s), '[]');
end $$;

create or replace function public.admin_sec_staff_set(p_email text, p_name text default null, p_active boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_email text := lower(btrim(coalesce(p_email, ''))); v_who text;
begin
  if not coalesce(public.is_global_admin(), false) then raise exception 'not_admin'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return jsonb_build_object('ok', false, 'error', 'email'); end if;
  select email into v_who from auth.users where id = auth.uid();
  insert into sec_staff (email, name, active, added_by) values (v_email, nullif(left(btrim(coalesce(p_name, '')), 40), ''), coalesce(p_active, true), v_who)
  on conflict (email) do update set name = coalesce(nullif(left(btrim(coalesce(p_name, '')), 40), ''), sec_staff.name), active = coalesce(p_active, true);
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.is_sec_staff(), public.admin_sec_list(), public.admin_sec_update(uuid, text, text, text, boolean),
                       public.admin_sec_staff_list(), public.admin_sec_staff_set(text, text, boolean) from public;
grant execute on function public.is_sec_staff(), public.admin_sec_list(), public.admin_sec_update(uuid, text, text, text, boolean),
                          public.admin_sec_staff_list(), public.admin_sec_staff_set(text, text, boolean) to authenticated;

select 'sec staff ok' as result, (select count(*) from public.sec_staff) as staff;
