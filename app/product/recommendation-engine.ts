import { parsePrompt } from "../lib/prompt-parser.ts";
import type {
  Experience,
  ExperienceKind,
  SearchPreferences,
  TransportMode,
} from "./types";
import { seasonForDate } from "./catalogue-editorial.ts";
import {
  buildCrowdAssessment,
  type CrowdAssessment,
} from "./crowd-score.ts";
import { curatedAlternativeFor, curatedScenarioFor } from "./curated-alternatives.ts";
import {
  isAdverseOutdoorWeather,
  isFreezingOrSnowWeather,
  type WeatherContext,
} from "./weather.ts";

export type { CrowdAssessment, WeatherContext };
export type OriginPoint = { label: string; lat: number; lng: number };

export type RankedExperience = {
  experience: Experience;
  score: number;
  label: "Best match" | "Quietest choice" | "Most local impact";
  travelMinutes: number | null;
  reasons: string[];
  crowdAssessment: CrowdAssessment;
};

const interestMap: Record<string, ExperienceKind[]> = {
  lakes: ["water", "nature"],
  quiet: [],
  culture: ["culture", "villages"],
  views: ["nature", "hiking"],
  nature: ["nature", "hiking"],
};

const requiredInterestMap: Record<string, ExperienceKind[]> = {
  lakes: ["water"],
  culture: ["culture"],
  nature: ["nature"],
  quiet: [],
  views: [],
};

const pilotRegionFor = (region?: string) => {
  if (region === "aosta") return "Valle d’Aosta" as const;
  if (region === "bavaria" || region === "fussen_allgau") {
    return "Bavaria" as const;
  }
  return undefined;
};

const legacyTransportToMode: Record<string, TransportMode> = {
  walking: "walking",
  cycling: "bicycle",
  e_bike: "bicycle",
  driving: "car",
  public_transport: "public",
};

const normalize = (value: string) =>
  value
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const unique = <T,>(items: T[]) => [...new Set(items)];

const parseAvailableWindow = (prompt: string) => {
  const normalized = normalize(prompt);
  if (/\b(half day|mezza giornata|halber tag|demi journee|pol dneva)\b/.test(normalized)) {
    return "half" as const;
  }
  if (/\b(full day|whole day|giornata intera|ganzer tag|journee entiere|cel dan)\b/.test(normalized)) {
    return "full" as const;
  }
  if (/\b(multiple days|piu giorni|mehrere tage|plusieurs jours|vec dni)\b/.test(normalized)) {
    return "multi" as const;
  }
  const hours = normalized.match(/\b(\d{1,2})\s*(hours?|hrs?|ore|stunden?|heures?|ur)\b/);
  if (hours) return Number(hours[1]) <= 2 ? ("short" as const) : Number(hours[1]) <= 5 ? ("half" as const) : ("full" as const);
  return undefined;
};

const parseTimeWindow = (prompt: string) => {
  const matches = [...prompt.matchAll(/\b([01]?\d|2[0-3])(?::([0-5]\d))?\b/g)]
    .map((match) => `${String(Number(match[1])).padStart(2, "0")}:${match[2] ?? "00"}`)
    .slice(0, 2);
  return { from: matches[0], to: matches[1] };
};

const parseNeeds = (prompt: string) => {
  const text = normalize(prompt);
  const needs: string[] = [];
  if (/\b(children|kids|family|bambini|famiglia|kinder|familie|enfants|famille|otroci|druzina)\b/.test(text)) needs.push("Children");
  if (/\b(dog|dogs|cane|cani|hund|hunde|chien|chiens|pes|psom)\b/.test(text)) needs.push("Dog");
  if (/\b(wheelchair|reduced mobility|mobilita ridotta|rollstuhl|mobilite reduite|invalidski vozicek)\b/.test(text)) needs.push("Reduced mobility");
  if (/\b(stroller|passeggino|kinderwagen|poussette|vozicek)\b/.test(text)) needs.push("Stroller");
  if (/\b(no exposed paths|senza sentieri esposti|keine ausgesetzten wege|sans passages exposes|brez izpostavljenih poti)\b/.test(text)) needs.push("No exposed paths");
  if (/\b(indoor|al coperto|innen|interieur|notranj)\b/.test(text)) needs.push("Indoor alternative");
  if (/\b(low cost|cheap|economico|kostengunstig|pas cher|poceni)\b/.test(text)) needs.push("Low-cost");
  return needs;
};

