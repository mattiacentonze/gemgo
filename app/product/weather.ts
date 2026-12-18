export type PrecipitationRisk = "none" | "low" | "moderate" | "high";

export type WeatherProviderId = "met-norway" | "none";

export type WeatherContext = {
  temperature?: number;
  /** Optional probability (0-100) kept compatible with legacy callers and tests */
  precipitationProbability?: number;
  /** Hourly precipitation intensity estimate in mm/h from MET Norway */
  precipitationMm?: number;
  precipitationRisk?: PrecipitationRisk;
  windSpeedMs?: number;
  cloudCoverPct?: number;
  relativeHumidityPct?: number;
  symbolCode?: string;
  weatherCode?: number;
  provider?: WeatherProviderId;
  attribution?: string;
  attributionUrl?: string;
  licenseUrl?: string;
  locationLabel?: string;
  updatedAt?: string;
  retrievedAt?: string;
  forecastTime?: string;
  stale?: boolean;
  fallbackReason?: string;
  source: "live" | "forecast" | "unavailable";
};

export type MetNorwayTimeseriesEntry = {
  time: string;
  data: {
    instant?: {
      details?: {
        air_temperature?: number;
        cloud_area_fraction?: number;
        relative_humidity?: number;
        wind_speed?: number;
      };
    };
    next_1_hours?: {
      summary?: { symbol_code?: string };
      details?: {
        precipitation_amount?: number;
        probability_of_precipitation?: number;
      };
    };
    next_6_hours?: {
      summary?: { symbol_code?: string };
      details?: {
        precipitation_amount?: number;
        probability_of_precipitation?: number;
      };
    };
    next_12_hours?: {
      summary?: { symbol_code?: string };
      details?: {
        probability_of_precipitation?: number;
      };
    };
  };
};

export type MetNorwayForecastPayload = {
  type?: string;
  properties?: {
    meta?: {
      updated_at?: string;
    };
    timeseries?: MetNorwayTimeseriesEntry[];
  };
};

export const MET_NORWAY_LOCATIONFORECAST_URL =
  "https://api.met.no/weatherapi/locationforecast/2.0/compact";
export const MET_NORWAY_ATTRIBUTION = "Data from MET Norway (CC BY 4.0)";
export const MET_NORWAY_SOURCE_URL = "https://api.met.no/";
export const MET_NORWAY_LICENSE_URL =
  "https://creativecommons.org/licenses/by/4.0/";
export const DEFAULT_MET_NORWAY_USER_AGENT =
  "GemGo/0.1 (+https://gemgo.eu; https://github.com/mattiacentonze/gemgo)";

export const REGIONAL_WEATHER_REFERENCE_POINTS = {
  "Valle d’Aosta": {
    label: "Aosta (Valle d’Aosta)",
    lat: 45.7372,
    lng: 7.3206,
  },
  Bavaria: {
    label: "Füssen (Bavaria)",
    lat: 47.5696,
    lng: 10.7004,
  },
} as const;

/**
 * MET Norway Terms of Service require truncating coordinates to at most 4
 * decimal places; 5+ decimals may be rejected with HTTP 403.
 */
export const truncateCoordinate = (value: number) =>
  Math.round(value * 10000) / 10000;

export const isValidCoordinate = (lat: number, lon: number) =>
  Number.isFinite(lat) &&
  Number.isFinite(lon) &&
  lat >= -90 &&
  lat <= 90 &&
  lon >= -180 &&
  lon <= 180;

export const metNorwayUserAgent = (envValue?: string) => {
  const trimmed = envValue?.trim();
  return trimmed && trimmed.length >= 10
    ? trimmed
    : DEFAULT_MET_NORWAY_USER_AGENT;
};

export const classifyPrecipitationRisk = (
  precipitationMm?: number,
  symbolCode?: string,
  precipitationProbability?: number,
): PrecipitationRisk => {
  const symbol = (symbolCode ?? "").toLowerCase();
  const mm = Number.isFinite(precipitationMm) ? (precipitationMm ?? 0) : 0;
  const prob = Number.isFinite(precipitationProbability)
    ? (precipitationProbability ?? 0)
    : 0;

  if (
    /thunder|heavyrain|heavysnow|heavysleet/.test(symbol) ||
    mm >= 2.0 ||
    prob >= 70
  ) {
    return "high";
  }
  if (
    (/(^|_)(rain|snow|sleet)/.test(symbol) && !/light/.test(symbol)) ||
    mm >= 0.5 ||
    prob >= 45
  ) {
    return "moderate";
  }
  if (
    /lightrain|lightsnow|lightsleet|showers/.test(symbol) ||
    mm > 0 ||
    prob >= 20
  ) {
    return "low";
  }
  return "none";
};

