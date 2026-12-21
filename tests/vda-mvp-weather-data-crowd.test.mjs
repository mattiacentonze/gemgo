import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import { parsePrompt } from "../app/lib/prompt-parser.ts";
import {
  buildCrowdAssessment,
  estimateDeterministicCrowd,
  isRegionalHoliday,
} from "../app/product/crowd-score.ts";
import { curatedScenarioFor } from "../app/product/curated-alternatives.ts";
import { BASE_VISIT_POINTS } from "../app/product/gempoints.ts";
import {
  applyPromptToPreferences,
  rankExperiences,
} from "../app/product/recommendation-engine.ts";
import {
  parseMonturClusterClassesCsv,
  parseMonturClusterGatesCsv,
  parseRavdaHistoricalWeatherCsv,
  parseVdaMonthlyTourismCsv,
  TOURISM_DATASET_REGISTRY,
} from "../app/product/tourism-data.ts";
import {
  DEFAULT_MET_NORWAY_USER_AGENT,
  MET_NORWAY_ATTRIBUTION,
  MET_NORWAY_LICENSE_URL,
  MetNorwayWeatherClient,
  selectMetNorwayForecast,
  truncateCoordinate,
} from "../app/product/weather.ts";

const source = async (path) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

const makeExperience = ({
  id,
  region = "Valle d’Aosta",
  kind = ["nature"],
  crowd = "low",
  difficulty = "easy",
  durationMinutes = 90,
  seasons = ["spring", "summer", "autumn", "winter"],
  peakSeasons = ["summer"],
  catalogueSource = "official-team",
}) => ({
  id,
  name: id,
  promise: id,
  region,
  country: region === "Bavaria" ? "Germany" : "Italy",
  kind,
  difficulty,
  latitude: region === "Bavaria" ? 47.56 : 45.73,
  longitude: region === "Bavaria" ? 10.7 : 7.32,
  travel: { walking: 15, bicycle: 15, public: 20, car: 15, mixed: 20 },
  durationMinutes,
  crowd,
  crowdWindow: "10:00–16:00",
  confidence: "Low",
  updated: "test",
  validation: "Data-based suggestion",
  imageTone: "valley",
  summary: "Test destination for Valle d'Aosta MVP checks.",
  reasons: ["Test fixture"],
  tradeoffs: [],
  comparison: {
    original: "Popular hotspot",
    reachDifference: "15m",
    advantages: [],
  },
  itinerary: [],
  mobility: [],
  localBenefit: "Local benefit",
  safety: [],
  points: BASE_VISIT_POINTS,
  seasons,
  peakSeasons,
  catalogueSource,
  crowdByHour: [],
});

const basePrefs = {
  prompt: "",
  origin: "Cogne",
  region: "Valle d’Aosta",
  maxTravelMinutes: 60,
  transport: "car",
  availableTime: "half",
  availableFrom: "09:00",
  availableTo: "13:00",
  kinds: ["nature"],
  requiredKinds: [],
  avoidCrowds: true,
  difficulty: "easy",
  needs: [],
};

// --- Task 1: Valle d'Aosta standalone pilot & multi-region preservation ---

test("Valle d'Aosta prompt aliases resolve to aosta while Bavaria remains supported", () => {
  for (const prompt of [
    "Half day easy walk near Cogne",
    "Castello a Fénis senza folla",
    "Easy village visit in Gressoney",
    "Car-free hike in Chamois",
    "Valpelline family nature",
  ]) {
    const parsed = parsePrompt(prompt);
    assert.equal(parsed.region, "aosta", `expected aosta for "${prompt}"`);
  }

  const bavariaParsed = parsePrompt("Quiet lake in Bavaria near Füssen");
  assert(
    bavariaParsed.region === "bavaria" ||
      bavariaParsed.region === "fussen_allgau",
  );
  const bavariaPrefs = applyPromptToPreferences(
    "Quiet lake in Bavaria",
    basePrefs,
  );
  assert.equal(bavariaPrefs.region, "Bavaria");
});

