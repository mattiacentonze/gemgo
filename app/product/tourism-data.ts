export type TourismDataSourceId =
  | "montur-zenodo-14217030"
  | "vda-asstur-statistics"
  | "ravda-dataview-weather"
  | "met-norway-locationforecast"
  | "vda-poi-counters";

export type ObservationDomain =
  | "vehicle_flow"
  | "lodging_aggregate"
  | "historical_weather"
  | "weather_forecast"
  | "poi_occupancy"
  | "subjective_feedback";

export type TemporalGranularity =
  | "10min"
  | "hourly"
  | "daily"
  | "monthly"
  | "seasonal"
  | "annual";

export type SpatialGranularity =
  | "access_gate"
  | "weather_station"
  | "municipality"
  | "tourism_district"
  | "region"
  | "point_of_interest";

export type SignalConfidence = "low" | "medium" | "high";

export type LicenseStatus =
  | "verified-commercial-ok"
  | "requires-reuse-confirmation"
  | "unavailable";

export type IngestionReadinessStatus =
  | "ready-for-staging"
  | "live-proxy-active"
  | "blocked-format-and-terms"
  | "blocked-terms-and-api"
  | "not-contracted";

export type DataProvenance = {
  sourceId: TourismDataSourceId;
  datasetArtifact: string;
  license: string;
  attribution: string;
  recordedAt: string;
  notes?: string;
};

export type DatasetRegistryEntry = {
  id: TourismDataSourceId;
  name: string;
  domain: ObservationDomain;
  url: string;
  doi?: string;
  license: string;
  licenseStatus: LicenseStatus;
  commercialUseAllowed: boolean | "pending-confirmation";
  attribution: string;
  temporalGranularity: TemporalGranularity[];
  spatialGranularity: SpatialGranularity;
  temporalCoverage: string;
  geographicalCoverage: string;
  formats: string[];
  canBeUsedAsPoiGroundTruth: boolean;
  ingestionStatus: IngestionReadinessStatus;
  verifiedAt: string;
  knownCaveats: string[];
};

