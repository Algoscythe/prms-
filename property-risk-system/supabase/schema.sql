-- =====================================================================
-- Tazama Property Risk Management System — Supabase schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).
-- Matches the ERD/DFD in Chapter 3 of the project abstract:
-- profiles, properties, risk_assessments, incidents, mitigation_tasks, evidence, alerts
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. PROFILES  (extends auth.users, adds role-based access control)
-- ---------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'owner'
    check (role in ('owner', 'manager', 'maintenance', 'admin')),
  phone text,
  created_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    coalesce(new.raw_user_meta_data ->> 'role', 'owner')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------
-- 2. PROPERTIES
-- ---------------------------------------------------------------------
create table if not exists properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id) on delete cascade,
  manager_id uuid references profiles (id),
  name text not null,
  location text not null,
  latitude numeric,
  longitude numeric,
  property_type text not null check (property_type in ('residential', 'commercial')),
  construction_year int,
  floor_area numeric,
  occupancy_status text default 'occupied' check (occupancy_status in ('occupied', 'partially_occupied', 'vacant')),
  image_url text,
  current_risk_score numeric default 0,
  current_risk_level text default 'Low' check (current_risk_level in ('Low', 'Medium', 'High', 'Critical')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. RISK ASSESSMENTS  (five ISO 31000-based categories, 0-100 each)
-- ---------------------------------------------------------------------
create table if not exists risk_assessments (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  assessed_by uuid references profiles (id),
  fire_safety numeric not null check (fire_safety between 0 and 100),
  flood_vulnerability numeric not null check (flood_vulnerability between 0 and 100),
  structural_integrity numeric not null check (structural_integrity between 0 and 100),
  security_systems numeric not null check (security_systems between 0 and 100),
  electrical_plumbing numeric not null check (electrical_plumbing between 0 and 100),
  composite_score numeric,
  risk_level text,
  notes text,
  created_at timestamptz not null default now()
);

-- Weighted scoring — mirrors src/lib/riskScoring.js. Keep both in sync.
create or replace function public.calculate_risk_level()
returns trigger as $$
begin
  new.composite_score := round(
    (new.fire_safety * 0.25)
    + (new.flood_vulnerability * 0.20)
    + (new.structural_integrity * 0.25)
    + (new.security_systems * 0.15)
    + (new.electrical_plumbing * 0.15)
  , 1);

  new.risk_level := case
    when new.composite_score < 25 then 'Low'
    when new.composite_score < 50 then 'Medium'
    when new.composite_score < 75 then 'High'
    else 'Critical'
  end;

  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_calculate_risk_level on risk_assessments;
create trigger trg_calculate_risk_level
  before insert or update on risk_assessments
  for each row execute procedure public.calculate_risk_level();

-- Push the latest assessment's score onto the parent property, and raise
-- an alert automatically when the score crosses into High/Critical.
create or replace function public.sync_property_risk()
returns trigger as $$
begin
  update properties
  set current_risk_score = new.composite_score,
      current_risk_level = new.risk_level
  where id = new.property_id;

  if new.risk_level in ('High', 'Critical') then
    insert into alerts (property_id, alert_type, message)
    values (
      new.property_id,
      'risk_threshold',
      'Risk score for this property reached ' || new.risk_level
        || ' (' || new.composite_score || '/100).'
    );
  end if;

  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_sync_property_risk on risk_assessments;
create trigger trg_sync_property_risk
  after insert on risk_assessments
  for each row execute procedure public.sync_property_risk();

-- ---------------------------------------------------------------------
-- 4. INCIDENTS
-- ---------------------------------------------------------------------
create table if not exists incidents (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  reported_by uuid references profiles (id),
  assigned_to uuid references profiles (id),
  incident_type text not null check (
    incident_type in ('Fire', 'Flood', 'Structural', 'Security', 'Electrical/Plumbing', 'Other')
  ),
  severity text not null check (severity in ('Low', 'Medium', 'High', 'Critical')),
  description text,
  location_detail text,
  status text not null default 'Reported'
    check (status in ('Reported', 'Assigned', 'In Progress', 'Resolved')),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- New incident reported → alert relevant stakeholders (Module 5).
create or replace function public.alert_on_new_incident()
returns trigger as $$
begin
  insert into alerts (property_id, incident_id, alert_type, message)
  values (
    new.property_id,
    new.id,
    'new_incident',
    new.severity || ' severity ' || new.incident_type || ' incident reported.'
  );
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_alert_on_new_incident on incidents;
create trigger trg_alert_on_new_incident
  after insert on incidents
  for each row execute procedure public.alert_on_new_incident();

-- ---------------------------------------------------------------------
-- 5. MITIGATION TASKS
-- ---------------------------------------------------------------------
create table if not exists mitigation_tasks (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references incidents (id) on delete cascade,
  assigned_to uuid references profiles (id),
  description text not null,
  due_date date,
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Done')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. EVIDENCE  (photos/videos attached to incidents, stored in Storage)
-- ---------------------------------------------------------------------
create table if not exists evidence (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references incidents (id) on delete cascade,
  file_url text not null,
  file_type text,
  uploaded_by uuid references profiles (id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. ALERTS  (Module 5 — automated alert & notification system)
-- ---------------------------------------------------------------------
create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references properties (id) on delete cascade,
  incident_id uuid references incidents (id) on delete cascade,
  alert_type text not null check (alert_type in ('risk_threshold', 'overdue_maintenance', 'new_incident')),
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- ROW LEVEL SECURITY
-- Simplified model: an owner sees their own properties; a manager sees
-- properties assigned to them; admins see everything. Tighten further
-- per-organisation as needed.
-- =====================================================================

alter table profiles enable row level security;
alter table properties enable row level security;
alter table risk_assessments enable row level security;
alter table incidents enable row level security;
alter table mitigation_tasks enable row level security;
alter table evidence enable row level security;
alter table alerts enable row level security;

create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- profiles: everyone can read their own row; admins read all.
create policy "profiles_select_own" on profiles
  for select using (id = auth.uid() or is_admin());
create policy "profiles_update_own" on profiles
  for update using (id = auth.uid());

-- properties: owner or manager of the property, or admin.
create policy "properties_select" on properties
  for select using (owner_id = auth.uid() or manager_id = auth.uid() or is_admin());
create policy "properties_insert" on properties
  for insert with check (owner_id = auth.uid());
create policy "properties_update" on properties
  for update using (owner_id = auth.uid() or manager_id = auth.uid() or is_admin());
create policy "properties_delete" on properties
  for delete using (owner_id = auth.uid() or is_admin());

-- risk_assessments: visible/insertable if the user can see the parent property.
create policy "risk_assessments_select" on risk_assessments
  for select using (
    exists (
      select 1 from properties p
      where p.id = risk_assessments.property_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );
create policy "risk_assessments_insert" on risk_assessments
  for insert with check (
    exists (
      select 1 from properties p
      where p.id = risk_assessments.property_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );

-- incidents: same visibility rule as the parent property; maintenance
-- personnel can also see incidents assigned to them.
create policy "incidents_select" on incidents
  for select using (
    assigned_to = auth.uid()
    or exists (
      select 1 from properties p
      where p.id = incidents.property_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );
create policy "incidents_insert" on incidents
  for insert with check (
    exists (
      select 1 from properties p
      where p.id = incidents.property_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );
create policy "incidents_update" on incidents
  for update using (
    assigned_to = auth.uid()
    or exists (
      select 1 from properties p
      where p.id = incidents.property_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );

-- mitigation_tasks / evidence: follow the parent incident's visibility.
create policy "mitigation_tasks_all" on mitigation_tasks
  for all using (
    assigned_to = auth.uid()
    or exists (
      select 1 from incidents i
      join properties p on p.id = i.property_id
      where i.id = mitigation_tasks.incident_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );

create policy "evidence_all" on evidence
  for all using (
    exists (
      select 1 from incidents i
      join properties p on p.id = i.property_id
      where i.id = evidence.incident_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );

-- alerts: same visibility rule as the parent property.
create policy "alerts_select" on alerts
  for select using (
    exists (
      select 1 from properties p
      where p.id = alerts.property_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );
create policy "alerts_update" on alerts
  for update using (
    exists (
      select 1 from properties p
      where p.id = alerts.property_id
        and (p.owner_id = auth.uid() or p.manager_id = auth.uid() or is_admin())
    )
  );

-- =====================================================================
-- STORAGE — bucket for incident evidence photos/videos
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('incident-evidence', 'incident-evidence', true)
on conflict (id) do nothing;

create policy "evidence_upload_authenticated"
  on storage.objects for insert
  with check (bucket_id = 'incident-evidence' and auth.role() = 'authenticated');

create policy "evidence_read_public"
  on storage.objects for select
  using (bucket_id = 'incident-evidence');
