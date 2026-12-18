# Data sources and confidence

GemGo must distinguish operational facts from estimates and demonstration content at every layer. The redesign exposes confidence and validation instead of presenting every Alpine region as equally mature.

| Feature | Current source | Classification | Product rule |
|---|---|---|---|
| Pilot catalogue | 50 official team destinations plus 16 unique Bavarian Alpify additions | Static public pilot data | Active map coverage is limited to Bavaria and Valle d’Aosta; the Alpify Tyrol record is excluded. |
| Experience content | `app/data/destinations.json`, `app/data/alpify-locations.json`, `app/product/catalogue-editorial.ts` and `app/product/catalogue.ts` | Source-checked captions plus structured practical editorial records | Every active destination has access, opening, booking, price-status, official-source and check-date fields. Unknown prices and schedules remain explicitly unknown rather than being inferred. |
| Recommendation ranking | Deterministic client score | Operational prototype logic | Explainable and reproducible; not described as a trained production AI model. |
| Crowd windows | Deterministic `CrowdScore` (`app/product/crowd-score.ts`) from catalogue prior, seasonal metadata, regional calendar and available forecast weather | Deterministic estimate (`observed: null`, `mlPrediction: not_trained`) | Always display as estimated with confidence and contributing factors; never claim live occupancy or a trained ML model without ground-truth POI labels. |
| Weather context | MET Norway Locationforecast 2.0 (`compact`) via GemGo caching server proxy (`/api/weather`, `app/product/weather.ts`) | Live external forecast (CC BY 4.0) when available | Respects identifiable `User-Agent`, `<=4`-decimal coordinate truncation, `Expires` caching, `If-Modified-Since` revalidation, `429` backoff and CC BY 4.0 attribution. Falls back conservatively when unavailable or beyond the ~9-day forecast horizon. |
| Validation level | Product metadata | Demonstration classification | `Data-based suggestion`, `Locally reviewed` and `Verified Gem` must reflect real review depth in production. |
| Car route time and geometry | Public OSRM service where supported | Live external routing | Display fallback estimates when routing is unavailable; do not imply live public-transport routing. |
| Other travel times | Curated values or distance-based estimates | Estimate | Public transport, walking and mixed-mobility times require operational validation before use in safety-critical planning. |
| GemDrop trigger | User-invoked condition-change scenario | Demonstration event | Represents future live crowd, parking, weather, road and schedule triggers. |
| Visit verification | Browser geolocation radius, demonstration partner code or explicit demo path | Mixed prototype and demonstration verification | GPS checks proximity only; QR codes and anti-fraud controls are not production-grade. |
| GemPoints | Server-controlled Supabase ledger after moderation; separate device-local demo ledger | Verified account balance plus local prototype state | Only server-issued, verified events count toward the account balance. Demo GPS, QR and local events are never imported as verified points. |
| Reward catalogue | Curated sample offers | Demonstration partner concepts | No partnership or discount is implied unless explicitly confirmed. |
| Personal impact | Device-local trip, ledger and feedback events | Local prototype metric | Reports only recorded actions; no invented CO₂ or visitor-removal claim. |
| Territory dashboard | Device-local counters and clearly labelled demonstration concepts | Local prototype and demonstration data | Production use requires anonymisation and minimum sample thresholds. |
| Map tiles and geography | OpenStreetMap through Leaflet | Live external context | Attribution and provider usage requirements remain applicable. |
| Destination photography | Reviewed local/Commons records in `app/product/destination-media-audit.ts`, with live Commons discovery for unreviewed destinations | Mixed persisted review metadata and live licensed media discovery | Accept only CC0, CC BY, CC BY-SA or public-domain files; display attribution and source. `metadata-only` means the destination still requires human image selection and must never be presented as reviewed. |

## Destination media policy

GemGo does not silently use attractive web images merely because they are available online.

The current prototype:

- requests metadata directly from the Wikimedia Commons API;
- validates `LicenseShortName` against CC0, CC BY, CC BY-SA and public-domain licences;
- rejects obvious maps, flags, logos, diagrams, signs and other unsuitable media by filename;
- scores candidates against the destination name, region and a curated search alias;
- favours landscape and higher-resolution files for travel cards;
- persists one audit record for every active catalogue ID, including review status and timestamp;
- stores source, author, licence and dimensions for the reviewed files rather than relying on an undocumented filename list;
- provides complete local reviewed galleries for Neuschwanstein Castle and Falkenstein Ruin Pfronten;
- pins reviewed Commons filenames for Fénis Castle, Torgnon, Gressoney-Saint-Jean, the Little Saint Bernard Pass and Châtillon;
- uses relevance-ranked live Commons search for the rest of the 66-location catalogue;
- exposes up to three images in compact recommendation cards and up to five in full detail views;
- displays the author, licence and Commons source link for the active image;
- falls back to a branded non-photographic state rather than using an unverified copyrighted image.

The database has a `destination_media` review model, but it is not populated for the full catalogue. The source-controlled audit deliberately marks the remaining destinations `metadata-only`: a filename-filtered Commons result is not equivalent to a human visual review. Full coverage remains incomplete until a reviewer approves a relevant landscape file for every location and the records are subsequently migrated into the database.