test("curatedScenarioFor respects the active region filter to prevent cross-region leakage", () => {
  const vdaScenario = curatedScenarioFor({
    origin: "Cogne",
    prompt: "Neuschwanstein",
    region: "Valle d’Aosta",
  });
  assert.equal(vdaScenario?.id, "cogne");
  assert.equal(vdaScenario?.region, "Valle d’Aosta");

  const blockedCrossRegion = curatedScenarioFor({
    origin: "Neuschwanstein",
    prompt: "",
    region: "Valle d’Aosta",
  });
  assert.equal(blockedCrossRegion, undefined);

  const bavariaScenario = curatedScenarioFor({
    origin: "Neuschwanstein",
    prompt: "",
    region: "Bavaria",
  });
  assert.equal(bavariaScenario?.id, "neuschwanstein");
});

test("IntegratedAppShell scopes GemDrop, trip building and default map focus to the active pilot region", async () => {
  const shell = await source("app/components/IntegratedAppShell.tsx");
  assert.match(shell, /region: defaultPreferences\.region/);
  assert.match(
    shell,
    /experience\.region === activeExperience\.region &&\s*!activeExperienceIds\.includes\(experience\.id\)/,
  );
  assert.match(shell, /REGIONAL_WEATHER_REFERENCE_POINTS/);
  assert.match(shell, /regionParam === "aosta"/);
});

test("Valle d'Aosta-only public MVP hides Bavaria across frontend, API and DB migration without deleting data", async () => {
  const catalogueSource = await source("app/product/catalogue.ts");
  assert.match(catalogueSource, /pilotRegions = \["Bavaria", "Valle d’Aosta"\]/);
  assert.match(catalogueSource, /activePublicRegions = \[\s*"Valle d’Aosta",\s*\]/);
  assert.match(catalogueSource, /activePublicRegionCodes = \["aosta"\]/);
  assert.match(catalogueSource, /publicCatalogueExperiences/);
  assert.match(catalogueSource, /publicAllExperiences/);

  const official = JSON.parse(await source("app/data/destinations.json"));
  const vdaEntries = official.destinations.filter((d) => d.region === "Valle d'Aosta");
  assert.equal(vdaEntries.length, 120);
  assert.equal(official.destinations.filter((d) => d.region === "Bavaria").length, 25);
  assert.equal(new Set(vdaEntries.map((d) => d.id)).size, 120);
  const sourcesJson = JSON.parse(await source("app/data/vda-sources.json"));
  assert.equal(sourcesJson.totalLocations, 120);
  assert.equal(sourcesJson.sources.length, 120);
  await access(new URL("../docs/vda-locations-sources.md", import.meta.url));

  const gemsApi = await source("app/api/gems/route.ts");
  assert.match(gemsApi, /activePublicRegionCodes/);

  const contributionForm = await source("app/components/GemContributionForm.tsx");
  assert.match(contributionForm, /activePublicRegionCodes/);

  const migration = await source(
    "supabase/migrations/20261218130000_vda_mvp_public_region_visibility.sql",
  );
  assert.match(migration, /create table if not exists public\.pilot_regions/);
  assert.match(migration, /\('aosta', 'Valle d’Aosta', true\)/);
  assert.match(migration, /\('bavaria', 'Bavaria', false\)/);
  assert.match(migration, /accommodation_records_public_read/);
  assert.match(migration, /destination_content_public_read/);
  assert.match(migration, /destination_media_public_read/);
  assert.doesNotMatch(migration, /delete from/i);
});

// --- Task 2: MET Norway Locationforecast proxy & weather integration ---