export const TOURISM_DATASET_REGISTRY: readonly DatasetRegistryEntry[] = [
  {
    id: "montur-zenodo-14217030",
    name: "MONTUR Project: Tourist flows (University of Aosta Valley / CT-TEM UNIVDA)",
    domain: "vehicle_flow",
    url: "https://doi.org/10.5281/zenodo.14217030",
    doi: "10.5281/zenodo.14217030",
    license: "CC BY 4.0",
    licenseStatus: "verified-commercial-ok",
    commercialUseAllowed: true,
    attribution:
      "MONTUR Project (University of Aosta Valley — Dept. of Economics and Political Sciences & CT-TEM UNIVDA), Zenodo doi:10.5281/zenodo.14217030 (CC BY 4.0)",
    temporalGranularity: ["hourly"],
    spatialGranularity: "access_gate",
    temporalCoverage:
      "tourist_flows.csv starts 2019-12-04; cluster_g.csv and cluster_c.csv cover 2021-01-01 to 2021-12-31",
    geographicalCoverage:
      "Valle d’Aosta — 14 road access gates (g101, g102, g130, g131, g241–g244, g300, g2060–g2064) and 7 vehicle classes (c0–c6)",
    formats: [
      "tourist_flows.csv (7.09 MB)",
      "cluster_g.csv (525 KB)",
      "cluster_c.csv (361 KB)",
    ],
    canBeUsedAsPoiGroundTruth: false,
    ingestionStatus: "ready-for-staging",
    verifiedAt: "2026-12-18",
    knownCaveats: [
      "Vehicle-flow counts at road gates, NOT attraction occupancy or person counts.",
      "cluster_g.csv (8,776 rows) contains 147 duplicate hourly timestamps and 131 missing hours in 2021; midnight rows omit '00:00:00'.",
      "Gate codes and vehicle classes require mapping metadata from the MONTUR publication before territorial display.",
      "Historical archive (2019–2021); contact authors for recent updates.",
    ],
  },
  {
    id: "vda-asstur-statistics",
    name: "Regione autonoma Valle d’Aosta — Statistiche flussi turistici / SISTAR",
    domain: "lodging_aggregate",
    url: "https://www.regione.vda.it/asstur/statistiche/",
    license: "Regional public statistics — explicit reuse terms & CSV format pending",
    licenseStatus: "requires-reuse-confirmation",
    commercialUseAllowed: "pending-confirmation",
    attribution:
      "Regione autonoma Valle d’Aosta — Assessorato Turismo, Sport e Commercio / SISTAR",
    temporalGranularity: ["monthly", "seasonal", "annual"],
    spatialGranularity: "tourism_district",
    temporalCoverage: "Archive 2007–2026 (monthly provisional, annual consolidated)",
    geographicalCoverage:
      "Valle d’Aosta — regional total and tourism districts (comprensori turistici)",
    formats: ["PDF attachments (/allegato.aspx?pk=...) on public portal; CSV requested"],
    canBeUsedAsPoiGroundTruth: false,
    ingestionStatus: "blocked-format-and-terms",
    verifiedAt: "2026-12-18",
    knownCaveats: [
      "Contextual monthly/seasonal/annual lodging arrivals, nights and net occupancy only — NEVER hourly or attraction-level observations.",
      "Public web pages publish PDF tables rather than machine-readable CSV; request structured CSV export with suppression flags from regional statistics office.",
      "Monthly figures are provisional and subject to annual consolidation; statistically confidential cells must remain null/suppressed.",
    ],
  },
  {
    id: "ravda-dataview-weather",
    name: "Centro Funzionale RAVDA — Dataview observed weather stations",
    domain: "historical_weather",
    url: "https://presidi2.regione.vda.it/str_dataview_download",
    license: "RAVDA public portal — commercial reuse terms & metadata pending",
    licenseStatus: "requires-reuse-confirmation",
    commercialUseAllowed: "pending-confirmation",
    attribution: "Centro Funzionale — Regione autonoma Valle d’Aosta",
    temporalGranularity: ["10min", "hourly", "daily", "monthly", "annual"],
    spatialGranularity: "weather_station",
    temporalCoverage:
      "Interactive station archive plus pre-packaged daily bulletins (last 70 days) and annual agrometeo zips",
    geographicalCoverage:
      "Valle d’Aosta regional meteorological, snow-gauge and hydrometric station network (Zones A–D)",
    formats: ["Interactive web download (CSRF-protected), CSV/ZIP packages, PDF bulletins"],
    canBeUsedAsPoiGroundTruth: false,
    ingestionStatus: "blocked-terms-and-api",
    verifiedAt: "2026-12-18",
    knownCaveats: [
      "Interactive download portal uses session CSRF tokens rather than a documented public REST API.",
      "Hourly timestamps are published in GMT; reconcile UTC/DST and station validation flags before feature joins.",
      "Verify commercial reuse rights, station coordinates and missing-value codes before automated production ingestion.",
    ],
  },
  {
    id: "met-norway-locationforecast",
    name: "MET Norway Locationforecast 2.0 (compact)",
    domain: "weather_forecast",
    url: "https://docs.api.met.no/doc/TermsOfService",
    license: "CC BY 4.0",
    licenseStatus: "verified-commercial-ok",
    commercialUseAllowed: true,
    attribution: "Data from MET Norway (CC BY 4.0)",
    temporalGranularity: ["hourly"],
    spatialGranularity: "point_of_interest",
    temporalCoverage: "Forward forecast horizon (~9 days; 1h steps near-term, 6h steps medium-range)",
    geographicalCoverage: "Global (verified live for Valle d’Aosta and Bavaria coordinates)",
    formats: ["GeoJSON (Locationforecast 2.0 compact)"],
    canBeUsedAsPoiGroundTruth: false,
    ingestionStatus: "live-proxy-active",
    verifiedAt: "2026-12-18",
    knownCaveats: [
      "Forecast API only — not a historical observation archive.",
      "Requires server-side proxy with identifiable User-Agent, <=4 decimal coordinates, Expires caching and If-Modified-Since revalidation.",
    ],
  },
] as const;