const parseOrigin = (prompt: string) => {
  const patterns = [
    /(?:staying|based|starting|leaving)\s+(?:in|near|from)\s+([\p{L}\s.'’-]{2,45}?)(?:,|\.|\bi have\b|\bwith\b|$)/iu,
    /(?:sono|parto|alloggio)\s+(?:a|da|vicino a)\s+([\p{L}\s.'’-]{2,45}?)(?:,|\.|\bho\b|$)/iu,
    /(?:ich bin|start in|start aus)\s+([\p{L}\s.'’-]{2,45}?)(?:,|\.|\bich habe\b|$)/iu,
    /(?:je suis|depart de|près de)\s+([\p{L}\s.'’-]{2,45}?)(?:,|\.|\bj ai\b|$)/iu,
  ];
  for (const pattern of patterns) {
    const match = prompt.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return undefined;
};

export const applyPromptToPreferences = (
  prompt: string,
  current: SearchPreferences,
): SearchPreferences => {
  const parsed = parsePrompt(prompt);
  const promptText = normalize(prompt);
  const specificKinds: ExperienceKind[] = [
    ...(/\b(castle|castles|castello|castelli|schloss|schlösser|château|châteaux|grad|gradovi)\b/.test(promptText) ? ["castle" as const] : []),
    ...(/\b(museum|museums|museo|musei|museen|musée|musées|muzej|muzeji)\b/.test(promptText) ? ["museum" as const] : []),
  ];
  const kinds = unique([
    ...parsed.interests.flatMap((interest: string) => interestMap[interest] ?? []),
    ...specificKinds,
  ]);
  const requiredKinds = unique([
    ...specificKinds,
    ...parsed.interests.flatMap(
      (interest: string) => requiredInterestMap[interest] ?? [],
    ),
  ]);
  const parsedWindow = parseAvailableWindow(prompt);
  const timeWindow = parseTimeWindow(prompt);
  const origin = parseOrigin(prompt);
  return {
    ...current,
    prompt,
    origin: origin ?? current.origin,
    region: pilotRegionFor(parsed.region) ?? current.region,
    transport: parsed.transport ? legacyTransportToMode[parsed.transport] ?? current.transport : current.transport,
    availableTime: parsedWindow ?? (parsed.days && parsed.days > 1 ? "multi" : current.availableTime),
    availableFrom: timeWindow.from ?? current.availableFrom,
    availableTo: timeWindow.to ?? current.availableTo,
    kinds: kinds.length > 0 ? kinds : current.kinds,
    requiredKinds:
      parsed.interests.length > 0 ? requiredKinds : current.requiredKinds,
    avoidCrowds: parsed.avoidCrowds ?? current.avoidCrowds,
    difficulty:
      parsed.difficulty === "moderate"
        ? "moderate"
        : parsed.difficulty === "easy"
          ? "easy"
          : current.difficulty,
    needs: unique([...current.needs, ...parseNeeds(prompt)]),
  };
};

const toRadians = (value: number) => (value * Math.PI) / 180;

export const haversineKm = (from: OriginPoint, experience: Experience) => {
  const earthRadius = 6371;
  const latitudeDelta = toRadians(experience.latitude - from.lat);
  const longitudeDelta = toRadians(experience.longitude - from.lng);
  const startLatitude = toRadians(from.lat);
  const endLatitude = toRadians(experience.latitude);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(startLatitude) * Math.cos(endLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const estimateTravelMinutes = (
  origin: OriginPoint | null,
  experience: Experience,
  transport: TransportMode,
) => {
  if (!origin) return experience.travel[transport] ?? null;
  const distance = haversineKm(origin, experience);
  const speeds: Record<TransportMode, number> = {
    walking: 4.5,
    bicycle: 15,
    public: 28,
    car: 52,
    mixed: 24,
  };
  const accessMinutes: Record<TransportMode, number> = {
    walking: 0,
    bicycle: 5,
    public: 22,
    car: 8,
    mixed: 16,
  };
  return Math.round((distance / speeds[transport]) * 60 + accessMinutes[transport]);
};

const availableMinutes = (preferences: SearchPreferences) => {
  const presets: Record<SearchPreferences["availableTime"], number> = {
    short: 120,
    half: 300,
    full: 600,
    multi: 1440,
  };
  if (preferences.startsAt && preferences.endsAt) {
    const difference = Date.parse(preferences.endsAt) - Date.parse(preferences.startsAt);
    if (Number.isFinite(difference) && difference > 0) return Math.round(difference / 60000);
  }
  if (preferences.availableFrom && preferences.availableTo) {
    const [fromHour, fromMinute] = preferences.availableFrom.split(":").map(Number);
    const [toHour, toMinute] = preferences.availableTo.split(":").map(Number);
    const difference = toHour * 60 + toMinute - (fromHour * 60 + fromMinute);
    if (difference > 0) return difference;
  }
  return presets[preferences.availableTime];
};

const needFit = (experience: Experience, need: string) => {
  if (need === "Children") return experience.kind.includes("family") || experience.difficulty === "easy";
  if (need === "Dog") return experience.kind.some((kind) => kind === "nature" || kind === "hiking" || kind === "villages");
  if (need === "Reduced mobility") return experience.kind.includes("accessible") && experience.difficulty === "easy";
  if (need === "Stroller") return experience.kind.includes("accessible") && experience.difficulty === "easy";
  if (need === "No exposed paths") return experience.difficulty === "easy";
  if (need === "Indoor alternative") return experience.kind.includes("culture");
  if (need === "Low-cost") return !experience.partner || experience.kind.includes("nature");
  return true;
};

const eligibilityFor = (
  experience: Experience,
  preferences: SearchPreferences,
  origin: OriginPoint | null,
  routeTimes: Record<string, number>,
  weather?: WeatherContext,
) => {
  const travelMinutes =
    routeTimes[experience.id] ??
    estimateTravelMinutes(origin, experience, preferences.transport);
  const totalWindow = availableMinutes(preferences);
  const totalRequired = experience.durationMinutes + (travelMinutes ?? 0) * 2;
  const curatedScenario = curatedScenarioFor(preferences);
  const curatedAlternative = curatedAlternativeFor(curatedScenario, experience.id);
  const crowdAssessment = buildCrowdAssessment(experience, {
    visitDateTime: preferences.startsAt,
    weather,
  });
  const regionFits =
    !preferences.region || experience.region === preferences.region;
  const requiredKindsFit = Boolean(curatedAlternative) ||
    (preferences.requiredKinds ?? []).every((kind) => experience.kind.includes(kind));
  const allNeedsFit = preferences.needs.every((need) =>
    needFit(experience, need),
  );
  const difficultyFits = Boolean(curatedAlternative) ||
    preferences.difficulty !== "easy" || experience.difficulty === "easy";
  const crowdFits = !preferences.avoidCrowds || crowdAssessment.effectiveLevel !== "high";
  const travelFits =
    !origin || travelMinutes === null || travelMinutes <= preferences.maxTravelMinutes;
  const selectedSeason = seasonForDate(preferences.startsAt);
  const seasonFits =
    !experience.seasons?.length || experience.seasons.includes(selectedSeason);
  const expertScenarioFits =
    experience.catalogueSource !== "team-expert" ||
    Boolean(curatedAlternative);

  return {
    travelMinutes,
    totalWindow,
    totalRequired,
    crowdAssessment,
    eligible:
      regionFits &&
      requiredKindsFit &&
      allNeedsFit &&
      difficultyFits &&
      crowdFits &&
      seasonFits &&
      expertScenarioFits &&
      travelFits &&
      totalRequired <= totalWindow,
  };
};

export const getEligibleExperiences = (
  experiences: Experience[],
  preferences: SearchPreferences,
  options: {
    origin: OriginPoint | null;
    routeTimes?: Record<string, number>;
    weather?: WeatherContext;
  },
) => {
  const routeTimes = options.routeTimes ?? {};
  const eligible = experiences.filter(
    (experience) =>
      eligibilityFor(
        experience,
        preferences,
        options.origin,
        routeTimes,
        options.weather,
      ).eligible,
  );
  const curatedScenario = curatedScenarioFor(preferences);
  if (!curatedScenario) return eligible;
  const order = new Map(curatedScenario.alternatives.map((alternative, index) => [alternative.id, index]));
  return eligible.sort((first, second) => (order.get(first.id) ?? 999) - (order.get(second.id) ?? 999));
};

const scoreExperience = (
  experience: Experience,
  preferences: SearchPreferences,
  origin: OriginPoint | null,
  weather: WeatherContext,
  routeTimes: Record<string, number>,
) => {
  const eligibility = eligibilityFor(
    experience,
    preferences,
    origin,
    routeTimes,
    weather,
  );
  const travelMinutes = eligibility.travelMinutes;
  const crowdAssessment = eligibility.crowdAssessment;
  const selectedKinds = preferences.kinds.length > 0 ? preferences.kinds : ["nature"];
  const kindMatches = experience.kind.filter((kind) => selectedKinds.includes(kind)).length;
  const totalWindow = eligibility.totalWindow;
  const totalRequired = eligibility.totalRequired;
  const allNeedsFit = preferences.needs.every((need) => needFit(experience, need));

  let score = kindMatches * 20;
  if (experience.difficulty === preferences.difficulty) score += 14;
  else if (preferences.difficulty === "easy" && experience.difficulty === "challenging") score -= 28;
  if (!origin) score += 4;
  else if (travelMinutes !== null && travelMinutes <= preferences.maxTravelMinutes) score += 22;
  else if (travelMinutes !== null) score -= Math.min(35, travelMinutes - preferences.maxTravelMinutes);
  if (totalRequired <= totalWindow) score += 18;
  else score -= Math.min(30, Math.round((totalRequired - totalWindow) / 10));

  // Score crowd using the deterministic crowd assessment (separating observed vs estimated)
  const effectiveCrowd = crowdAssessment.effectiveLevel;
  if (effectiveCrowd === "low") score += 18;
  if (effectiveCrowd === "moderate") score += 6;
  if (effectiveCrowd === "high") score -= 14;
  score += Math.round((50 - crowdAssessment.effectiveScore) * 0.16);

  if (allNeedsFit) score += preferences.needs.length * 8;
  else score -= 35;

  const adverseWeather =
    isAdverseOutdoorWeather(weather) ||
    (weather.precipitationProbability ?? 0) >= 50;
  const freezingWeather = isFreezingOrSnowWeather(weather);
  const indoorCompatible =
    experience.kind.includes("culture") ||
    experience.kind.includes("museum") ||
    experience.kind.includes("villages");

  if (adverseWeather) {
    if (indoorCompatible) score += 12;
    if (
      (experience.kind.includes("hiking") || experience.kind.includes("water")) &&
      !experience.kind.includes("culture") &&
      !experience.kind.includes("museum")
    ) {
      score -= 12;
    }
  } else if (freezingWeather) {
    if (experience.kind.includes("winter") || indoorCompatible) score += 6;
    if (experience.kind.includes("water") && !experience.kind.includes("winter")) {
      score -= 8;
    }
  }

  if (experience.validation === "Verified Gem") score += 8;
  if (experience.validation === "Locally reviewed") score += 5;
  if (experience.partner) score += 4;
  const selectedSeason = seasonForDate(preferences.startsAt);
  if (experience.seasons?.includes(selectedSeason)) score += 12;
  if (experience.peakSeasons?.includes(selectedSeason)) score += 4;
  const curatedScenario = curatedScenarioFor(preferences);
  const scenarioIndex = curatedScenario?.alternatives.findIndex((alternative) => alternative.id === experience.id) ?? -1;
  if (scenarioIndex >= 0) score += 240 - scenarioIndex * 18;
  if (origin) {
    const pilotIds = origin.lat >= 47
      ? ["catalogue-bav_020", "catalogue-bav_013", "catalogue-bav_014"]
      : ["catalogue-vda_005", "catalogue-vda_002", "catalogue-vda_013"];
    const demoRank = pilotIds.indexOf(experience.id);
    if (demoRank >= 0) score += 42 - demoRank * 6;
  }

  return {
    score,
    travelMinutes,
    allNeedsFit,
    totalRequired,
    totalWindow,
    crowdAssessment,
  };
};

const reasonsFor = (
  experience: Experience,
  preferences: SearchPreferences,
  travelMinutes: number | null,
  weather: WeatherContext,
  crowdAssessment: CrowdAssessment,
) => {
  const reasons: string[] = [];
  const curatedScenario = curatedScenarioFor(preferences);
  const curatedAlternative = curatedAlternativeFor(curatedScenario, experience.id);
  if (curatedAlternative) {
    reasons.push(`${curatedAlternative.travelNote} · team estimate`);
    if (curatedAlternative.accessNote) reasons.push(curatedAlternative.accessNote);
  }
  const matchedKinds = experience.kind.filter((kind) => preferences.kinds.includes(kind));
  if (matchedKinds.length > 0) reasons.push(`Matches your ${matchedKinds.slice(0, 2).join(" and ")} interests`);
  if (travelMinutes !== null && travelMinutes <= preferences.maxTravelMinutes) {
    const hours = Math.floor(travelMinutes / 60);
    const remainder = travelMinutes % 60;
    reasons.push(`Reachable in about ${hours ? `${hours}h${remainder ? ` ${remainder}m` : ""}` : `${travelMinutes}m`}`);
  }
  if (crowdAssessment.effectiveLevel === "low") {
    reasons.push(`Lower estimated crowd during ${crowdAssessment.estimated.recommendedWindow}`);
  } else {
    reasons.push(`Lower-pressure arrival window estimated around ${crowdAssessment.estimated.recommendedWindow}`);
  }
  if (
    (isAdverseOutdoorWeather(weather) || (weather.precipitationProbability ?? 0) >= 50) &&
    (experience.kind.includes("culture") || experience.kind.includes("museum"))
  ) {
    reasons.push("More resilient to expected wet or windy weather");
  }
  if (preferences.needs.length > 0 && preferences.needs.every((need) => needFit(experience, need))) reasons.push("Compatible with your specific needs");
  const selectedSeason = seasonForDate(preferences.startsAt);
  if (experience.seasons?.includes(selectedSeason)) reasons.push(`Suitable for a ${selectedSeason} visit`);
  return unique([...reasons, ...experience.reasons]).slice(0, 4);
};

export const rankExperiences = (
  experiences: Experience[],
  preferences: SearchPreferences,
  options: {
    origin: OriginPoint | null;
    weather: WeatherContext;
    routeTimes?: Record<string, number>;
  },
): RankedExperience[] => {
  const routeTimes = options.routeTimes ?? {};
  const eligible = getEligibleExperiences(experiences, preferences, {
    origin: options.origin,
    routeTimes,
    weather: options.weather,
  });
  const scored = eligible
    .map((experience) => {
      const result = scoreExperience(experience, preferences, options.origin, options.weather, routeTimes);
      return {
        experience,
        score: result.score,
        travelMinutes: result.travelMinutes,
        allNeedsFit: result.allNeedsFit,
        crowdAssessment: result.crowdAssessment,
        reasons: reasonsFor(
          experience,
          preferences,
          result.travelMinutes,
          options.weather,
          result.crowdAssessment,
        ),
      };
    })
    .filter((item) => item.allNeedsFit)
    .sort((first, second) => second.score - first.score);

  const source = scored;

  const best = source[0];
  const quietest = source
    .filter((item) => item.experience.id !== best?.experience.id)
    .sort((first, second) => {
      return (
        first.crowdAssessment.effectiveScore - second.crowdAssessment.effectiveScore ||
        second.score - first.score
      );
    })[0];
  const excludedIds = new Set([best?.experience.id, quietest?.experience.id]);
  const localImpact = source
    .filter((item) => !excludedIds.has(item.experience.id))
    .sort((first, second) => {
      const impact = (item: typeof first) =>
        (item.experience.partner ? 12 : 0) +
        (item.experience.validation === "Verified Gem" ? 8 : item.experience.validation === "Locally reviewed" ? 5 : 0) +
        item.score * 0.2;
      return impact(second) - impact(first);
    })[0];

  return [
    best && { ...best, label: "Best match" as const },
    quietest && { ...quietest, label: "Quietest choice" as const },
    localImpact && { ...localImpact, label: "Most local impact" as const },
  ].filter(Boolean) as RankedExperience[];
};
