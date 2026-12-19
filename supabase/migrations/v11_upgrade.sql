-- ============================================================================
-- مرصد القدرات والتحصيلي — ثانوية الأمير عبدالمجيد الأولى
-- Non-Destructive Upgrade Migration: v10 -> v11
-- Safe to run multiple times (idempotent). Does NOT drop existing data.
-- ============================================================================

-- 1) Add class_section to visits & leaderboard
alter table if exists public.observatory_visits
  add column if not exists class_section text default '';

alter table if exists public.speed_leaderboard
  add column if not exists class_section text default '';

-- 2) Add optional SHA-256 PIN hash to student_checklists (prevents name collisions)
alter table if exists public.student_checklists
  add column if not exists pin_hash text default null;

alter table if exists public.student_checklists
  add column if not exists class_section text default '';

-- 3) Add wrong_reasons & diagram_id & standard_time_sec to custom_questions
alter table if exists public.custom_questions
  add column if not exists wrong_reasons jsonb default '[]'::jsonb,
  add column if not exists diagram_id text default null,
  add column if not exists standard_time_sec integer default 60;

-- 4) Create Spaced Repetition (Leitner Deck) table
create table if not exists public.leitner_reviews (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  question_id text not null,
  trap_name text default '',
  skill text default '',
  prompt text not null,
  box integer not null default 1 check (box between 1 and 3), -- 1->1d, 2->3d, 3->7d
  next_review_at timestamptz not null default (now() + interval '1 day'),
  review_count integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (student_code, question_id)
);
alter table public.leitner_reviews enable row level security;

-- 5) Create Student Badges & XP table
create table if not exists public.student_badges (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  badge_id text not null,
  badge_title text not null,
  xp_awarded integer not null default 0,
  earned_at timestamptz not null default now(),
  unique (student_code, badge_id)
);
alter table public.student_badges enable row level security;

-- 6) Temporary Parent/Counselor Shared Report Tokens (read-only single summary)
create table if not exists public.shared_reports (
  token text primary key,
  student_name text not null,
  grade text not null,
  class_section text default '',
  score_num integer not null default 0,
  skill_breakdown jsonb not null default '{}'::jsonb,
  seven_day_plan jsonb not null default '[]'::jsonb,
  traps jsonb not null default '[]'::jsonb,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);
alter table public.shared_reports enable row level security;

-- RLS policies: no open public reads of student tables; access via RPC
drop policy if exists "admin_read_leitner" on public.leitner_reviews;
create policy "admin_read_leitner" on public.leitner_reviews
  for select to authenticated using (true);

drop policy if exists "admin_read_badges" on public.student_badges;
create policy "admin_read_badges" on public.student_badges
  for select to authenticated using (true);

