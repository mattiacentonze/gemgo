import { seasonForDate } from "./catalogue-editorial.ts";
import type { CrowdLevel, Experience } from "./types";
import {
  isAdverseOutdoorWeather,
  isFreezingOrSnowWeather,
  type WeatherContext,
} from "./weather.ts";

export type CrowdSignalClass =
  | "observed_poi_count"
  | "deterministic_estimate"
  | "subjective_questionnaire"
  | "ml_prediction";

export type CrowdConfidence = "low" | "medium" | "high";

export type CrowdFactorKey =
  | "catalogue_baseline"
  | "seasonality"
  | "calendar_holiday"
  | "day_of_week"
  | "time_of_day"
  | "weather_context";

export type CrowdFactor = {
  key: CrowdFactorKey;
  delta: number;
  available: boolean;
  detail: string;
};

/**
 * Observed attraction-level counts from verified counters, ticketing systems or
 * sensor feeds. Remains null whenever no real POI feed is connected.
 */
export type ObservedCrowdSignal = {
  signalClass: "observed_poi_count";
  sourceId: string;
  observedAt: string;
  observedCount: number;
  capacityReference?: number;
  level: CrowdLevel;
  confidence: CrowdConfidence;
  granularity: "10min" | "hourly" | "daily";
};

/**
 * Aggregated subjective perceptions from questionnaires or post-visit feedback.
 * Always kept separate from observed counts and deterministic estimates.
 */
export type SubjectiveCrowdSignal = {
  signalClass: "subjective_questionnaire";
  sampleSize: number;
  perceivedLevel: CrowdLevel;
  updatedAt: string;
  note: string;
};

/**
 * Placeholder contract for future ML predictions. Never claims a trained model
 * without validated attraction-level ground-truth occupancy labels.
 */
export type MlCrowdPredictionSlot =
  | {
      signalClass: "ml_prediction";
      status: "not_trained";
      modelId: null;
      reason: string;
    }
  | {
      signalClass: "ml_prediction";
      status: "experimental";
      modelId: string;
      predictedLevel: CrowdLevel;
      score: number;
      confidence: CrowdConfidence;
      evaluatedAt: string;
    };

export type DeterministicCrowdEstimate = {
  signalClass: "deterministic_estimate";
  score: number;
  level: CrowdLevel;
  confidence: Exclude<CrowdConfidence, "high">;
  factors: CrowdFactor[];
  fallbackUsed: boolean;
  fallbackReasons: string[];
  recommendedWindow: string;
  hourlyProfile: Array<{ time: string; level: CrowdLevel; score: number }>;
  evaluatedFor: string | null;
  methodology: string;
  provenance: string;
};

export type CrowdAssessment = {
  effectiveLevel: CrowdLevel;
  effectiveScore: number;
  activeSourceClass: "observed_poi_count" | "deterministic_estimate";
  confidence: CrowdConfidence;
  observed: ObservedCrowdSignal | null;
  estimated: DeterministicCrowdEstimate;
  subjective: SubjectiveCrowdSignal | null;
  mlPrediction: MlCrowdPredictionSlot;
};

const BASELINE_SCORE: Record<CrowdLevel, number> = {
  low: 25,
  moderate: 52,
  high: 76,
};

const COMMON_HOLIDAYS = new Set(["01-01", "05-01", "12-25", "12-26"]);
const BAVARIA_HOLIDAYS = new Set(["01-06", "08-15", "10-03", "11-01"]);
const VDA_HOLIDAYS = new Set(["01-06", "04-25", "06-02", "08-15", "11-01", "12-08"]);

const clampScore = (value: number) =>
  Math.max(5, Math.min(98, Math.round(value)));

export const crowdLevelForScore = (score: number): CrowdLevel => {
  if (score >= 67) return "high";
  if (score >= 40) return "moderate";
  return "low";
};

const parseVisitDate = (visitDateTime?: string) => {
  if (!visitDateTime?.trim()) return null;
  const parsed = new Date(visitDateTime);
  if (Number.isNaN(parsed.getTime())) return null;
  const hasExplicitTime = /T\d{2}:\d{2}/.test(visitDateTime);
  return { date: parsed, hasExplicitTime };
};

export const isRegionalHoliday = (date: Date, region: string) => {
  const monthDay = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
  if (COMMON_HOLIDAYS.has(monthDay)) return true;
  if (region === "Bavaria") return BAVARIA_HOLIDAYS.has(monthDay);
  return VDA_HOLIDAYS.has(monthDay);
};

const isIndoorOriented = (experience: Experience) =>
  experience.kind.includes("culture") || experience.kind.includes("museum");

