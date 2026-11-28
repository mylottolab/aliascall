-- 가림콜 번호: 무료 번호를 남에게 넘긴 뒤 무료 번호를 또 받을 수 있던 빈틈 막기 (2026-11-29)
--   부름은 '무료를 썼다' 를 따로 적어 두는데(burum_number_free_used), 가림은 번호 줄의 source='free' 로만 봐서
--   그 번호를 명의 이전하면(source='transfer' 로 바뀜) 무료를 안 쓴 것처럼 보였습니다.
--   고침: 무료로 받은 기록을 따로 남기고(ac_num_free_used), 무료 받기 두 함수가 그 기록도 봅니다.
--   유료 번호 사기는 원래부터 번호가 0개여도 됩니다(부름 같은 막힘 없음). 다시 돌려도 안전합니다.
create table if not exists public.ac_num_free_used (
  id         bigserial primary key,
  user_id    uuid not null,
  target     text not null,              -- 'person' | 'line'
  hotline_id uuid,
  number     text,
  at         timestamptz not null default now()
);
create unique index if not exists ac_num_free_used_person on public.ac_num_free_used(user_id) where target = 'person';
create unique index if not exists ac_num_free_used_line on public.ac_num_free_used(hotline_id) where target = 'line';
alter table public.ac_num_free_used enable row level security;
revoke all on public.ac_num_free_used from anon, authenticated;

-- 지금까지 무료로 받은 것 채워 넣기: ① 지금도 source='free' 인 번호 ② 넘겨준 일반 번호(일반 번호는 무료로만 생김)
insert into public.ac_num_free_used(user_id, target, hotline_id, number, at)
select owner_id, coalesce(target, 'line'), case when coalesce(target, 'line') = 'line' then hotline_id end, number, created_at
  from public.ac_line_numbers where source = 'free' and owner_id is not null
on conflict do nothing;
do $$
begin
  if to_regclass('public.ac_num_transfers') is not null then
    insert into public.ac_num_free_used(user_id, target, number, at)
    select t.seller, 'person', t.number, coalesce(t.done_at, t.created_at)
      from public.ac_num_transfers t join public.ac_line_numbers l on l.number = t.number
     where t.status = 'done' and l.grade = 'normal'
    on conflict do nothing;
  end if;
end $$;

do $$
declare d text; d2 text;
begin
  -- 사람 번호(1:1) 무료
  d := pg_get_functiondef('public.ac_num_take_free_person(text)'::regprocedure);
  if d not like '%ac_num_free_used%' then
    d2 := replace(d, 'and source = ''free'' and target = ''person'') then',
                     'and source = ''free'' and target = ''person'')
     or exists (select 1 from ac_num_free_used where user_id = auth.uid() and target = ''person'') then');
    d2 := replace(d2, 'return json_build_object(''ok'', true, ''number'', n);',
                      'insert into ac_num_free_used(user_id, target, number) values (auth.uid(), ''person'', n) on conflict do nothing;
  return json_build_object(''ok'', true, ''number'', n);');
    if d2 = d or d2 not like '%ac_num_free_used where%' or d2 not like '%insert into ac_num_free_used%' then raise exception 'take_free_person: 바꿀 곳을 못 찾음'; end if;
    execute d2;
  end if;
  -- 회선 번호 무료
  d := pg_get_functiondef('public.ac_num_take_free(uuid,text)'::regprocedure);
  if d not like '%ac_num_free_used%' then
    d2 := replace(d, 'where hotline_id = h.id and source = ''free'') then',
                     'where hotline_id = h.id and source = ''free'')
     or exists (select 1 from ac_num_free_used where hotline_id = h.id and target = ''line'') then');
    d2 := replace(d2, 'return json_build_object(''ok'', true, ''number'', n);',
                      'insert into ac_num_free_used(user_id, target, hotline_id, number) values (auth.uid(), ''line'', h.id, n) on conflict do nothing;
  return json_build_object(''ok'', true, ''number'', n);');
    if d2 = d or d2 not like '%ac_num_free_used where%' or d2 not like '%insert into ac_num_free_used%' then raise exception 'take_free: 바꿀 곳을 못 찾음'; end if;
    execute d2;
  end if;
end $$;

select 'ac free once ok' as result, (select count(*) from public.ac_num_free_used) as free_records,
       (select count(*) from pg_proc where proname in ('ac_num_take_free', 'ac_num_take_free_person')
          and pg_get_functiondef(oid) like '%ac_num_free_used%') as functions_changed;