-- 7) Upgrade record_visit RPC to accept p_class_section
create or replace function public.record_visit(
  p_name text,
  p_code text,
  p_grade text,
  p_service text,
  p_score_num integer default null,
  p_score_label text default '',
  p_traps text default '',
  p_is_demo boolean default false,
  p_class_section text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.observatory_visits (
    student_name, student_code, grade, class_section, service,
    score_num, score_label, traps, is_demo
  ) values (
    left(coalesce(trim(p_name), 'زائر'), 80),
    left(coalesce(trim(p_code), ''), 64),
    left(coalesce(trim(p_grade), ''), 32),
    left(coalesce(trim(p_class_section), ''), 16),
    left(coalesce(trim(p_service), 'زيارة'), 60),
    case when p_score_num is null then null else greatest(0, least(100, p_score_num)) end,
    left(coalesce(p_score_label, ''), 60),
    left(coalesce(p_traps, ''), 400),
    coalesce(p_is_demo, false)
  );
end;
$$;

grant execute on function public.record_visit(text,text,text,text,integer,text,text,boolean,text) to anon, authenticated;

-- 8) PIN-protected checklist RPCs
create or replace function public.get_student_checklist(p_code text, p_pin_hash text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.student_checklists%rowtype;
begin
  select * into v_row from public.student_checklists where student_code = trim(p_code);
  if not found then
    return jsonb_build_object('ok', true, 'checked_ids', '[]'::jsonb, 'requires_pin', false);
  end if;
  if v_row.pin_hash is not null and v_row.pin_hash <> '' then
    if p_pin_hash is null or v_row.pin_hash <> p_pin_hash then
      return jsonb_build_object('ok', false, 'requires_pin', true, 'error', 'PIN_REQUIRED');
    end if;
  end if;
  return jsonb_build_object('ok', true, 'checked_ids', coalesce(v_row.checked_ids, '[]'::jsonb), 'requires_pin', (v_row.pin_hash is not null and v_row.pin_hash <> ''));
end;
$$;

create or replace function public.upsert_student_checklist(
  p_code text,
  p_checked jsonb,
  p_pin_hash text default null,
  p_class_section text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing text;
begin
  select pin_hash into v_existing from public.student_checklists where student_code = trim(p_code);
  if v_existing is not null and v_existing <> '' and (p_pin_hash is null or v_existing <> p_pin_hash) then
    return jsonb_build_object('ok', false, 'error', 'PIN_MISMATCH');
  end if;

  insert into public.student_checklists (student_code, checked_ids, pin_hash, class_section, updated_at)
  values (trim(p_code), coalesce(p_checked, '[]'::jsonb), nullif(trim(coalesce(p_pin_hash,'')), ''), left(coalesce(p_class_section,''), 16), now())
  on conflict (student_code) do update set
    checked_ids = excluded.checked_ids,
    pin_hash = coalesce(public.student_checklists.pin_hash, excluded.pin_hash),
    class_section = case when excluded.class_section <> '' then excluded.class_section else public.student_checklists.class_section end,
    updated_at = now();

  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.get_student_checklist(text,text) to anon, authenticated;
grant execute on function public.upsert_student_checklist(text,jsonb,text,text) to anon, authenticated;

-- 9) Shared temporary report RPCs
create or replace function public.create_shared_report(
  p_token text,
  p_student_name text,
  p_grade text,
  p_class_section text,
  p_score_num integer,
  p_skill_breakdown jsonb,
  p_seven_day_plan jsonb,
  p_traps jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.shared_reports (
    token, student_name, grade, class_section, score_num,
    skill_breakdown, seven_day_plan, traps, expires_at
  ) values (
    left(p_token, 64), left(p_student_name, 80), left(p_grade, 32), left(coalesce(p_class_section,''), 16),
    greatest(0, least(100, coalesce(p_score_num, 0))),
    coalesce(p_skill_breakdown, '{}'::jsonb),
    coalesce(p_seven_day_plan, '[]'::jsonb),
    coalesce(p_traps, '[]'::jsonb),
    now() + interval '14 days'
  );
end;
$$;

create or replace function public.get_shared_report(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.shared_reports%rowtype;
begin
  select * into v_row
  from public.shared_reports
  where token = trim(p_token) and expires_at > now();
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'student_name', v_row.student_name,
    'grade', v_row.grade,
    'class_section', v_row.class_section,
    'score_num', v_row.score_num,
    'skill_breakdown', v_row.skill_breakdown,
    'seven_day_plan', v_row.seven_day_plan,
    'traps', v_row.traps,
    'created_at', v_row.created_at,
    'expires_at', v_row.expires_at
  );
end;
$$;

grant execute on function public.create_shared_report(text,text,text,text,integer,jsonb,jsonb,jsonb) to anon, authenticated;
grant execute on function public.get_shared_report(text) to anon, authenticated;

-- 10) Upgraded get_observatory_kpis: pre/post delta by student_code + class_section comparison
create or replace function public.get_observatory_kpis(p_include_demo boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if auth.uid() is null then
    raise exception 'UNAUTHORIZED';
  end if;

  with base as (
    select * from public.observatory_visits
    where (p_include_demo = true or coalesce(is_demo, false) = false)
  ),
  diag as (
    select * from base where score_num is not null
  ),
  hist as (
    select jsonb_build_array(
      count(*) filter (where score_num between 0 and 39),
      count(*) filter (where score_num between 40 and 59),
      count(*) filter (where score_num between 60 and 79),
      count(*) filter (where score_num between 80 and 100)
    ) as bins from diag
  ),
  by_grade as (
    select coalesce(jsonb_object_agg(g, avg_s), '{}'::jsonb) as data
    from (
      select coalesce(nullif(grade,''), 'غير محدد') as g, round(avg(score_num), 1) as avg_s
      from diag group by 1
    ) t
  ),
  by_section as (
    select coalesce(jsonb_object_agg(s, jsonb_build_object('avg', avg_s, 'count', cnt)), '{}'::jsonb) as data
    from (
      select coalesce(nullif(class_section,''), 'عام') as s, round(avg(score_num), 1) as avg_s, count(*) as cnt
      from diag group by 1
    ) t
  ),
  by_hour as (
    select coalesce(jsonb_object_agg(hr::text, cnt), '{}'::jsonb) as data
    from (
      select extract(hour from created_at at time zone 'Asia/Riyadh')::int as hr, count(*) as cnt
      from base group by 1
    ) t
  ),
  deltas as (
    select
      student_code,
      (array_agg(score_num order by created_at asc))[1] as first_score,
      (array_agg(score_num order by created_at desc))[1] as last_score,
      count(*) as attempts
    from diag
    where student_code is not null and student_code <> ''
    group by student_code
    having count(*) >= 2
  )
  select jsonb_build_object(
    'total_visits', (select count(*) from base),
    'diag_count', (select count(*) from diag),
    'avg_score', coalesce((select round(avg(score_num), 1) from diag), 0),
    'early_alerts', (select count(*) from diag where score_num < 50),
    'histogram', (select bins from hist),
    'grades', (select data from by_grade),
    'class_sections', (select data from by_section),
    'peak_hours', (select data from by_hour),
    'pre_post_delta', coalesce((select round(avg(last_score - first_score), 1) from deltas), 0),
    'repeat_students', (select count(*) from deltas)
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.get_observatory_kpis(boolean) to authenticated;

-- 11) Secure settings view: hide sensitive webhook/mailer fields from anon callers
revoke select on public.observatory_settings from anon;
grant select (id, prod_qr_url, demo_mode, bags_json, updated_at) on public.observatory_settings to anon;
grant all on public.observatory_settings to authenticated;