test("MET Norway client truncates coordinates to 4 decimals, sends User-Agent, caches until Expires and revalidates with If-Modified-Since", async () => {
  assert.equal(truncateCoordinate(45.737289123), 45.7373);
  assert.equal(truncateCoordinate(7.3206111), 7.3206);

  let now = Date.parse("2026-12-18T15:00:00Z");
  const requests = [];
  const samplePayload = {
    type: "Feature",
    properties: {
      meta: { updated_at: "2026-12-18T14:30:00Z" },
      timeseries: [
        {
          time: "2026-12-18T15:00:00Z",
          data: {
            instant: {
              details: {
                air_temperature: 4.5,
                wind_speed: 3.1,
                cloud_area_fraction: 60,
                relative_humidity: 78,
              },
            },
            next_1_hours: {
              summary: { symbol_code: "heavyrain" },
              details: { precipitation_amount: 3.2 },
            },
          },
        },
        {
          time: "2026-12-19T09:00:00Z",
          data: {
            instant: {
              details: {
                air_temperature: 2.0,
                wind_speed: 1.5,
                cloud_area_fraction: 20,
              },
            },
            next_1_hours: {
              summary: { symbol_code: "clearsky_day" },
              details: { precipitation_amount: 0.0 },
            },
          },
        },
      ],
    },
  };

  const mockFetch = async (url, init) => {
    requests.push({ url, headers: init?.headers ?? {} });
    if (requests.length === 1) {
      return new Response(JSON.stringify(samplePayload), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          Expires: "Fri, 18 Dec 2026 15:30:00 GMT",
          "Last-Modified": "Fri, 18 Dec 2026 14:45:00 GMT",
        },
      });
    }
    return new Response(null, {
      status: 304,
      headers: {
        Expires: "Fri, 18 Dec 2026 16:00:00 GMT",
        "Last-Modified": "Fri, 18 Dec 2026 14:45:00 GMT",
      },
    });
  };

  const client = new MetNorwayWeatherClient({
    fetchImpl: mockFetch,
    now: () => now,
  });

  // First call: cache miss, truncates 6-decimal coords to 4 decimals
  const first = await client.getWeather({
    lat: 45.737289,
    lon: 7.320612,
    locationLabel: "Aosta",
  });
  assert.equal(first.cacheStatus, "miss");
  assert.equal(requests.length, 1);
  assert.match(requests[0].url, /lat=45\.7373&lon=7\.3206/);
  assert.equal(requests[0].headers["User-Agent"], DEFAULT_MET_NORWAY_USER_AGENT);
  assert.equal(first.weather.source, "live");
  assert.equal(first.weather.provider, "met-norway");
  assert.equal(first.weather.attribution, MET_NORWAY_ATTRIBUTION);
  assert.equal(first.weather.licenseUrl, MET_NORWAY_LICENSE_URL);
  assert.equal(first.weather.precipitationRisk, "high");
  assert.equal(first.weather.precipitationMm, 3.2);

  // Second call before Expires: served from cache without hitting upstream
  now += 10 * 60 * 1000;
  const second = await client.getWeather({
    lat: 45.737289,
    lon: 7.320612,
    startsAt: "2026-12-19T09:00:00Z",
    locationLabel: "Aosta",
  });
  assert.equal(second.cacheStatus, "hit");
  assert.equal(requests.length, 1);
  assert.equal(second.weather.source, "forecast");
  assert.equal(second.weather.precipitationRisk, "none");

  // Third call after Expires: sends exact If-Modified-Since and handles 304
  now += 25 * 60 * 1000;
  const third = await client.getWeather({
    lat: 45.737289,
    lon: 7.320612,
    locationLabel: "Aosta",
  });
  assert.equal(third.cacheStatus, "revalidated");
  assert.equal(requests.length, 2);
  assert.equal(
    requests[1].headers["If-Modified-Since"],
    "Fri, 18 Dec 2026 14:45:00 GMT",
  );

  // Date beyond MET Norway horizon returns honest unavailable fallback
  const beyond = selectMetNorwayForecast(samplePayload, {
    startsAt: "2027-01-25T10:00:00Z",
    nowMs: now,
  });
  assert.equal(beyond.source, "unavailable");
  assert.equal(beyond.fallbackReason, "beyond-forecast-horizon");
});

test("MET Norway client backs off on 429 and degrades gracefully on upstream failure", async () => {
  let now = Date.parse("2026-12-18T15:00:00Z");
  let callCount = 0;
  const client = new MetNorwayWeatherClient({
    fetchImpl: async () => {
      callCount += 1;
      return new Response("throttled", {
        status: 429,
        headers: { "Retry-After": "120" },
      });
    },
    now: () => now,
  });

  const first = await client.getWeather({ lat: 45.7372, lon: 7.3206 });
  assert.equal(first.cacheStatus, "throttled");
  assert.equal(first.weather.source, "unavailable");
  assert.equal(callCount, 1);

  // Within Retry-After window: does NOT call upstream again
  now += 30_000;
  const second = await client.getWeather({ lat: 45.7372, lon: 7.3206 });
  assert.equal(second.cacheStatus, "throttled");
  assert.equal(callCount, 1);
});