export type VehicleFlowObservation = {
  domain: "vehicle_flow";
  isPoiOccupancyGroundTruth: false;
  observedAtUtc: string;
  granularity: "hourly";
  region: "Valle d’Aosta";
  gateCode: string | null;
  vehicleClass: string | null;
  vehicleCount: number | null;
  confidence: SignalConfidence;
  provenance: DataProvenance;
};

export type RegionalTourismContextRecord = {
  domain: "lodging_aggregate";
  isHourlyObservation: false;
  isPoiOccupancyGroundTruth: false;
  region: "Valle d’Aosta" | "Bavaria";
  areaName: string;
  areaCode: string | null;
  year: number;
  month: number | null;
  granularity: "monthly" | "seasonal" | "annual";
  arrivals: number | null;
  nights: number | null;
  netOccupancyPct: number | null;
  isProvisional: boolean;
  isSuppressed: boolean;
  confidence: SignalConfidence;
  provenance: DataProvenance;
};

export type HistoricalWeatherObservation = {
  domain: "historical_weather";
  isPoiOccupancyGroundTruth: false;
  observedAtUtc: string;
  granularity: "10min" | "hourly" | "daily";
  stationId: string;
  stationName: string | null;
  temperatureC: number | null;
  precipitationMm: number | null;
  windSpeedMs: number | null;
  snowDepthCm: number | null;
  validationFlag: "valid" | "suspect" | "missing" | "unverified";
  confidence: SignalConfidence;
  provenance: DataProvenance;
};

export type DatasetQaReport = {
  sourceId: TourismDataSourceId;
  artifact: string;
  domain: ObservationDomain;
  granularity: TemporalGranularity;
  rowCount: number;
  uniqueTimestampCount: number;
  duplicateTimestampCount: number;
  missingHourGaps: number;
  missingCellCount: number;
  suppressedCellCount: number;
  minTimestamp: string | null;
  maxTimestamp: string | null;
  columns: string[];
  warnings: string[];
  readyForStaging: boolean;
};

const SUPPRESSED_TOKENS = new Set([
  "*",
  "**",
  "s",
  "n.d.",
  "nd",
  "n/a",
  "na",
  "null",
  "nan",
  "-",
  "..",
  "...",
]);

