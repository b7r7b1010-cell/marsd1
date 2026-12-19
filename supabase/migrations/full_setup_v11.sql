-- ============================================================================
-- مرصد القدرات والتحصيلي — ثانوية الأمير عبدالمجيد الأولى
-- Complete Non-Destructive Setup & Upgrade Script (v10 + v11 Combined)
-- آمن تماماً للتشغيل على قاعدة تحتوي حالياً على:
--   mistake_traps, observatory_visits, speed_leaderboard
-- يحافظ على جميع البيانات الموجودة ولا يحذف أي صف أو جدول.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1) التأكد من وجود الجداول الثلاثة الحالية واستكمال أعمدتها الناقصة بأمان
-- ----------------------------------------------------------------------------

create table if not exists public.observatory_visits (
  id uuid primary key default gen_random_uuid(),
  student_name text not null default 'زائر',
  student_code text default '',
  grade text default '',
  class_section text default '',
  service text default 'زيارة',
  score_num integer check (score_num is null or (score_num between 0 and 100)),
  score_label text default '',
  traps text default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.observatory_visits
  add column if not exists student_code text default '',
  add column if not exists class_section text default '',
  add column if not exists score_num integer,
  add column if not exists score_label text default '',
  add column if not exists traps text default '',
  add column if not exists is_demo boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.speed_leaderboard (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(nickname) between 1 and 40),
  grade text default '',
  class_section text default '',
  score integer not null check (score between 0 and 60),
  avg_sec numeric(6,2) not null check (avg_sec between 0.8 and 60),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.speed_leaderboard
  add column if not exists class_section text default '',
  add column if not exists is_demo boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

create table if not exists public.mistake_traps (
  trap_name text primary key,
  hit_count integer not null default 0
);

-- ----------------------------------------------------------------------------
-- 2) إنشاء جميع الجداول الناقصة (v10 + v11)
-- ----------------------------------------------------------------------------

create table if not exists public.custom_questions (
  id uuid primary key default gen_random_uuid(),
  track text not null default 'mufakkir',
  skill text not null default 'عامة',
  difficulty text not null default 'متوسط',
  category text not null default 'quant',
  prompt text not null,
  options jsonb not null,
  correct integer not null check (correct between 0 and 3),
  trap text default '',
  explanation text default '',
  wrong_reasons jsonb default '[]'::jsonb,
  diagram_id text default null,
  standard_time_sec integer default 60,
  created_at timestamptz not null default now()
);