test("adverse MET Norway weather shifts recommendations toward culture over exposed hiking", () => {
  const hiking = makeExperience({
    id: "vda-hike",
    kind: ["nature", "hiking"],
    crowd: "low",
  });
  const museum = makeExperience({
    id: "vda-museum",
    kind: ["nature", "culture", "museum"],
    crowd: "low",
  });

  const rainyRanked = rankExperiences([hiking, museum], basePrefs, {
    origin: null,
    weather: {
      source: "forecast",
      provider: "met-norway",
      temperature: 6,
      precipitationMm: 2.6,
      precipitationRisk: "high",
      symbolCode: "heavyrain",
    },
  });
  assert.equal(rainyRanked[0].experience.id, "vda-museum");
  assert(
    rainyRanked[0].reasons.some((reason) =>
      reason.toLowerCase().includes("wet or windy"),
    ),
  );
});

// --- Task 3: Tourism data ingestion readiness ---

test("dataset registry records provenance, licences and explicitly bars non-POI sources as occupancy ground truth", () => {
  assert.equal(TOURISM_DATASET_REGISTRY.length, 4);
  const montur = TOURISM_DATASET_REGISTRY.find(
    (entry) => entry.id === "montur-zenodo-14217030",
  );
  const vdaStats = TOURISM_DATASET_REGISTRY.find(
    (entry) => entry.id === "vda-asstur-statistics",
  );
  const ravda = TOURISM_DATASET_REGISTRY.find(
    (entry) => entry.id === "ravda-dataview-weather",
  );

  assert.equal(montur?.license, "CC BY 4.0");
  assert.equal(montur?.domain, "vehicle_flow");
  assert.equal(montur?.canBeUsedAsPoiGroundTruth, false);

  assert.equal(vdaStats?.domain, "lodging_aggregate");
  assert.equal(vdaStats?.canBeUsedAsPoiGroundTruth, false);
  assert.equal(vdaStats?.ingestionStatus, "blocked-format-and-terms");

  assert.equal(ravda?.domain, "historical_weather");
  assert.equal(ravda?.canBeUsedAsPoiGroundTruth, false);
});

test("MONTUR parser handles midnight timestamps, duplicates, gaps and keeps vehicle flows distinct from POI occupancy", () => {
  const sampleCsv = [
    "datehour,g101,g102",
    "2021-01-01,10,4",
    "2021-01-01 01:00:00,12,NA",
    "2021-01-01 01:00:00,12,5",
    "2021-01-01 04:00:00,20,8",
  ].join("\n");

  const { observations, qa } = parseMonturClusterGatesCsv(sampleCsv, {
    recordedAt: "2026-12-18T12:00:00Z",
  });
  assert.equal(qa.rowCount, 4);
  assert.equal(qa.uniqueTimestampCount, 3);
  assert.equal(qa.duplicateTimestampCount, 1);
  assert.equal(qa.missingHourGaps, 2); // 02:00 and 03:00 missing
  assert.equal(qa.missingCellCount, 1); // NA preserved as null, not fabricated
  assert.equal(observations[0].observedAtUtc, "2021-01-01T00:00:00Z");
  assert.equal(observations[0].domain, "vehicle_flow");
  assert.equal(observations[0].isPoiOccupancyGroundTruth, false);
  assert.equal(observations[3].vehicleCount, null);

  const classesCsv = "datehour,c0,c1\n2021-01-01,2,5\n";
  const classesParsed = parseMonturClusterClassesCsv(classesCsv);
  assert.equal(classesParsed.observations[0].vehicleClass, "c0");
  assert.equal(classesParsed.observations[0].gateCode, null);
});

