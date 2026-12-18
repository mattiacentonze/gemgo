-- Tourism data ingestion foundation (Valle d'Aosta pilot & multi-region ready).
--
-- Strictly separates:
--   1. vehicle_flow_observations (e.g. MONTUR road-gate traffic counts — NOT POI occupancy)
--   2. regional_tourism_context (e.g. Valle d'Aosta monthly/seasonal/annual lodging statistics — NOT hourly)
--   3. historical_weather_observations (e.g. Centro Funzionale RAVDA station data)
--   4. crowd_signal_observations (separating observed_poi_count, subjective_feedback,
--      deterministic_estimate and future ml_prediction)
--
-- All ingestion tables are fail-closed under RLS: only admin/content_editor roles
-- may stage or ingest records, and every row records provenance, granularity,
-- timestamps and confidence.

begin;

create table if not exists public.data_source_registry (
  source_id text primary key check (char_length(source_id) between 3 and 100),
  name text not null check (char_length(name) between 3 and 240),
  domain text not null check (domain in (
    'vehicle_flow',
    'lodging_aggregate',
    'historical_weather',
    'weather_forecast',
    'poi_occupancy',
    'subjective_feedback'
  )),
  source_url text not null check (source_url ~ '^https?://'),
  doi text,
  license text not null,
  license_status text not null check (license_status in (
    'verified-commercial-ok',
    'requires-reuse-confirmation',
    'unavailable'
  )),
  attribution text not null,
  temporal_granularity text[] not null,
  spatial_granularity text not null check (spatial_granularity in (
    'access_gate',
    'weather_station',
    'municipality',
    'tourism_district',
    'region',
    'point_of_interest'
  )),
  temporal_coverage text not null,
  geographical_coverage text not null,
  can_be_used_as_poi_ground_truth boolean not null default false,
  ingestion_status text not null check (ingestion_status in (
    'ready-for-staging',
    'live-proxy-active',
    'blocked-format-and-terms',
    'blocked-terms-and-api',
    'not-contracted'
  )),
  known_caveats text[] not null default '{}',
  verified_at date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.data_source_registry enable row level security;

create table if not exists public.tourism_ingestion_runs (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.data_source_registry(source_id) on delete restrict,
  artifact_name text not null check (char_length(artifact_name) between 1 and 240),
  artifact_sha256 text check (artifact_sha256 is null or artifact_sha256 ~ '^[0-9a-f]{64}$'),
  status text not null default 'staged' check (status in ('staged', 'validated', 'rejected', 'superseded')),
  row_count integer not null default 0 check (row_count >= 0),
  duplicate_timestamp_count integer not null default 0 check (duplicate_timestamp_count >= 0),
  missing_cell_count integer not null default 0 check (missing_cell_count >= 0),
  suppressed_cell_count integer not null default 0 check (suppressed_cell_count >= 0),
  qa_report jsonb not null default '{}'::jsonb,
  ingested_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tourism_ingestion_runs_source_idx
  on public.tourism_ingestion_runs (source_id, created_at desc);
alter table public.tourism_ingestion_runs enable row level security;

-- MONTUR and future road-gate vehicle-flow observations (NOT attraction occupancy).
create table if not exists public.vehicle_flow_observations (
  id bigint generated always as identity primary key,
  source_id text not null references public.data_source_registry(source_id) on delete restrict,
  run_id uuid not null references public.tourism_ingestion_runs(id) on delete cascade,
  region text not null check (region in ('Valle d’Aosta', 'Bavaria')),
  observed_at timestamptz not null,
  granularity text not null default 'hourly' check (granularity in ('10min', 'hourly', 'daily')),
  gate_code text check (gate_code is null or char_length(gate_code) between 1 and 40),
  vehicle_class text check (vehicle_class is null or char_length(vehicle_class) between 1 and 40),
  vehicle_count integer check (vehicle_count is null or vehicle_count >= 0),
  confidence text not null default 'medium' check (confidence in ('low', 'medium', 'high')),
  provenance jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (gate_code is not null or vehicle_class is not null)
);
create index if not exists vehicle_flow_observations_lookup_idx
  on public.vehicle_flow_observations (region, observed_at, gate_code, vehicle_class);
alter table public.vehicle_flow_observations enable row level security;

-- Contextual monthly/seasonal/annual lodging statistics (NEVER hourly POI observations).
create table if not exists public.regional_tourism_context (
  id bigint generated always as identity primary key,
  source_id text not null references public.data_source_registry(source_id) on delete restrict,
  run_id uuid not null references public.tourism_ingestion_runs(id) on delete cascade,
  region text not null check (region in ('Valle d’Aosta', 'Bavaria')),
  area_name text not null check (char_length(area_name) between 1 and 160),
  area_code text,
  period_year integer not null check (period_year between 2000 and 2100),
  period_month integer check (period_month is null or period_month between 1 and 12),
  granularity text not null check (granularity in ('monthly', 'seasonal', 'annual')),
  arrivals integer check (arrivals is null or arrivals >= 0),
  nights integer check (nights is null or nights >= 0),
  net_occupancy_pct numeric(5,2) check (net_occupancy_pct is null or net_occupancy_pct between 0 and 100),
  is_provisional boolean not null default true,
  is_suppressed boolean not null default false,
  confidence text not null default 'medium' check (confidence in ('low', 'medium', 'high')),
  provenance jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (not is_suppressed or (arrivals is null and nights is null and net_occupancy_pct is null))
);
create index if not exists regional_tourism_context_lookup_idx
  on public.regional_tourism_context (region, period_year, period_month, area_name);
alter table public.regional_tourism_context enable row level security;

-- Historical meteorological station observations (e.g. Centro Funzionale RAVDA).
create table if not exists public.historical_weather_observations (
  id bigint generated always as identity primary key,
  source_id text not null references public.data_source_registry(source_id) on delete restrict,
  run_id uuid not null references public.tourism_ingestion_runs(id) on delete cascade,
  region text not null default 'Valle d’Aosta' check (region in ('Valle d’Aosta', 'Bavaria')),
  station_id text not null check (char_length(station_id) between 1 and 80),
  station_name text,
  observed_at timestamptz not null,
  granularity text not null default 'hourly' check (granularity in ('10min', 'hourly', 'daily')),
  temperature_c numeric(5,2),
  precipitation_mm numeric(7,2) check (precipitation_mm is null or precipitation_mm >= 0),
  wind_speed_ms numeric(5,2) check (wind_speed_ms is null or wind_speed_ms >= 0),
  snow_depth_cm numeric(6,1) check (snow_depth_cm is null or snow_depth_cm >= 0),
  validation_flag text not null default 'unverified'
    check (validation_flag in ('valid', 'suspect', 'missing', 'unverified')),
  confidence text not null default 'medium' check (confidence in ('low', 'medium', 'high')),
  provenance jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists historical_weather_observations_lookup_idx
  on public.historical_weather_observations (station_id, observed_at);
alter table public.historical_weather_observations enable row level security;

-- Explicit separation of observed POI counts, subjective questionnaires,
-- deterministic estimates and future ML predictions.
create table if not exists public.crowd_signal_observations (
  id bigint generated always as identity primary key,
  destination_id text not null check (char_length(destination_id) between 1 and 160),
  region text not null check (region in ('Valle d’Aosta', 'Bavaria')),
  signal_class text not null check (signal_class in (
    'observed_poi_count',
    'subjective_feedback',
    'deterministic_estimate',
    'ml_prediction'
  )),
  source_id text references public.data_source_registry(source_id) on delete set null,
  observed_at timestamptz not null,
  granularity text not null check (granularity in ('10min', 'hourly', 'daily', 'monthly')),
  crowd_level text check (crowd_level is null or crowd_level in ('low', 'moderate', 'high')),
  score_0_100 integer check (score_0_100 is null or score_0_100 between 0 and 100),
  observed_count integer check (observed_count is null or observed_count >= 0),
  sample_size integer check (sample_size is null or sample_size >= 1),
  confidence text not null check (confidence in ('low', 'medium', 'high')),
  explanation jsonb not null default '{}'::jsonb,
  provenance jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (signal_class <> 'observed_poi_count' or observed_count is not null),
  check (signal_class <> 'subjective_feedback' or sample_size is not null)
);
create index if not exists crowd_signal_observations_lookup_idx
  on public.crowd_signal_observations (destination_id, signal_class, observed_at desc);
alter table public.crowd_signal_observations enable row level security;

-- RLS policies: public metadata read for data_source_registry; editor/admin only for staging data.
drop policy if exists data_source_registry_public_read on public.data_source_registry;
create policy data_source_registry_public_read
  on public.data_source_registry for select to anon, authenticated
  using (true);

drop policy if exists data_source_registry_admin_write on public.data_source_registry;
create policy data_source_registry_admin_write
  on public.data_source_registry for all to authenticated
  using ((select private.has_min_role('admin')))
  with check ((select private.has_min_role('admin')));

drop policy if exists tourism_ingestion_runs_editor_read on public.tourism_ingestion_runs;
create policy tourism_ingestion_runs_editor_read
  on public.tourism_ingestion_runs for select to authenticated
  using ((select private.has_min_role('content_editor')));

drop policy if exists tourism_ingestion_runs_admin_write on public.tourism_ingestion_runs;
create policy tourism_ingestion_runs_admin_write
  on public.tourism_ingestion_runs for insert to authenticated
  with check ((select private.has_min_role('admin')));

drop policy if exists vehicle_flow_editor_read on public.vehicle_flow_observations;
create policy vehicle_flow_editor_read
  on public.vehicle_flow_observations for select to authenticated
  using ((select private.has_min_role('content_editor')));

drop policy if exists vehicle_flow_admin_insert on public.vehicle_flow_observations;
create policy vehicle_flow_admin_insert
  on public.vehicle_flow_observations for insert to authenticated
  with check ((select private.has_min_role('admin')));

drop policy if exists regional_tourism_context_editor_read on public.regional_tourism_context;
create policy regional_tourism_context_editor_read
  on public.regional_tourism_context for select to authenticated
  using ((select private.has_min_role('content_editor')));

drop policy if exists regional_tourism_context_admin_insert on public.regional_tourism_context;
create policy regional_tourism_context_admin_insert
  on public.regional_tourism_context for insert to authenticated
  with check ((select private.has_min_role('admin')));

drop policy if exists historical_weather_editor_read on public.historical_weather_observations;
create policy historical_weather_editor_read
  on public.historical_weather_observations for select to authenticated
  using ((select private.has_min_role('content_editor')));

drop policy if exists historical_weather_admin_insert on public.historical_weather_observations;
create policy historical_weather_admin_insert
  on public.historical_weather_observations for insert to authenticated
  with check ((select private.has_min_role('admin')));

drop policy if exists crowd_signal_editor_read on public.crowd_signal_observations;
create policy crowd_signal_editor_read
  on public.crowd_signal_observations for select to authenticated
  using ((select private.has_min_role('content_editor')));

drop policy if exists crowd_signal_admin_insert on public.crowd_signal_observations;
create policy crowd_signal_admin_insert
  on public.crowd_signal_observations for insert to authenticated
  with check ((select private.has_min_role('admin')));

revoke all privileges on table
  public.data_source_registry,
  public.tourism_ingestion_runs,
  public.vehicle_flow_observations,
  public.regional_tourism_context,
  public.historical_weather_observations,
  public.crowd_signal_observations
from public, anon, authenticated;

grant select on public.data_source_registry to anon, authenticated;
grant insert, update on public.data_source_registry to authenticated;
grant select, insert on
  public.tourism_ingestion_runs,
  public.vehicle_flow_observations,
  public.regional_tourism_context,
  public.historical_weather_observations,
  public.crowd_signal_observations
to authenticated;

-- Seed verified December 18, 2026 audit registry metadata (no fabricated observations).
insert into public.data_source_registry (
  source_id,
  name,
  domain,
  source_url,
  doi,
  license,
  license_status,
  attribution,
  temporal_granularity,
  spatial_granularity,
  temporal_coverage,
  geographical_coverage,
  can_be_used_as_poi_ground_truth,
  ingestion_status,
  known_caveats,
  verified_at
) values
(
  'montur-zenodo-14217030',
  'MONTUR Project: Tourist flows (University of Aosta Valley / CT-TEM UNIVDA)',
  'vehicle_flow',
  'https://doi.org/10.5281/zenodo.14217030',
  '10.5281/zenodo.14217030',
  'CC BY 4.0',
  'verified-commercial-ok',
  'MONTUR Project (University of Aosta Valley & CT-TEM UNIVDA), doi:10.5281/zenodo.14217030 (CC BY 4.0)',
  array['hourly'],
  'access_gate',
  'tourist_flows.csv starts 2019-12-04; cluster_g.csv and cluster_c.csv cover 2021-01-01 to 2021-12-31',
  'Valle d’Aosta — 14 road access gates and 7 vehicle classes',
  false,
  'ready-for-staging',
  array[
    'Vehicle-flow observations at road gates, not attraction occupancy ground truth.',
    'cluster_g.csv contains 147 duplicate timestamps and 131 missing hours in 2021.'
  ],
  date '2026-12-18'
),
(
  'vda-asstur-statistics',
  'Regione autonoma Valle d’Aosta — Statistiche flussi turistici / SISTAR',
  'lodging_aggregate',
  'https://www.regione.vda.it/asstur/statistiche/',
  null,
  'Regional public statistics — reuse terms and CSV pending',
  'requires-reuse-confirmation',
  'Regione autonoma Valle d’Aosta — Assessorato Turismo, Sport e Commercio / SISTAR',
  array['monthly', 'seasonal', 'annual'],
  'tourism_district',
  'Archive 2007–2026 (monthly provisional, annual consolidated)',
  'Valle d’Aosta — region and tourism districts',
  false,
  'blocked-format-and-terms',
  array[
    'Contextual monthly/annual lodging statistics only, not hourly or POI observations.',
    'Public portal distributes PDF attachments; request CSV with suppression flags.'
  ],
  date '2026-12-18'
),
(
  'ravda-dataview-weather',
  'Centro Funzionale RAVDA — Dataview observed weather stations',
  'historical_weather',
  'https://presidi2.regione.vda.it/str_dataview_download',
  null,
  'Centro Funzionale RAVDA — commercial reuse terms pending',
  'requires-reuse-confirmation',
  'Centro Funzionale — Regione autonoma Valle d’Aosta',
  array['10min', 'hourly', 'daily', 'monthly', 'annual'],
  'weather_station',
  'Interactive archive plus 70-day daily bulletins and annual agrometeo zips',
  'Valle d’Aosta regional weather stations (Zones A–D)',
  false,
  'blocked-terms-and-api',
  array[
    'Interactive download uses session CSRF protection; no documented open REST API.',
    'Confirm commercial reuse terms, station metadata and UTC/GMT alignment.'
  ],
  date '2026-12-18'
),
(
  'met-norway-locationforecast',
  'MET Norway Locationforecast 2.0 (compact)',
  'weather_forecast',
  'https://docs.api.met.no/doc/TermsOfService',
  null,
  'CC BY 4.0',
  'verified-commercial-ok',
  'Data from MET Norway (CC BY 4.0)',
  array['hourly'],
  'point_of_interest',
  'Forward ~9-day forecast (1h near-term, 6h medium-range)',
  'Global (verified live for Valle d’Aosta and Bavaria)',
  false,
  'live-proxy-active',
  array[
    'Forecast API only, not a historical observation archive.',
    'Served via GemGo caching proxy with identifiable User-Agent and <=4-decimal coordinates.'
  ],
  date '2026-12-18'
)
on conflict (source_id) do update
  set license = excluded.license,
      license_status = excluded.license_status,
      ingestion_status = excluded.ingestion_status,
      known_caveats = excluded.known_caveats,
      verified_at = excluded.verified_at,
      updated_at = now();

commit;