## Practical destination data

Each of the 66 active catalogue entries now resolves to a structured practical record with:

- access type and opening-status classification;
- seasonal scope;
- booking status;
- a price type and check date, including explicit `unknown` when no reliable current tariff was verified;
- an official or primary editorial URL;
- a `checkedAt` date and destination-specific operational warning where available.

The default record is conservative. It never converts missing information into “free”, “always open” or “no booking required”. Exact 2026 tariffs are stored only where a primary operator published them and remain paired with the current official link.

## Crowd prediction production model

GemGo enforces a strict separation between four crowd signal classes (`app/product/crowd-score.ts` and `public.crowd_signal_observations`):

1. **Observed attraction counts (`observed_poi_count`)** — real venue ticketing, pedestrian counter or parking occupancy feeds (`null` until contracted).
2. **Deterministic estimates (`deterministic_estimate`)** — transparent, reproducible rule-based score (`0–100`) combining catalogue baseline, destination seasonality, regional public holidays (Valle d’Aosta / Bavaria), day-of-week, time-of-day window and available MET Norway weather context. Confidence stays `low` when inputs fall back and never exceeds `medium` without observed POI feeds.
3. **Subjective visitor perceptions (`subjective_questionnaire`)** — post-visit feedback or survey responses; stored and displayed separately from objective counts.
4. **Future ML predictions (`ml_prediction`)** — explicitly disabled (`not_trained`) until validated attraction-level ground-truth occupancy labels exist and a model outperforms the temporal/seasonal baseline.

Every result must expose source class, timestamp and confidence. A destination should not be recommended merely because it is quiet: it must also pass quality, safety, access, compatibility and territorial-capacity gates.

## Valle d’Aosta tourism data ingestion readiness (verified 18 December 2026)

Staged ingestion types, QA parsers (`app/product/tourism-data.ts`, `scripts/audit-tourism-dataset.mjs`) and fail-closed Supabase tables (`supabase/migrations/20261218120000_tourism_data_ingestion_foundation.sql`) are ready for validated datasets:

| Source | Domain | Verified licence & terms | Observed schema & coverage | Ingestion status & constraints |
|---|---|---|---|---|
| **MONTUR** (`doi:10.5281/zenodo.14217030`) | `vehicle_flow` (NOT POI occupancy) | **CC BY 4.0** (commercial use permitted with attribution) | 3 CSVs (`tourist_flows.csv` 7.09 MB from 2019-12-04; `cluster_g.csv` 525 KB & `cluster_c.csv` 361 KB covering 2021, 14 access gates, 7 vehicle classes). QA verified `cluster_g.csv` has 8,776 rows with **147 duplicate timestamps**, **131 missing hours**, and midnight dates omitting `00:00:00`. | `ready-for-staging`. Must never be treated as attraction occupancy ground truth; requires gate/class dictionary confirmation and deduplication rule before production use. |
| **Valle d’Aosta tourism statistics / SISTAR** (`regione.vda.it/asstur/statistiche/`) | `lodging_aggregate` (contextual prior, NOT hourly) | Regional public statistics — explicit reuse terms & CSV format pending | 2007–2026 archive; public portal publishes **PDF attachments** (`/allegato.aspx?pk=...`) by sector, tourism district, origin and net occupancy. Monthly figures are provisional until annual consolidation. | `blocked-format-and-terms`. Parser preserves confidential/suppressed cells (`*`, `n.d.`) as `null` (`isSuppressed: true`). Awaiting structured CSV export and reuse confirmation from the regional statistics office. |
| **Centro Funzionale RAVDA Dataview** (`presidi2.regione.vda.it/str_dataview_download`) | `historical_weather` | Commercial reuse terms & station metadata pending | Interactive CSRF-protected web download (hourly GMT, daily, monthly, annual) plus 70-day PDF bulletins and annual agrometeo ZIPs across Zones A–D. | `blocked-terms-and-api`. Parser handles GMT timestamps, Italian decimals and station validation flags (`valid` / `suspect` / `missing`). Confirm reuse rights and UTC/DST alignment before automated ingestion. |
| **MET Norway Locationforecast 2.0** (`docs.api.met.no`) | `weather_forecast` | **CC BY 4.0** (free commercial use subject to ToS) | Live-tested for Aosta (`45.7372, 7.3206`): 91 GeoJSON timeseries steps (~9-day horizon) with `Expires` and `Last-Modified` headers. Forecast only, not historical observations. | `live-proxy-active` via `/api/weather`. |

## Validation depth

- **Data-based suggestion** — generated from structured data and documented rules.
- **Locally reviewed** — checked by a responsible territorial contributor or partner.
- **Verified Gem** — operationally tested and connected to a functioning visit/verification flow.

Coverage may be broad while validation depth grows progressively. The interface must not conceal the difference.

## Fragile-place protection

GemGo may exclude a place, restrict its visibility, hide exact coordinates, apply seasonal limits or suspend promotion. A place being little known is not sufficient reason to promote it.

## Institutional data

Production territory metrics must be aggregated and anonymised. They must not reveal an individual's movement history and should be displayed only above a sufficient sample threshold. Demonstration, estimated and observed values must remain visually and technically separable.