test("Valle d'Aosta monthly tourism parser preserves suppressed cells as null and never produces hourly records", () => {
  const csv = [
    "year;month;area;arrivals;nights;occupancy_rate;provisional",
    "2025;8;Monte Bianco;48210;195400;71,5;true",
    "2025;8;Piccolo Comune;*;*;*;true",
  ].join("\n");

  const { records, qa } = parseVdaMonthlyTourismCsv(csv);
  assert.equal(qa.suppressedCellCount, 1);
  assert.equal(records.length, 2);
  assert.equal(records[0].granularity, "monthly");
  assert.equal(records[0].isHourlyObservation, false);
  assert.equal(records[0].isPoiOccupancyGroundTruth, false);
  assert.equal(records[0].arrivals, 48210);
  assert.equal(records[0].netOccupancyPct, 71.5);
  assert.equal(records[1].isSuppressed, true);
  assert.equal(records[1].arrivals, null);
  assert.equal(records[1].nights, null);
  assert.equal(records[1].confidence, "low");
});

test("RAVDA historical weather parser handles Italian decimals, GMT timestamps and validation flags", () => {
  const csv = [
    "data_ora;codice_stazione;nome_stazione;temperatura;precipitazione;vento_ms;validazione",
    "2025-07-15 12:00:00;ST001;Aosta Piazza Plouves;26,4;0,0;2,1;valido",
    "2025-07-15 13:00:00;ST001;Aosta Piazza Plouves;;1,2;3,5;sospetto",
  ].join("\n");

  const { observations, qa } = parseRavdaHistoricalWeatherCsv(csv);
  assert.equal(qa.readyForStaging, true);
  assert.equal(qa.missingCellCount, 1);
  assert.equal(observations[0].temperatureC, 26.4);
  assert.equal(observations[0].validationFlag, "valid");
  assert.equal(observations[0].confidence, "high");
  assert.equal(observations[1].temperatureC, null);
  assert.equal(observations[1].validationFlag, "suspect");
  assert.equal(observations[1].confidence, "low");
});

test("tourism ingestion SQL migration enforces RLS and separates domains cleanly", async () => {
  const sql = await source(
    "supabase/migrations/20261218120000_tourism_data_ingestion_foundation.sql",
  );
  for (const table of [
    "public.data_source_registry",
    "public.tourism_ingestion_runs",
    "public.vehicle_flow_observations",
    "public.regional_tourism_context",
    "public.historical_weather_observations",
    "public.crowd_signal_observations",
  ]) {
    assert.match(sql, new RegExp(`alter table ${table.replace(".", "\\.")} enable row level security`));
  }
  assert.match(sql, /'observed_poi_count'/);
  assert.match(sql, /'subjective_feedback'/);
  assert.match(sql, /'deterministic_estimate'/);
  assert.match(sql, /'ml_prediction'/);
  assert.match(sql, /can_be_used_as_poi_ground_truth/);
});

// --- Task 4: Deterministic CrowdScore audit & separation of signal classes ---

test("deterministic CrowdScore adjusts for holiday, peak season, time-of-day and weather, with transparent fallbacks", () => {
  const castle = makeExperience({
    id: "vda-fenis",
    region: "Valle d’Aosta",
    kind: ["culture", "castle"],
    crowd: "moderate",
    seasons: ["spring", "summer", "autumn", "winter"],
    peakSeasons: ["summer"],
  });

  // Ferragosto (Aug 15) midday peak summer + rainy weather pushing visitors indoors
  assert.equal(isRegionalHoliday(new Date("2026-08-15T12:00:00"), "Valle d’Aosta"), true);
  const peakHoliday = buildCrowdAssessment(castle, {
    visitDateTime: "2026-08-15T12:00",
    weather: {
      source: "forecast",
      provider: "met-norway",
      temperature: 14,
      precipitationMm: 2.2,
      precipitationRisk: "high",
    },
  });
  assert.equal(peakHoliday.effectiveLevel, "high");
  assert.equal(peakHoliday.activeSourceClass, "deterministic_estimate");
  assert.equal(peakHoliday.confidence, "medium");
  assert.equal(peakHoliday.observed, null);
  assert.equal(peakHoliday.mlPrediction.status, "not_trained");

  // Off-peak weekday early morning with dry weather
  const offPeakMorning = estimateDeterministicCrowd(castle, {
    visitDateTime: "2026-11-10T08:00",
    weather: {
      source: "forecast",
      provider: "met-norway",
      temperature: 9,
      precipitationMm: 0,
      precipitationRisk: "none",
    },
  });
  assert(offPeakMorning.score < peakHoliday.estimated.score);
  assert.equal(offPeakMorning.level, "low");
  assert.equal(offPeakMorning.fallbackUsed, false);

  // Missing date and unavailable weather: honest low-confidence fallback
  const fallback = buildCrowdAssessment(castle, {
    weather: { source: "unavailable" },
  });
  assert.equal(fallback.estimated.fallbackUsed, true);
  assert.equal(fallback.confidence, "low");
  assert(fallback.estimated.fallbackReasons.includes("no-visit-date-selected"));
  assert(fallback.estimated.fallbackReasons.includes("weather-unavailable"));
});