create table if not exists public.observatory_settings (
  id text primary key,
  drive_webhook_url text default '',
  verified_mailer_url text default '',
  emailjs_service_id text default '',
  emailjs_template_id text default '',
  emailjs_public_key text default '',
  prod_qr_url text default '',
  demo_mode boolean not null default false,
  bags_json jsonb default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.observatory_settings (id, demo_mode)
values ('main', false)
on conflict (id) do nothing;

create table if not exists public.email_dispatch_logs (
  id uuid primary key default gen_random_uuid(),
  student_name text default '',
  grade text default '',
  to_email text not null,
  folders text default '',
  status text not null check (status in ('delivered', 'queued_unverified', 'failed')),
  detail text default '',
  retry_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.student_checklists (
  student_code text primary key,
  checked_ids jsonb not null default '[]'::jsonb,
  pin_hash text default null,
  class_section text default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.leitner_reviews (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  question_id text not null,
  trap_name text default '',
  skill text default '',
  prompt text not null,
  box integer not null default 1 check (box between 1 and 3),
  next_review_at timestamptz not null default (now() + interval '1 day'),
  review_count integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (student_code, question_id)
);

create table if not exists public.student_badges (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  badge_id text not null,
  badge_title text not null,
  xp_awarded integer not null default 0,
  earned_at timestamptz not null default now(),
  unique (student_code, badge_id)
);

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

-- ----------------------------------------------------------------------------
-- 3) تفعيل RLS وسياسات الأمان الصارمة
-- ----------------------------------------------------------------------------

alter table public.observatory_visits enable row level security;
alter table public.speed_leaderboard enable row level security;
alter table public.mistake_traps enable row level security;
alter table public.custom_questions enable row level security;
alter table public.observatory_settings enable row level security;
alter table public.email_dispatch_logs enable row level security;
alter table public.student_checklists enable row level security;
alter table public.leitner_reviews enable row level security;
alter table public.student_badges enable row level security;
alter table public.shared_reports enable row level security;

-- observatory_visits: قراءة وحذف للمشرف المصادق عليه فقط
drop policy if exists "admin_read_visits" on public.observatory_visits;
create policy "admin_read_visits" on public.observatory_visits
  for select to authenticated using (true);
drop policy if exists "admin_delete_visits" on public.observatory_visits;
create policy "admin_delete_visits" on public.observatory_visits
  for delete to authenticated using (true);

-- speed_leaderboard: قراءة عامة بدون بيانات شخصية (الإدخال عبر RPC فقط)
drop policy if exists "public_read_leaderboard" on public.speed_leaderboard;
create policy "public_read_leaderboard" on public.speed_leaderboard
  for select to anon, authenticated using (true);

-- mistake_traps: قراءة عامة (الزيادة عبر RPC فقط)
drop policy if exists "public_read_traps" on public.mistake_traps;
create policy "public_read_traps" on public.mistake_traps
  for select to anon, authenticated using (true);

-- custom_questions: قراءة عامة، والإدارة للمشرف فقط
drop policy if exists "public_read_questions" on public.custom_questions;
create policy "public_read_questions" on public.custom_questions
  for select to anon, authenticated using (true);
drop policy if exists "admin_manage_questions" on public.custom_questions;
create policy "admin_manage_questions" on public.custom_questions
  for all to authenticated using (true) with check (true);

-- observatory_settings: قراءة الأعمدة العامة فقط للزوار، وإدارة كاملة للمشرف
drop policy if exists "public_read_settings" on public.observatory_settings;
create policy "public_read_settings" on public.observatory_settings
  for select to anon, authenticated using (true);
drop policy if exists "admin_manage_settings" on public.observatory_settings;
create policy "admin_manage_settings" on public.observatory_settings
  for all to authenticated using (true) with check (true);

revoke select on public.observatory_settings from anon;
grant select (id, prod_qr_url, demo_mode, bags_json, updated_at) on public.observatory_settings to anon;
grant all on public.observatory_settings to authenticated;

-- email_dispatch_logs: للمشرف فقط
drop policy if exists "admin_manage_email_logs" on public.email_dispatch_logs;
create policy "admin_manage_email_logs" on public.email_dispatch_logs
  for all to authenticated using (true) with check (true);

-- leitner_reviews & student_badges: قراءة للمشرف فقط
drop policy if exists "admin_read_leitner" on public.leitner_reviews;
create policy "admin_read_leitner" on public.leitner_reviews
  for select to authenticated using (true);
drop policy if exists "admin_read_badges" on public.student_badges;
create policy "admin_read_badges" on public.student_badges
  for select to authenticated using (true);

-- ----------------------------------------------------------------------------
-- 4) جميع دوال RPC الآمنة (security definer)
-- ----------------------------------------------------------------------------

-- تنظيف أي نسخ قديمة مكررة لمنع تعارض التوقيعات
drop function if exists public.record_visit(text,text,text,text,integer,text,text,boolean);
drop function if exists public.submit_speed_score(text,text,integer,numeric,boolean);
drop function if exists public.get_student_checklist(text);
drop function if exists public.upsert_student_checklist(text,jsonb);

create or replace function public.get_public_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return jsonb_build_object(
    'total_visits', (select count(*) from public.observatory_visits where coalesce(is_demo, false) = false),
    'diag_count', (select count(*) from public.observatory_visits where score_num is not null and coalesce(is_demo, false) = false),
    'speed_count', (select count(*) from public.speed_leaderboard where coalesce(is_demo, false) = false),
    'top_trap', (select trap_name from public.mistake_traps order by hit_count desc limit 1)
  );
end;
$$;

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
    left(coalesce(nullif(trim(p_name), ''), 'زائر'), 80),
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

create or replace function public.submit_speed_score(
  p_nickname text,
  p_grade text,
  p_score integer,
  p_avg_sec numeric,
  p_is_demo boolean default false,
  p_class_section text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.speed_leaderboard (nickname, grade, class_section, score, avg_sec, is_demo)
  values (
    left(coalesce(nullif(trim(p_nickname), ''), 'متسابق'), 40),
    left(coalesce(trim(p_grade), ''), 32),
    left(coalesce(trim(p_class_section), ''), 16),
    greatest(0, least(60, coalesce(p_score, 0))),
    greatest(0.8, least(60, coalesce(p_avg_sec, 1.0))),
    coalesce(p_is_demo, false)
  );
end;
$$;

create or replace function public.increment_trap(p_trap_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text := left(trim(coalesce(p_trap_name, '')), 120);
begin
  if v_clean = '' then return; end if;
  insert into public.mistake_traps (trap_name, hit_count)
  values (v_clean, 1)
  on conflict (trap_name) do update set hit_count = public.mistake_traps.hit_count + 1;
end;
$$;

create or replace function public.log_email_dispatch(
  p_name text,
  p_grade text,
  p_email text,
  p_folders text,
  p_status text,
  p_detail text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text := case when p_status in ('delivered','queued_unverified','failed') then p_status else 'failed' end;
begin
  insert into public.email_dispatch_logs (student_name, grade, to_email, folders, status, detail)
  values (
    left(coalesce(trim(p_name), ''), 80),
    left(coalesce(trim(p_grade), ''), 32),
    left(coalesce(trim(p_email), ''), 120),
    left(coalesce(trim(p_folders), ''), 300),
    v_status,
    left(coalesce(trim(p_detail), ''), 400)
  );
end;
$$;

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
  return jsonb_build_object(
    'ok', true,
    'checked_ids', coalesce(v_row.checked_ids, '[]'::jsonb),
    'requires_pin', (v_row.pin_hash is not null and v_row.pin_hash <> '')
  );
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
  values (
    trim(p_code),
    coalesce(p_checked, '[]'::jsonb),
    nullif(trim(coalesce(p_pin_hash, '')), ''),
    left(coalesce(p_class_section, ''), 16),
    now()
  )
  on conflict (student_code) do update set
    checked_ids = excluded.checked_ids,
    pin_hash = coalesce(public.student_checklists.pin_hash, excluded.pin_hash),
    class_section = case when excluded.class_section <> '' then excluded.class_section else public.student_checklists.class_section end,
    updated_at = now();

  return jsonb_build_object('ok', true);
end;
$$;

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
    left(p_token, 64), left(p_student_name, 80), left(p_grade, 32), left(coalesce(p_class_section, ''), 16),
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
  if not found then return null; end if;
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
      select coalesce(nullif(grade, ''), 'غير محدد') as g, round(avg(score_num), 1) as avg_s
      from diag group by 1
    ) t
  ),
  by_section as (
    select coalesce(jsonb_object_agg(s, jsonb_build_object('avg', avg_s, 'count', cnt)), '{}'::jsonb) as data
    from (
      select coalesce(nullif(class_section, ''), 'عام') as s, round(avg(score_num), 1) as avg_s, count(*) as cnt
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
      (array_agg(score_num order by created_at desc))[1] as last_score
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

-- منح الصلاحيات المطلوبة للدوال
grant execute on function public.get_public_stats() to anon, authenticated;
grant execute on function public.record_visit(text,text,text,text,integer,text,text,boolean,text) to anon, authenticated;
grant execute on function public.submit_speed_score(text,text,integer,numeric,boolean,text) to anon, authenticated;
grant execute on function public.increment_trap(text) to anon, authenticated;
grant execute on function public.log_email_dispatch(text,text,text,text,text,text) to anon, authenticated;
grant execute on function public.get_student_checklist(text,text) to anon, authenticated;
grant execute on function public.upsert_student_checklist(text,jsonb,text,text) to anon, authenticated;
grant execute on function public.create_shared_report(text,text,text,text,integer,jsonb,jsonb,jsonb) to anon, authenticated;
grant execute on function public.get_shared_report(text) to anon, authenticated;
grant execute on function public.get_observatory_kpis(boolean) to authenticated;