const splitCsvLine = (line: string, delimiter: "," | ";"): string[] => {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let index = 0; index < line.length; index += 1) {
    const ch = line[index];
    if (ch === '"') {
      if (inQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
};

const detectDelimiter = (headerLine: string): "," | ";" =>
  (headerLine.match(/;/g)?.length ?? 0) > (headerLine.match(/,/g)?.length ?? 0)
    ? ";"
    : ",";

/**
 * Normalizes MONTUR timestamps such as "2021-01-01" (midnight without time)
 * or "2021-01-01 01:00:00" into canonical ISO-8601 UTC strings.
 */
export const normalizeMonturTimestamp = (raw: string): string | null => {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T00:00:00Z`;
  }
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    const normalized = trimmed.replace(" ", "T");
    const withSeconds =
      normalized.length === 16 ? `${normalized}:00` : normalized;
    return `${withSeconds}Z`;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
};

const parseNullableNonNegativeInt = (
  raw: string | undefined,
): { value: number | null; suppressed: boolean; missing: boolean } => {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return { value: null, suppressed: false, missing: true };
  const lowered = trimmed.toLowerCase();
  if (SUPPRESSED_TOKENS.has(lowered)) {
    return {
      value: null,
      suppressed: lowered === "*" || lowered === "**" || lowered === "s",
      missing: true,
    };
  }
  const normalized = trimmed.replace(/\s+/g, "").replace(/\.(?=\d{3}\b)/g, "");
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return { value: null, suppressed: false, missing: true };
  }
  return { value: Math.round(numeric), suppressed: false, missing: false };
};

const parseNullableNumber = (
  raw: string | undefined,
): { value: number | null; suppressed: boolean; missing: boolean } => {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return { value: null, suppressed: false, missing: true };
  const lowered = trimmed.toLowerCase();
  if (SUPPRESSED_TOKENS.has(lowered)) {
    return {
      value: null,
      suppressed: lowered === "*" || lowered === "**" || lowered === "s",
      missing: true,
    };
  }
  const normalized = trimmed.replace(",", ".");
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric)) {
    return { value: null, suppressed: false, missing: true };
  }
  return { value: numeric, suppressed: false, missing: false };
};

const countHourlyGaps = (uniqueIsoTimestamps: string[]) => {
  if (uniqueIsoTimestamps.length < 2) return 0;
  const sorted = [...uniqueIsoTimestamps]
    .map((timestamp) => Date.parse(timestamp))
    .filter(Number.isFinite)
    .sort((first, second) => first - second);
  let gaps = 0;
  for (let index = 1; index < sorted.length; index += 1) {
    const diffHours = Math.round((sorted[index] - sorted[index - 1]) / 3_600_000);
    if (diffHours > 1) gaps += diffHours - 1;
  }
  return gaps;
};

const parseMonturMatrixCsv = (
  csvText: string,
  options: {
    artifact: string;
    mode: "gates" | "classes";
    recordedAt?: string;
  },
): { observations: VehicleFlowObservation[]; qa: DatasetQaReport } => {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const warnings: string[] = [];

  if (lines.length < 2) {
    return {
      observations: [],
      qa: {
        sourceId: "montur-zenodo-14217030",
        artifact: options.artifact,
        domain: "vehicle_flow",
        granularity: "hourly",
        rowCount: 0,
        uniqueTimestampCount: 0,
        duplicateTimestampCount: 0,
        missingHourGaps: 0,
        missingCellCount: 0,
        suppressedCellCount: 0,
        minTimestamp: null,
        maxTimestamp: null,
        columns: [],
        warnings: ["CSV has no data rows."],
        readyForStaging: false,
      },
    };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = splitCsvLine(lines[0], delimiter);
  const timestampIndex = headers.findIndex(
    (column) => column.toLowerCase() === "datehour",
  );
  if (timestampIndex < 0) {
    warnings.push("Missing required 'datehour' timestamp column.");
  }

  const valueColumns = headers
    .map((name, index) => ({ name, index }))
    .filter(({ index }) => index !== timestampIndex);

  const expectedPattern = options.mode === "gates" ? /^g\d+$/i : /^c\d+$/i;
  const unexpectedColumns = valueColumns
    .map((column) => column.name)
    .filter((name) => !expectedPattern.test(name));
  if (unexpectedColumns.length > 0) {
    warnings.push(
      `Unexpected columns for ${options.mode} schema: ${unexpectedColumns.join(", ")}`,
    );
  }

  const recordedAt = options.recordedAt ?? new Date().toISOString();
  const provenance: DataProvenance = {
    sourceId: "montur-zenodo-14217030",
    datasetArtifact: options.artifact,
    license: "CC BY 4.0",
    attribution:
      "MONTUR Project (University of Aosta Valley & CT-TEM UNIVDA), doi:10.5281/zenodo.14217030",
    recordedAt,
    notes: "Road-gate vehicle-flow counts; not attraction occupancy ground truth.",
  };

  const seenTimestamps = new Set<string>();
  let duplicateTimestampCount = 0;
  let missingCellCount = 0;
  let invalidTimestampCount = 0;
  let minTimestamp: string | null = null;
  let maxTimestamp: string | null = null;
  const observations: VehicleFlowObservation[] = [];

  for (let rowIndex = 1; rowIndex < lines.length; rowIndex += 1) {
    const cells = splitCsvLine(lines[rowIndex], delimiter);
    const rawTimestamp = timestampIndex >= 0 ? cells[timestampIndex] ?? "" : "";
    const iso = normalizeMonturTimestamp(rawTimestamp);
    if (!iso) {
      invalidTimestampCount += 1;
      continue;
    }
    if (seenTimestamps.has(iso)) {
      duplicateTimestampCount += 1;
    } else {
      seenTimestamps.add(iso);
    }
    if (!minTimestamp || iso < minTimestamp) minTimestamp = iso;
    if (!maxTimestamp || iso > maxTimestamp) maxTimestamp = iso;

    for (const column of valueColumns) {
      const parsed = parseNullableNonNegativeInt(cells[column.index]);
      if (parsed.missing) missingCellCount += 1;
      observations.push({
        domain: "vehicle_flow",
        isPoiOccupancyGroundTruth: false,
        observedAtUtc: iso,
        granularity: "hourly",
        region: "Valle d’Aosta",
        gateCode: options.mode === "gates" ? column.name : null,
        vehicleClass: options.mode === "classes" ? column.name : null,
        vehicleCount: parsed.value,
        confidence: parsed.missing ? "low" : "medium",
        provenance,
      });
    }
  }

  if (invalidTimestampCount > 0) {
    warnings.push(`Skipped ${invalidTimestampCount} rows with unparseable timestamps.`);
  }
  if (duplicateTimestampCount > 0) {
    warnings.push(
      `Detected ${duplicateTimestampCount} duplicate hourly timestamps; deduplication rule required before production load.`,
    );
  }
  const missingHourGaps = countHourlyGaps([...seenTimestamps]);
  if (missingHourGaps > 0) {
    warnings.push(
      `Detected ${missingHourGaps} missing hourly slots within the covered range; missing hours are left unobserved.`,
    );
  }

  return {
    observations,
    qa: {
      sourceId: "montur-zenodo-14217030",
      artifact: options.artifact,
      domain: "vehicle_flow",
      granularity: "hourly",
      rowCount: lines.length - 1,
      uniqueTimestampCount: seenTimestamps.size,
      duplicateTimestampCount,
      missingHourGaps,
      missingCellCount,
      suppressedCellCount: 0,
      minTimestamp,
      maxTimestamp,
      columns: headers,
      warnings,
      readyForStaging: timestampIndex >= 0 && seenTimestamps.size > 0,
    },
  };
};

export const parseMonturClusterGatesCsv = (
  csvText: string,
  options: { artifact?: string; recordedAt?: string } = {},
) =>
  parseMonturMatrixCsv(csvText, {
    artifact: options.artifact ?? "cluster_g.csv",
    mode: "gates",
    recordedAt: options.recordedAt,
  });

export const parseMonturClusterClassesCsv = (
  csvText: string,
  options: { artifact?: string; recordedAt?: string } = {},
) =>
  parseMonturMatrixCsv(csvText, {
    artifact: options.artifact ?? "cluster_c.csv",
    mode: "classes",
    recordedAt: options.recordedAt,
  });

export const parseVdaMonthlyTourismCsv = (
  csvText: string,
  options: { artifact?: string; recordedAt?: string } = {},
): { records: RegionalTourismContextRecord[]; qa: DatasetQaReport } => {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const artifact = options.artifact ?? "vda-monthly-tourism.csv";
  const warnings: string[] = [];

  if (lines.length < 2) {
    return {
      records: [],
      qa: {
        sourceId: "vda-asstur-statistics",
        artifact,
        domain: "lodging_aggregate",
        granularity: "monthly",
        rowCount: 0,
        uniqueTimestampCount: 0,
        duplicateTimestampCount: 0,
        missingHourGaps: 0,
        missingCellCount: 0,
        suppressedCellCount: 0,
        minTimestamp: null,
        maxTimestamp: null,
        columns: [],
        warnings: ["CSV has no data rows."],
        readyForStaging: false,
      },
    };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = splitCsvLine(lines[0], delimiter);
  const lower = headers.map((header) => header.toLowerCase());
  const indexOf = (...candidates: string[]) =>
    lower.findIndex((header) => candidates.includes(header));

  const yearIdx = indexOf("year", "anno");
  const monthIdx = indexOf("month", "mese");
  const areaIdx = indexOf("area", "area_name", "comprensorio", "comune", "municipality");
  const areaCodeIdx = indexOf("area_code", "codice_area", "codice_comune");
  const arrivalsIdx = indexOf("arrivals", "arrivi");
  const nightsIdx = indexOf("nights", "presenze");
  const occupancyIdx = indexOf("occupancy_rate", "net_occupancy_pct", "tasso_occupazione");
  const provisionalIdx = indexOf("provisional", "provvisorio");
  const suppressedIdx = indexOf("suppressed", "oscurato", "riservato");

  if (yearIdx < 0 || areaIdx < 0 || (arrivalsIdx < 0 && nightsIdx < 0)) {
    warnings.push(
      "Missing required columns: expected year/anno, area/comprensorio, and arrivals/arrivi or nights/presenze.",
    );
  }

  const recordedAt = options.recordedAt ?? new Date().toISOString();
  const provenance: DataProvenance = {
    sourceId: "vda-asstur-statistics",
    datasetArtifact: artifact,
    license: "Regional public statistics (reuse confirmation required)",
    attribution:
      "Regione autonoma Valle d’Aosta — Assessorato Turismo, Sport e Commercio / SISTAR",
    recordedAt,
    notes:
      "Contextual monthly/annual lodging statistics; never treated as hourly or attraction-level ground truth.",
  };

  const records: RegionalTourismContextRecord[] = [];
  const periodKeys = new Set<string>();
  let duplicateTimestampCount = 0;
  let missingCellCount = 0;
  let suppressedCellCount = 0;
  let minTimestamp: string | null = null;
  let maxTimestamp: string | null = null;

  for (let rowIndex = 1; rowIndex < lines.length; rowIndex += 1) {
    const cells = splitCsvLine(lines[rowIndex], delimiter);
    const year = yearIdx >= 0 ? Number(cells[yearIdx]) : Number.NaN;
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      warnings.push(`Skipped row ${rowIndex + 1}: invalid year.`);
      continue;
    }
    const rawMonth = monthIdx >= 0 ? cells[monthIdx] : "";
    const monthNumber = rawMonth ? Number(rawMonth) : null;
    const validMonth =
      monthNumber !== null &&
      Number.isInteger(monthNumber) &&
      monthNumber >= 1 &&
      monthNumber <= 12
        ? monthNumber
        : null;
    const areaName = areaIdx >= 0 ? cells[areaIdx] : "";
    if (!areaName) {
      warnings.push(`Skipped row ${rowIndex + 1}: missing area name.`);
      continue;
    }

    const arrivals =
      arrivalsIdx >= 0
        ? parseNullableNonNegativeInt(cells[arrivalsIdx])
        : { value: null, suppressed: false, missing: true };
    const nights =
      nightsIdx >= 0
        ? parseNullableNonNegativeInt(cells[nightsIdx])
        : { value: null, suppressed: false, missing: true };
    const occupancy =
      occupancyIdx >= 0
        ? parseNullableNumber(cells[occupancyIdx])
        : { value: null, suppressed: false, missing: false };

    const explicitSuppressed =
      suppressedIdx >= 0 &&
      /^(1|true|yes|si|s|y)$/i.test(cells[suppressedIdx] ?? "");
    const isSuppressed =
      explicitSuppressed ||
      arrivals.suppressed ||
      nights.suppressed ||
      occupancy.suppressed;
    const isProvisional =
      provisionalIdx >= 0 &&
      /^(1|true|yes|si|s|y)$/i.test(cells[provisionalIdx] ?? "");

    if (arrivals.missing) missingCellCount += 1;
    if (nights.missing) missingCellCount += 1;
    if (isSuppressed) suppressedCellCount += 1;

    const periodIso = validMonth
      ? `${year}-${String(validMonth).padStart(2, "0")}-01`
      : `${year}-01-01`;
    const key = `${periodIso}:${areaName.toLowerCase()}`;
    if (periodKeys.has(key)) duplicateTimestampCount += 1;
    else periodKeys.add(key);

    if (!minTimestamp || periodIso < minTimestamp) minTimestamp = periodIso;
    if (!maxTimestamp || periodIso > maxTimestamp) maxTimestamp = periodIso;

    records.push({
      domain: "lodging_aggregate",
      isHourlyObservation: false,
      isPoiOccupancyGroundTruth: false,
      region: "Valle d’Aosta",
      areaName,
      areaCode: areaCodeIdx >= 0 ? cells[areaCodeIdx] || null : null,
      year,
      month: validMonth,
      granularity: validMonth ? "monthly" : "annual",
      arrivals: isSuppressed ? null : arrivals.value,
      nights: isSuppressed ? null : nights.value,
      netOccupancyPct: isSuppressed ? null : occupancy.value,
      isProvisional,
      isSuppressed,
      confidence: isSuppressed ? "low" : isProvisional ? "medium" : "high",
      provenance,
    });
  }

  return {
    records,
    qa: {
      sourceId: "vda-asstur-statistics",
      artifact,
      domain: "lodging_aggregate",
      granularity: "monthly",
      rowCount: lines.length - 1,
      uniqueTimestampCount: periodKeys.size,
      duplicateTimestampCount,
      missingHourGaps: 0,
      missingCellCount,
      suppressedCellCount,
      minTimestamp,
      maxTimestamp,
      columns: headers,
      warnings,
      readyForStaging: records.length > 0 && warnings.length === 0,
    },
  };
};

export const parseRavdaHistoricalWeatherCsv = (
  csvText: string,
  options: {
    artifact?: string;
    granularity?: "10min" | "hourly" | "daily";
    recordedAt?: string;
  } = {},
): { observations: HistoricalWeatherObservation[]; qa: DatasetQaReport } => {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const artifact = options.artifact ?? "ravda-dataview-weather.csv";
  const granularity = options.granularity ?? "hourly";
  const warnings: string[] = [];

  if (lines.length < 2) {
    return {
      observations: [],
      qa: {
        sourceId: "ravda-dataview-weather",
        artifact,
        domain: "historical_weather",
        granularity,
        rowCount: 0,
        uniqueTimestampCount: 0,
        duplicateTimestampCount: 0,
        missingHourGaps: 0,
        missingCellCount: 0,
        suppressedCellCount: 0,
        minTimestamp: null,
        maxTimestamp: null,
        columns: [],
        warnings: ["CSV has no data rows."],
        readyForStaging: false,
      },
    };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = splitCsvLine(lines[0], delimiter);
  const lower = headers.map((header) => header.toLowerCase());
  const indexOf = (...candidates: string[]) =>
    lower.findIndex((header) => candidates.includes(header));

  const timeIdx = indexOf("timestamp", "datetime", "data_ora", "data", "date_gmt", "datehour");
  const stationIdIdx = indexOf("station_id", "codice_stazione", "stazione_id", "station");
  const stationNameIdx = indexOf("station_name", "nome_stazione", "stazione");
  const tempIdx = indexOf("temperature_c", "temperatura", "temp_c", "t_aria");
  const precipIdx = indexOf("precipitation_mm", "precipitazione", "pioggia_mm", "rain_mm");
  const windIdx = indexOf("wind_speed_ms", "vento_ms", "velocita_vento");
  const snowIdx = indexOf("snow_depth_cm", "altezza_neve_cm", "neve_cm");
  const flagIdx = indexOf("validation_flag", "validazione", "flag", "stato");

  if (timeIdx < 0 || stationIdIdx < 0) {
    warnings.push(
      "Missing required columns: expected timestamp/data_ora and station_id/codice_stazione.",
    );
  }

  const recordedAt = options.recordedAt ?? new Date().toISOString();
  const provenance: DataProvenance = {
    sourceId: "ravda-dataview-weather",
    datasetArtifact: artifact,
    license: "Centro Funzionale RAVDA (commercial reuse terms pending)",
    attribution: "Centro Funzionale — Regione autonoma Valle d’Aosta",
    recordedAt,
    notes: "Station-level historical meteorological observations (UTC/GMT).",
  };

  const observations: HistoricalWeatherObservation[] = [];
  const seenKeys = new Set<string>();
  const uniqueTimestamps = new Set<string>();
  let duplicateTimestampCount = 0;
  let missingCellCount = 0;
  let minTimestamp: string | null = null;
  let maxTimestamp: string | null = null;

  for (let rowIndex = 1; rowIndex < lines.length; rowIndex += 1) {
    const cells = splitCsvLine(lines[rowIndex], delimiter);
    const iso = timeIdx >= 0 ? normalizeMonturTimestamp(cells[timeIdx] ?? "") : null;
    const stationId = stationIdIdx >= 0 ? (cells[stationIdIdx] ?? "").trim() : "";
    if (!iso || !stationId) {
      warnings.push(`Skipped row ${rowIndex + 1}: missing valid timestamp or station_id.`);
      continue;
    }

    const key = `${stationId}:${iso}`;
    if (seenKeys.has(key)) duplicateTimestampCount += 1;
    else seenKeys.add(key);
    uniqueTimestamps.add(iso);
    if (!minTimestamp || iso < minTimestamp) minTimestamp = iso;
    if (!maxTimestamp || iso > maxTimestamp) maxTimestamp = iso;

    const temp = tempIdx >= 0 ? parseNullableNumber(cells[tempIdx]) : { value: null, missing: false, suppressed: false };
    const precip = precipIdx >= 0 ? parseNullableNumber(cells[precipIdx]) : { value: null, missing: false, suppressed: false };
    const wind = windIdx >= 0 ? parseNullableNumber(cells[windIdx]) : { value: null, missing: false, suppressed: false };
    const snow = snowIdx >= 0 ? parseNullableNumber(cells[snowIdx]) : { value: null, missing: false, suppressed: false };

    if (tempIdx >= 0 && temp.missing) missingCellCount += 1;
    if (precipIdx >= 0 && precip.missing) missingCellCount += 1;
    if (windIdx >= 0 && wind.missing) missingCellCount += 1;
    if (snowIdx >= 0 && snow.missing) missingCellCount += 1;

    const rawFlag = (flagIdx >= 0 ? cells[flagIdx] : "").trim().toLowerCase();
    const validationFlag: HistoricalWeatherObservation["validationFlag"] =
      rawFlag === "valid" || rawFlag === "valido" || rawFlag === "ok"
        ? "valid"
        : rawFlag === "suspect" || rawFlag === "sospetto"
          ? "suspect"
          : rawFlag === "missing" || rawFlag === "mancante"
            ? "missing"
            : "unverified";

    observations.push({
      domain: "historical_weather",
      isPoiOccupancyGroundTruth: false,
      observedAtUtc: iso,
      granularity,
      stationId,
      stationName: stationNameIdx >= 0 ? cells[stationNameIdx] || null : null,
      temperatureC: temp.value,
      precipitationMm: precip.value,
      windSpeedMs: wind.value,
      snowDepthCm: snow.value,
      validationFlag,
      confidence:
        validationFlag === "valid"
          ? "high"
          : validationFlag === "suspect" || validationFlag === "missing"
            ? "low"
            : "medium",
      provenance,
    });
  }

  return {
    observations,
    qa: {
      sourceId: "ravda-dataview-weather",
      artifact,
      domain: "historical_weather",
      granularity,
      rowCount: lines.length - 1,
      uniqueTimestampCount: seenKeys.size,
      duplicateTimestampCount,
      missingHourGaps:
        granularity === "hourly" ? countHourlyGaps([...uniqueTimestamps]) : 0,
      missingCellCount,
      suppressedCellCount: 0,
      minTimestamp,
      maxTimestamp,
      columns: headers,
      warnings,
      readyForStaging: observations.length > 0 && timeIdx >= 0 && stationIdIdx >= 0,
    },
  };
};
