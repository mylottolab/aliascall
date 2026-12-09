-- =====================================================================
-- 🛡 랜섬119 (ransom119.kr) — 상담 신청 · 긴급 신고 접수 (2026-12-08, 12-09 문의 유형 추가) — 가림 서버 SQL Editor 에서 Run
--   가림 서버(qmwaraittiurkynszjts). 여러 번 돌려도 안전합니다.
--   · 판매 사이트에서 업체가 신청 → sec_lead_submit (로그인 없이) → 접수번호
--   · 업체는 접수번호 + 연락처 끝 4자리로 진행 상황 조회 → sec_lead_status
--   · 위브앱 통합 관리 「🛡 보안 영업」 → admin_sec_list · admin_sec_update (관리자만)
--   · 감염 파일은 받지 않습니다(글 · 연락처만).
--   맨 아래 'sec leads ok' 가 나오면 끝.
-- =====================================================================

create sequence if not exists public.sec_lead_seq;

create table if not exists public.sec_leads (
  id          uuid primary key default gen_random_uuid(),
  no          text unique not null,                 -- 접수번호 S-261208-0001
  kind        text not null check (kind in ('consult', 'urgent')),   -- 무료 진단 · 도입 상담 / 감염 긴급 신고
  topic       text,                                 -- 문의 유형(보안 솔루션 도입 · 사업 · 파트너십 · 투자 · 관심 서비스)
  company     text not null,
  industry    text,
  name        text not null,
  title       text,
  phone       text not null,
  phone4      text not null,                        -- 조회용 끝 4자리
  email       text,
  pcs         text,                                 -- PC 수(구간)
  storage     text[] not null default '{}',         -- NAS · 파일서버 · 클라우드 …
  products    text[] not null default '{}',         -- nullscan · bytedock · unsure
  symptoms    text[] not null default '{}',         -- 긴급: 확장자 바뀜 · 협박문 · …
  found       text,                                 -- 긴급: 언제 알았나
  backup      text,                                 -- 긴급: 백업 상태
  message     text,
  contact_time text,                                -- 연락 받기 좋은 때
  source      text,                                 -- 어디서 알았나(유튜브 · 검색 · 소개 …)
  lang        text not null default 'ko',
  consent     boolean not null,
  status      text not null default 'new'
              check (status in ('new','called','diag','quote','work','done','hold','closed')),
  owner       text not null default 'weave' check (owner in ('weave','4chains','both')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.sec_leads add column if not exists topic text;
create index if not exists sec_leads_created on public.sec_leads (created_at desc);
create index if not exists sec_leads_status  on public.sec_leads (status);

create table if not exists public.sec_lead_logs (
  id        bigserial primary key,
  lead_id   uuid not null references public.sec_leads(id) on delete cascade,
  at        timestamptz not null default now(),
  who       text,                                   -- 관리자 이메일
  status    text,                                   -- 바뀐 단계(없으면 메모만)
  note      text,
  public    boolean not null default false          -- true 면 업체 진행 조회 화면에도 보임
);
create index if not exists sec_lead_logs_lead on public.sec_lead_logs (lead_id, at);

alter table public.sec_leads enable row level security;       -- 앱에서 직접 읽고 쓰지 않음(함수로만)
alter table public.sec_lead_logs enable row level security;
grant all on table public.sec_leads, public.sec_lead_logs to service_role;
grant usage, select on sequence public.sec_lead_seq, public.sec_lead_logs_id_seq to service_role;

-- 1) 신청 (로그인 없이) -------------------------------------------------
create or replace function public.sec_lead_submit(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_kind text := p->>'kind'; v_phone text := regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g');
        v_no text; v_id uuid;
begin
  if v_kind not in ('consult', 'urgent') then return jsonb_build_object('ok', false, 'error', 'kind'); end if;
  if char_length(btrim(coalesce(p->>'company', ''))) < 1 then return jsonb_build_object('ok', false, 'error', 'company'); end if;
  if char_length(btrim(coalesce(p->>'name', ''))) < 1 then return jsonb_build_object('ok', false, 'error', 'name'); end if;
  if char_length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 8 then return jsonb_build_object('ok', false, 'error', 'phone'); end if;
  if coalesce((p->>'consent')::boolean, false) is not true then return jsonb_build_object('ok', false, 'error', 'consent'); end if;
  -- 너무 잦은 접수 막기: 같은 번호 10분에 3건 · 전체 10분에 60건
  if (select count(*) from sec_leads where phone = v_phone and created_at > now() - interval '10 minutes') >= 3
     or (select count(*) from sec_leads where created_at > now() - interval '10 minutes') >= 60 then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  v_no := 'S-' || to_char(now() at time zone 'Asia/Seoul', 'YYMMDD') || '-' || lpad((nextval('sec_lead_seq') % 10000)::text, 4, '0');
  insert into sec_leads (no, kind, topic, company, industry, name, title, phone, phone4, email, pcs, storage, products, symptoms,
                         found, backup, message, contact_time, source, lang, consent)
  values (v_no, v_kind, left(nullif(btrim(p->>'topic'), ''), 60),
          left(btrim(p->>'company'), 80), left(nullif(btrim(p->>'industry'), ''), 40),
          left(btrim(p->>'name'), 40), left(nullif(btrim(p->>'title'), ''), 40),
          left(v_phone, 20), right(regexp_replace(v_phone, '[^0-9]', '', 'g'), 4),
          left(nullif(btrim(p->>'email'), ''), 120), left(nullif(p->>'pcs', ''), 20),
          coalesce(array(select left(x, 30) from jsonb_array_elements_text(coalesce(p->'storage', '[]')) x limit 8), '{}'),
          coalesce(array(select left(x, 30) from jsonb_array_elements_text(coalesce(p->'products', '[]')) x limit 4), '{}'),
          coalesce(array(select left(x, 40) from jsonb_array_elements_text(coalesce(p->'symptoms', '[]')) x limit 10), '{}'),
          left(nullif(p->>'found', ''), 40), left(nullif(p->>'backup', ''), 40),
          left(nullif(btrim(p->>'message'), ''), 3000), left(nullif(p->>'contact_time', ''), 40),
          left(nullif(p->>'source', ''), 40), case when p->>'lang' = 'en' then 'en' else 'ko' end, true)
  returning id into v_id;
  insert into sec_lead_logs (lead_id, status, note, public)
  values (v_id, 'new', case when v_kind = 'urgent' then '긴급 신고가 접수되었습니다. 담당자가 곧 전화드립니다.' else '신청이 접수되었습니다. 담당자가 연락드립니다.' end, true);
  return jsonb_build_object('ok', true, 'no', v_no);
end $$;

-- 2) 진행 조회 (접수번호 + 연락처 끝 4자리) -----------------------------
create or replace function public.sec_lead_status(p_no text, p_phone4 text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r sec_leads;
begin
  select * into r from sec_leads where no = upper(btrim(p_no)) and phone4 = right(regexp_replace(coalesce(p_phone4, ''), '[^0-9]', '', 'g'), 4);
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'no', r.no, 'kind', r.kind, 'company', r.company, 'status', r.status,
    'created_at', r.created_at, 'updated_at', r.updated_at,
    'logs', coalesce((select jsonb_agg(jsonb_build_object('at', l.at, 'status', l.status, 'note', l.note) order by l.at)
                        from sec_lead_logs l where l.lead_id = r.id and l.public), '[]'));
end $$;

-- 3) 관리자: 목록 · 단계 · 담당 · 메모 --------------------------------
create or replace function public.admin_sec_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(public.is_global_admin(), false) then raise exception 'not_admin'; end if;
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
  if not coalesce(public.is_global_admin(), false) then raise exception 'not_admin'; end if;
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

revoke all on function public.sec_lead_submit(jsonb), public.sec_lead_status(text, text),
                       public.admin_sec_list(), public.admin_sec_update(uuid, text, text, text, boolean) from public;
grant execute on function public.sec_lead_submit(jsonb), public.sec_lead_status(text, text) to anon, authenticated;
grant execute on function public.admin_sec_list(), public.admin_sec_update(uuid, text, text, text, boolean) to authenticated;

select 'sec leads ok' as result, (select count(*) from public.sec_leads) as leads;