test("CrowdAssessment strictly separates observed counts, subjective questionnaires, estimates and disabled ML", () => {
  const place = makeExperience({ id: "vda-chamois", crowd: "low" });
  const withSubjectiveOnly = buildCrowdAssessment(place, {
    subjective: {
      signalClass: "subjective_questionnaire",
      sampleSize: 12,
      perceivedLevel: "high",
      updatedAt: "2026-12-18T10:00:00Z",
      note: "Pilot visitor survey perception",
    },
  });
  // Subjective feedback does NOT overwrite observed or deterministic estimate
  assert.equal(withSubjectiveOnly.observed, null);
  assert.equal(withSubjectiveOnly.activeSourceClass, "deterministic_estimate");
  assert.equal(withSubjectiveOnly.effectiveLevel, "low");
  assert.equal(withSubjectiveOnly.subjective?.perceivedLevel, "high");
  assert.equal(withSubjectiveOnly.mlPrediction.status, "not_trained");
});

test("Valle d'Aosta hero WebP assets exist on disk and public UI copy has no stale multi-region leakage", async () => {
  const requiredAssets = [
    "public/assets/aymavilles-castle-main.webp",
    "public/assets/aymavilles-castle-view.webp",
    "public/assets/aymavilles-castle-panorama.webp",
    "public/assets/fenis-castle-panorama.webp",
    "public/assets/fenis-castle-main.webp",
    "public/assets/fenis-castle-winter.webp",
    "public/assets/chatillon-gamba-park.webp",
    "public/assets/chatillon-valley-ussel.webp",
    "public/assets/chatillon-castello-gamba.webp",
    "public/assets/gressoney-castel-savoia.webp",
    "public/assets/torgnon-plateau.webp",
  ];
  for (const asset of requiredAssets) {
    await access(new URL(`../${asset}`, import.meta.url));
  }

  const photo = await source("app/components/DestinationPhoto.tsx");
  assert.match(photo, /\/assets\/fenis-castle-panorama\.webp/);
  assert.match(photo, /\/assets\/chatillon-gamba-park\.webp/);
  assert.match(photo, /\/assets\/gressoney-castel-savoia\.webp/);
  assert.match(photo, /\/assets\/torgnon-plateau\.webp/);
  assert.doesNotMatch(photo, /thumb\/3\/3c\/F%C3%A9nis_Castle\.jpg/);
  assert.doesNotMatch(photo, /thumb\/e\/e1\/Ch%C3%A2tillon_vista/);

  const panUiSource = await source("app/i18n/pan-ui.ts");
  assert.doesNotMatch(panUiSource, /66-place|66 luoghi|66 Einträgen|66 sites|66 lokacij/);

  const catalogsSource = await source("app/i18n/catalogs.ts");
  assert.doesNotMatch(catalogsSource, /Public MVP · Bavaria/);
  assert.doesNotMatch(catalogsSource, /public pilot destinations across Bavaria/);

  const heroMap = await source("app/components/HeroAlpineMap.tsx");
  assert.match(heroMap, /VALLE D’AOSTA/);
  assert.doesNotMatch(heroMap, /label: "GERMANY"|label: "AUSTRIA"|label: "SLOVENIA"/);
});
