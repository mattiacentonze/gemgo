-- Fix public region visibility RLS so anon reads work without USAGE on schema private,
-- and tighten destination_media authenticated read policy so hidden regions do not leak
-- to non-editor signed-in users.

begin;

create or replace function public.destination_region_code(p_destination_id text)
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

create or replace function public.is_region_publicly_visible(p_region_code text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.pilot_regions pr
    where pr.region_code = p_region_code
      and pr.is_publicly_visible = true
  );
$$;

create or replace function public.is_destination_publicly_visible(p_destination_id text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.is_region_publicly_visible(
    public.destination_region_code(p_destination_id)
  );
$$;

revoke all on function public.destination_region_code(text) from public;
revoke all on function public.is_region_publicly_visible(text) from public;
revoke all on function public.is_destination_publicly_visible(text) from public;
grant execute on function public.destination_region_code(text) to anon, authenticated;
grant execute on function public.is_region_publicly_visible(text) to anon, authenticated;
grant execute on function public.is_destination_publicly_visible(text) to anon, authenticated;

-- Update public read policies to use public.* helper functions (safe for anon without private USAGE).
drop policy if exists accommodation_records_public_read on public.accommodation_records;
create policy accommodation_records_public_read
  on public.accommodation_records for select to anon, authenticated
  using (
    status = 'published'
    and (select public.is_region_publicly_visible(region))
  );

drop policy if exists destination_content_public_read on public.destination_content;
create policy destination_content_public_read
  on public.destination_content for select to anon, authenticated
  using (
    status = 'published'
    and (select public.is_destination_publicly_visible(destination_id))
  );

-- Replace legacy broad authenticated read on destination_media with editor-only read
-- so hidden regions stay hidden for regular authenticated users too.
drop policy if exists destination_media_authenticated_read on public.destination_media;
drop policy if exists destination_media_editor_read on public.destination_media;
create policy destination_media_editor_read
  on public.destination_media for select to authenticated
  using ((select private.has_min_role('content_editor')));

drop policy if exists destination_media_public_read on public.destination_media;
create policy destination_media_public_read
  on public.destination_media for select to anon, authenticated
  using (
    status = 'published'
    and (select public.is_destination_publicly_visible(destination_id))
  );

commit;