export const isAdverseOutdoorWeather = (weather: WeatherContext) => {
  if (weather.source === "unavailable") return false;
  const risk =
    weather.precipitationRisk ??
    classifyPrecipitationRisk(
      weather.precipitationMm,
      weather.symbolCode,
      weather.precipitationProbability,
    );
  return (
    risk === "moderate" ||
    risk === "high" ||
    (weather.precipitationProbability ?? 0) >= 50 ||
    (weather.windSpeedMs ?? 0) >= 10
  );
};

export const isFreezingOrSnowWeather = (weather: WeatherContext) => {
  if (weather.source === "unavailable") return false;
  const tempFreezing =
    typeof weather.temperature === "number" &&
    Number.isFinite(weather.temperature) &&
    weather.temperature <= 1;
  const snowSymbol = Boolean(
    weather.symbolCode && /snow|sleet/i.test(weather.symbolCode),
  );
  return tempFreezing || snowSymbol;
};

export const unavailableWeather = (
  fallbackReason: string,
  locationLabel?: string,
): WeatherContext => ({
  source: "unavailable",
  provider: "met-norway",
  attribution: MET_NORWAY_ATTRIBUTION,
  attributionUrl: MET_NORWAY_SOURCE_URL,
  licenseUrl: MET_NORWAY_LICENSE_URL,
  locationLabel,
  fallbackReason,
});

export const selectMetNorwayForecast = (
  payload: MetNorwayForecastPayload,
  options: {
    startsAt?: string;
    nowMs?: number;
    retrievedAt?: string;
    locationLabel?: string;
    stale?: boolean;
  } = {},
): WeatherContext => {
  const series = payload.properties?.timeseries ?? [];
  if (series.length === 0) {
    return unavailableWeather("empty-timeseries", options.locationLabel);
  }

  const nowMs = options.nowMs ?? Date.now();
  const requestedMs = options.startsAt ? Date.parse(options.startsAt) : Number.NaN;
  const hasRequested = Number.isFinite(requestedMs);

  let chosen = series[0];
  let source: "live" | "forecast" = "live";

  if (hasRequested) {
    const firstMs = Date.parse(series[0].time);
    const lastMs = Date.parse(series[series.length - 1].time);
    // Do not extrapolate beyond MET Norway's actual forecast horizon.
    const maxHorizonBufferMs = 6 * 60 * 60 * 1000;
    if (
      Number.isFinite(lastMs) &&
      requestedMs > lastMs + maxHorizonBufferMs
    ) {
      return unavailableWeather(
        "beyond-forecast-horizon",
        options.locationLabel,
      );
    }
    if (
      Number.isFinite(firstMs) &&
      requestedMs < firstMs - maxHorizonBufferMs
    ) {
      return unavailableWeather(
        "historical-date-not-supported-by-forecast-api",
        options.locationLabel,
      );
    }

    let bestDiff = Number.POSITIVE_INFINITY;
    for (const entry of series) {
      const entryMs = Date.parse(entry.time);
      if (!Number.isFinite(entryMs)) continue;
      const diff = Math.abs(entryMs - requestedMs);
      if (diff < bestDiff) {
        bestDiff = diff;
        chosen = entry;
      }
    }
    source = requestedMs > nowMs + 60 * 60 * 1000 ? "forecast" : "live";
  }

  const instant = chosen.data?.instant?.details;
  const next1 = chosen.data?.next_1_hours;
  const next6 = chosen.data?.next_6_hours;
  const next12 = chosen.data?.next_12_hours;

  const symbolCode =
    next1?.summary?.symbol_code ??
    next6?.summary?.symbol_code ??
    next12?.summary?.symbol_code;

  const precipitationMm =
    typeof next1?.details?.precipitation_amount === "number"
      ? Number(next1.details.precipitation_amount.toFixed(2))
      : typeof next6?.details?.precipitation_amount === "number"
        ? Number((next6.details.precipitation_amount / 6).toFixed(2))
        : 0;

  const explicitProb =
    next1?.details?.probability_of_precipitation ??
    next6?.details?.probability_of_precipitation ??
    next12?.details?.probability_of_precipitation;

  const precipitationRisk = classifyPrecipitationRisk(
    precipitationMm,
    symbolCode,
    explicitProb,
  );

  return {
    source,
    provider: "met-norway",
    temperature:
      typeof instant?.air_temperature === "number"
        ? instant.air_temperature
        : undefined,
    precipitationMm,
    precipitationRisk,
    precipitationProbability:
      typeof explicitProb === "number" ? explicitProb : undefined,
    windSpeedMs:
      typeof instant?.wind_speed === "number" ? instant.wind_speed : undefined,
    cloudCoverPct:
      typeof instant?.cloud_area_fraction === "number"
        ? instant.cloud_area_fraction
        : undefined,
    relativeHumidityPct:
      typeof instant?.relative_humidity === "number"
        ? instant.relative_humidity
        : undefined,
    symbolCode,
    attribution: MET_NORWAY_ATTRIBUTION,
    attributionUrl: MET_NORWAY_SOURCE_URL,
    licenseUrl: MET_NORWAY_LICENSE_URL,
    locationLabel: options.locationLabel,
    updatedAt: payload.properties?.meta?.updated_at,
    retrievedAt: options.retrievedAt ?? new Date(nowMs).toISOString(),
    forecastTime: chosen.time,
    stale: options.stale ?? false,
  };
};

