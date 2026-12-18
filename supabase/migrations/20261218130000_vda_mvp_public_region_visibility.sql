-- Non-destructive public region visibility for the Valle d'Aosta MVP.
--
-- Keeps all Bavaria / Füssen-Allgäu records intact in the database for future
-- multi-region expansion and editorial/admin access, while hiding non-active
-- pilot regions from public (anon / authenticated) reads.

begin;

create table if not exists public.pilot_regions (
  region_code text primary key check (region_code in ('aosta', 'bavaria', 'fussen_allgau')),
  display_name text not null,
  is_publicly_visible boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.pilot_regions enable row level security;

drop policy if exists pilot_regions_public_read on public.pilot_regions;
create policy pilot_regions_public_read
  on public.pilot_regions for select to anon, authenticated
  using (true);

drop policy if exists pilot_regions_admin_write on public.pilot_regions;
create policy pilot_regions_admin_write
  on public.pilot_regions for all to authenticated
  using ((select private.has_min_role('admin')))
  with check ((select private.has_min_role('admin')));

revoke all privileges on table public.pilot_regions from public, anon, authenticated;
grant select on public.pilot_regions to anon, authenticated;
grant insert, update on public.pilot_regions to authenticated;

insert into public.pilot_regions (region_code, display_name, is_publicly_visible) values
  ('aosta', 'Valle d’Aosta', true),
  ('bavaria', 'Bavaria', false),
  ('fussen_allgau', 'Füssen / Allgäu', false)
on conflict (region_code) do update
  set display_name = excluded.display_name,
      is_publicly_visible = excluded.is_publicly_visible,
      updated_at = now();

create or replace function private.is_region_publicly_visible(p_region_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pilot_regions pr
    where pr.region_code = p_region_code
      and pr.is_publicly_visible = true
  );
$$;
revoke all on function private.is_region_publicly_visible(text) from public, anon, authenticated;
grant execute on function private.is_region_publicly_visible(text) to anon, authenticated;

-- Infer pilot region code from canonical destination IDs without deleting rows.
create or replace function private.destination_region_code(p_destination_id text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_destination_id ~ '^(catalogue-)?vda_' then 'aosta'
    when p_destination_id in (
      'expert-bosco-peuterey',
      'expert-big-bench-la-salle',
      'expert-lenteney',
      'expert-chatel-argent',
      'expert-lillaz-falls',
      'expert-etrubles',
      'expert-doues-aqueduct',
      'expert-niel',
      'expert-pont-saint-martin'
    ) then 'aosta'
    when p_destination_id ~ '^(catalogue-)?(bav_|alpify-)' then 'bavaria'
    when p_destination_id ~ '^expert-' then 'bavaria'
    else 'aosta'
  end;
$$;
revoke all on function private.destination_region_code(text) from public, anon, authenticated;
grant execute on function private.destination_region_code(text) to anon, authenticated;

create or replace function private.is_destination_publicly_visible(p_destination_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_region_publicly_visible(
    private.destination_region_code(p_destination_id)
  );
$$;
revoke all on function private.is_destination_publicly_visible(text) from public, anon, authenticated;
grant execute on function private.is_destination_publicly_visible(text) to anon, authenticated;

-- Hide non-active pilot regions from public reads on published content, media and stays.
-- Editors and admins continue seeing all regions via their existing editor policies.
drop policy if exists accommodation_records_public_read on public.accommodation_records;
create policy accommodation_records_public_read
  on public.accommodation_records for select to anon, authenticated
  using (
    status = 'published'
    and (select private.is_region_publicly_visible(region))
  );

drop policy if exists destination_content_public_read on public.destination_content;
create policy destination_content_public_read
  on public.destination_content for select to anon, authenticated
  using (
    status = 'published'
    and (select private.is_destination_publicly_visible(destination_id))
  );

drop policy if exists destination_media_public_read on public.destination_media;
create policy destination_media_public_read
  on public.destination_media for select to anon, authenticated
  using (
    status = 'published'
    and (select private.is_destination_publicly_visible(destination_id))
  );

commit;