const computeTimeOfDayDelta = (hour: number) => {
  if (hour >= 10 && hour <= 14) return 8;
  if (hour < 9 || hour >= 16) return -8;
  return 0;
};

const deriveRecommendedWindow = (
  hourlyProfile: Array<{ time: string; level: CrowdLevel; score: number }>,
  fallbackWindow: string,
) => {
  if (hourlyProfile.length === 0) return fallbackWindow;
  const lowestScore = Math.min(...hourlyProfile.map((slot) => slot.score));
  const bestSlots = hourlyProfile.filter((slot) => slot.score <= lowestScore + 6);
  if (bestSlots.length === 0) return fallbackWindow;
  const first = bestSlots[0].time;
  const last = bestSlots[bestSlots.length - 1].time;
  if (first === last) {
    const startHour = Number(first.slice(0, 2));
    const endHour = Math.min(20, startHour + 2);
    return `${first}–${String(endHour).padStart(2, "0")}:00`;
  }
  const endHour = Math.min(20, Number(last.slice(0, 2)) + 1);
  return `${first}–${String(endHour).padStart(2, "0")}:00`;
};

export const estimateDeterministicCrowd = (
  experience: Experience,
  options: {
    visitDateTime?: string;
    weather?: WeatherContext;
  } = {},
): DeterministicCrowdEstimate => {
  const baseScore = BASELINE_SCORE[experience.crowd];
  const factors: CrowdFactor[] = [
    {
      key: "catalogue_baseline",
      delta: baseScore,
      available: true,
      detail: `Catalogue baseline (${experience.crowd})`,
    },
  ];
  const fallbackReasons: string[] = [];

  let runningScore = baseScore;
  let temporalSignalsAvailable = 0;

  const parsedVisit = parseVisitDate(options.visitDateTime);
  if (parsedVisit) {
    const { date, hasExplicitTime } = parsedVisit;

    // 1. Seasonality signal from curated destination season metadata
    const season = seasonForDate(options.visitDateTime);
    if (experience.seasons?.length) {
      temporalSignalsAvailable += 1;
      if (experience.peakSeasons?.includes(season)) {
        runningScore += 10;
        factors.push({
          key: "seasonality",
          delta: 10,
          available: true,
          detail: `Peak season (${season})`,
        });
      } else if (experience.seasons.includes(season)) {
        runningScore -= 6;
        factors.push({
          key: "seasonality",
          delta: -6,
          available: true,
          detail: `Suitable off-peak season (${season})`,
        });
      } else {
        factors.push({
          key: "seasonality",
          delta: 0,
          available: true,
          detail: `Outside listed seasons (${season})`,
        });
      }
    } else {
      fallbackReasons.push("missing-seasonal-metadata");
      factors.push({
        key: "seasonality",
        delta: 0,
        available: false,
        detail: "No seasonal metadata for this destination",
      });
    }

    // 2. Regional public holiday & weekday/weekend calendar signals
    const holiday = isRegionalHoliday(date, experience.region);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    temporalSignalsAvailable += 1;

    if (holiday) {
      runningScore += 12;
      factors.push({
        key: "calendar_holiday",
        delta: 12,
        available: true,
        detail: `Regional public holiday (${experience.region})`,
      });
    } else {
      factors.push({
        key: "calendar_holiday",
        delta: 0,
        available: true,
        detail: "No regional public holiday",
      });
    }

    if (isWeekend) {
      const weekendDelta = holiday ? 4 : 8;
      runningScore += weekendDelta;
      factors.push({
        key: "day_of_week",
        delta: weekendDelta,
        available: true,
        detail: "Weekend visit",
      });
    } else {
      runningScore -= 4;
      factors.push({
        key: "day_of_week",
        delta: -4,
        available: true,
        detail: "Weekday visit",
      });
    }

    // 3. Time-of-day signal (only when explicit clock time is supplied)
    if (hasExplicitTime) {
      const hour = date.getHours();
      const timeDelta = computeTimeOfDayDelta(hour);
      runningScore += timeDelta;
      factors.push({
        key: "time_of_day",
        delta: timeDelta,
        available: true,
        detail:
          timeDelta > 0
            ? `Midday core hours (${String(hour).padStart(2, "0")}:00)`
            : timeDelta < 0
              ? `Shoulder hours (${String(hour).padStart(2, "0")}:00)`
              : `Standard daylight hour (${String(hour).padStart(2, "0")}:00)`,
      });
    } else {
      fallbackReasons.push("no-visit-time-selected");
      factors.push({
        key: "time_of_day",
        delta: 0,
        available: false,
        detail: "Time of day not specified",
      });
    }
  } else {
    fallbackReasons.push("no-visit-date-selected");
    factors.push({
      key: "seasonality",
      delta: 0,
      available: false,
      detail: "No visit date selected (baseline fallback)",
    });
    factors.push({
      key: "day_of_week",
      delta: 0,
      available: false,
      detail: "No visit date selected (baseline fallback)",
    });
  }

  // 4. Weather context signal (only when live or forecast weather is actually available)
  const weather = options.weather;
  const hasWeather = Boolean(weather && weather.source !== "unavailable");
  let weatherDelta = 0;

  if (hasWeather && weather) {
    const adverse = isAdverseOutdoorWeather(weather);
    const freezing = isFreezingOrSnowWeather(weather);
    const indoor = isIndoorOriented(experience);

    if (adverse) {
      weatherDelta = indoor ? 8 : -10;
      runningScore += weatherDelta;
      factors.push({
        key: "weather_context",
        delta: weatherDelta,
        available: true,
        detail: indoor
          ? "Wet/windy weather can shift visitors indoors"
          : "Wet/windy weather reduces outdoor turnout",
      });
    } else if (freezing && !experience.kind.includes("winter")) {
      weatherDelta = indoor ? 4 : -6;
      runningScore += weatherDelta;
      factors.push({
        key: "weather_context",
        delta: weatherDelta,
        available: true,
        detail: indoor
          ? "Cold/snowy conditions favour indoor stops"
          : "Cold/snowy conditions reduce non-winter outdoor visits",
      });
    } else {
      factors.push({
        key: "weather_context",
        delta: 0,
        available: true,
        detail: "Dry/mild weather (neutral adjustment)",
      });
    }
  } else {
    fallbackReasons.push("weather-unavailable");
    factors.push({
      key: "weather_context",
      delta: 0,
      available: false,
      detail: "Weather unavailable (conservative fallback)",
    });
  }

  const score = clampScore(runningScore);
  const level = crowdLevelForScore(score);

  // Build hourly deterministic profile around the date/weather base (excluding the single chosen hour delta)
  const timeFactorDelta =
    factors.find((factor) => factor.key === "time_of_day")?.delta ?? 0;
  const dayScoreWithoutHour = runningScore - timeFactorDelta;
  const hourlyProfile = [9, 12, 15, 17].map((hour) => {
    const slotScore = clampScore(
      dayScoreWithoutHour + computeTimeOfDayDelta(hour),
    );
    return {
      time: `${String(hour).padStart(2, "0")}:00`,
      score: slotScore,
      level: crowdLevelForScore(slotScore),
    };
  });

  const recommendedWindow = deriveRecommendedWindow(
    hourlyProfile,
    experience.crowdWindow,
  );

  // Honest confidence: never "high" without live/observed POI ground truth.
  const confidence: Exclude<CrowdConfidence, "high"> =
    temporalSignalsAvailable >= 2 && hasWeather ? "medium" : "low";

  return {
    signalClass: "deterministic_estimate",
    score,
    level,
    confidence,
    factors,
    fallbackUsed: fallbackReasons.length > 0,
    fallbackReasons,
    recommendedWindow,
    hourlyProfile,
    evaluatedFor: parsedVisit ? parsedVisit.date.toISOString() : null,
    methodology:
      "Deterministic rule-based estimate from catalogue prior, seasonal metadata, regional calendar and available weather forecast.",
    provenance:
      experience.catalogueSource === "alpify"
        ? "Alpify pilot prior + deterministic rules"
        : experience.catalogueSource === "team-expert"
          ? "GemGo tourism-expert prior + deterministic rules"
          : "GemGo pilot catalogue prior + deterministic rules",
  };
};

export const buildCrowdAssessment = (
  experience: Experience,
  options: {
    visitDateTime?: string;
    weather?: WeatherContext;
    observed?: ObservedCrowdSignal | null;
    subjective?: SubjectiveCrowdSignal | null;
  } = {},
): CrowdAssessment => {
  const estimated = estimateDeterministicCrowd(experience, {
    visitDateTime: options.visitDateTime,
    weather: options.weather,
  });
  const observed = options.observed ?? null;
  const subjective = options.subjective ?? null;

  return {
    effectiveLevel: observed ? observed.level : estimated.level,
    effectiveScore: observed
      ? BASELINE_SCORE[observed.level]
      : estimated.score,
    activeSourceClass: observed
      ? "observed_poi_count"
      : "deterministic_estimate",
    confidence: observed ? observed.confidence : estimated.confidence,
    observed,
    estimated,
    subjective,
    mlPrediction: {
      signalClass: "ml_prediction",
      status: "not_trained",
      modelId: null,
      reason:
        "No attraction-level ground-truth occupancy labels are available yet; ML predictions are disabled.",
    },
  };
};