type CachedEntry = {
  payload: MetNorwayForecastPayload;
  expiresAtMs: number;
  lastModified: string | null;
  retrievedAt: string;
  deprecated: boolean;
};

export type MetNorwayCacheFetchResult = {
  weather: WeatherContext;
  cacheStatus: "hit" | "revalidated" | "miss" | "stale-fallback" | "throttled" | "error";
  maxAgeSeconds: number;
  expiresHeader: string | null;
  deprecated: boolean;
};

const MIN_CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_STALE_AGE_MS = 6 * 60 * 60 * 1000;
const DEFAULT_THROTTLE_BACKOFF_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

export class MetNorwayWeatherClient {
  private cache = new Map<string, CachedEntry>();
  private throttledUntilMs = 0;
  private readonly options: {
    userAgent?: string;
    fetchImpl?: typeof fetch;
    now?: () => number;
  };

  constructor(
    options: {
      userAgent?: string;
      fetchImpl?: typeof fetch;
      now?: () => number;
    } = {},
  ) {
    this.options = options;
  }

  private nowMs() {
    return this.options.now ? this.options.now() : Date.now();
  }

  private setCache(key: string, entry: CachedEntry) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, entry);
  }

  async getWeather(params: {
    lat: number;
    lon: number;
    startsAt?: string;
    locationLabel?: string;
    signal?: AbortSignal;
  }): Promise<MetNorwayCacheFetchResult> {
    if (!isValidCoordinate(params.lat, params.lon)) {
      return {
        weather: unavailableWeather("invalid-coordinates", params.locationLabel),
        cacheStatus: "error",
        maxAgeSeconds: 60,
        expiresHeader: null,
        deprecated: false,
      };
    }

    const lat = truncateCoordinate(params.lat);
    const lon = truncateCoordinate(params.lon);
    const key = `${lat.toFixed(4)}:${lon.toFixed(4)}`;
    const now = this.nowMs();
    const cached = this.cache.get(key);

    // MET Norway ToS: never repeat requests until the Expires header time has passed.
    if (cached && now < cached.expiresAtMs) {
      const remainingSeconds = Math.max(
        60,
        Math.floor((cached.expiresAtMs - now) / 1000),
      );
      return {
        weather: selectMetNorwayForecast(cached.payload, {
          startsAt: params.startsAt,
          nowMs: now,
          retrievedAt: cached.retrievedAt,
          locationLabel: params.locationLabel,
          stale: false,
        }),
        cacheStatus: "hit",
        maxAgeSeconds: remainingSeconds,
        expiresHeader: new Date(cached.expiresAtMs).toUTCString(),
        deprecated: cached.deprecated,
      };
    }

    // Back off immediately if MET Norway previously returned HTTP 429.
    if (now < this.throttledUntilMs) {
      if (cached && now - Date.parse(cached.retrievedAt) <= MAX_STALE_AGE_MS) {
        return {
          weather: selectMetNorwayForecast(cached.payload, {
            startsAt: params.startsAt,
            nowMs: now,
            retrievedAt: cached.retrievedAt,
            locationLabel: params.locationLabel,
            stale: true,
          }),
          cacheStatus: "stale-fallback",
          maxAgeSeconds: 300,
          expiresHeader: null,
          deprecated: cached.deprecated,
        };
      }
      return {
        weather: unavailableWeather("provider-throttled", params.locationLabel),
        cacheStatus: "throttled",
        maxAgeSeconds: 300,
        expiresHeader: null,
        deprecated: false,
      };
    }

    const fetchFn = this.options.fetchImpl ?? fetch;
    const url = new URL(MET_NORWAY_LOCATIONFORECAST_URL);
    url.searchParams.set("lat", lat.toFixed(4));
    url.searchParams.set("lon", lon.toFixed(4));

    const headers: Record<string, string> = {
      "User-Agent": metNorwayUserAgent(this.options.userAgent),
      Accept: "application/json",
    };
    if (cached?.lastModified) {
      headers["If-Modified-Since"] = cached.lastModified;
    }

    try {
      const response = await fetchFn(url.toString(), {
        headers,
        signal: params.signal,
      });

      const expiresHeader = response.headers.get("expires");
      const parsedExpires = expiresHeader ? Date.parse(expiresHeader) : Number.NaN;
      const nextExpiresMs =
        Number.isFinite(parsedExpires) && parsedExpires > now + 60_000
          ? parsedExpires
          : now + MIN_CACHE_TTL_MS;
      const lastModified =
        response.headers.get("last-modified") ?? cached?.lastModified ?? null;
      const deprecated = response.status === 203;

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get("retry-after"));
        const backoffMs =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : DEFAULT_THROTTLE_BACKOFF_MS;
        this.throttledUntilMs = now + backoffMs;
        if (cached && now - Date.parse(cached.retrievedAt) <= MAX_STALE_AGE_MS) {
          return {
            weather: selectMetNorwayForecast(cached.payload, {
              startsAt: params.startsAt,
              nowMs: now,
              retrievedAt: cached.retrievedAt,
              locationLabel: params.locationLabel,
              stale: true,
            }),
            cacheStatus: "stale-fallback",
            maxAgeSeconds: Math.ceil(backoffMs / 1000),
            expiresHeader: null,
            deprecated: cached.deprecated,
          };
        }
        return {
          weather: unavailableWeather("provider-throttled", params.locationLabel),
          cacheStatus: "throttled",
          maxAgeSeconds: Math.ceil(backoffMs / 1000),
          expiresHeader: null,
          deprecated: false,
        };
      }

      if (response.status === 304 && cached) {
        const refreshed: CachedEntry = {
          ...cached,
          expiresAtMs: nextExpiresMs,
          lastModified,
          retrievedAt: new Date(now).toISOString(),
        };
        this.setCache(key, refreshed);
        return {
          weather: selectMetNorwayForecast(refreshed.payload, {
            startsAt: params.startsAt,
            nowMs: now,
            retrievedAt: refreshed.retrievedAt,
            locationLabel: params.locationLabel,
            stale: false,
          }),
          cacheStatus: "revalidated",
          maxAgeSeconds: Math.max(60, Math.floor((nextExpiresMs - now) / 1000)),
          expiresHeader: new Date(nextExpiresMs).toUTCString(),
          deprecated: refreshed.deprecated,
        };
      }

      if (!response.ok) {
        throw new Error(`met-norway-http-${response.status}`);
      }

      const payload = (await response.json()) as MetNorwayForecastPayload;
      const retrievedAt = new Date(now).toISOString();
      const entry: CachedEntry = {
        payload,
        expiresAtMs: nextExpiresMs,
        lastModified,
        retrievedAt,
        deprecated,
      };
      this.setCache(key, entry);

      return {
        weather: selectMetNorwayForecast(payload, {
          startsAt: params.startsAt,
          nowMs: now,
          retrievedAt,
          locationLabel: params.locationLabel,
          stale: false,
        }),
        cacheStatus: "miss",
        maxAgeSeconds: Math.max(60, Math.floor((nextExpiresMs - now) / 1000)),
        expiresHeader: new Date(nextExpiresMs).toUTCString(),
        deprecated,
      };
    } catch {
      if (cached && now - Date.parse(cached.retrievedAt) <= MAX_STALE_AGE_MS) {
        return {
          weather: selectMetNorwayForecast(cached.payload, {
            startsAt: params.startsAt,
            nowMs: now,
            retrievedAt: cached.retrievedAt,
            locationLabel: params.locationLabel,
            stale: true,
          }),
          cacheStatus: "stale-fallback",
          maxAgeSeconds: 180,
          expiresHeader: null,
          deprecated: cached.deprecated,
        };
      }
      return {
        weather: unavailableWeather("upstream-unavailable", params.locationLabel),
        cacheStatus: "error",
        maxAgeSeconds: 120,
        expiresHeader: null,
        deprecated: false,
      };
    }
  }
}
