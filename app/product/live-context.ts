"use client";

import { useEffect, useState } from "react";
import { fetchRoadGeometry, geocodePlace } from "../lib/geo";
import type { Experience, TransportMode } from "./types";
import type { OriginPoint } from "./recommendation-engine";
import {
  truncateCoordinate,
  unavailableWeather,
  type WeatherContext,
} from "./weather";

const routeMode = (transport: TransportMode) => {
  if (transport === "car") return "driving";
  if (transport === "bicycle") return "cycling";
  if (transport === "walking") return "walking";
  if (transport === "mixed") return "walking";
  return "public_transport";
};

export const useOriginPoint = (query: string) => {
  const [origin, setOrigin] = useState<OriginPoint | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "not-found" | "error">("idle");

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      queueMicrotask(() => {
        setOrigin(null);
        setStatus("idle");
      });
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setStatus("loading");
      geocodePlace(trimmed, controller.signal)
        .then((result: { label: string; lat: number; lng: number } | null) => {
          if (!result) {
            setOrigin(null);
            setStatus("not-found");
            return;
          }
          setOrigin(result);
          setStatus("ready");
        })
        .catch((error: unknown) => {
          if ((error as { name?: string })?.name === "AbortError") return;
          setOrigin(null);
          setStatus("error");
        });
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return { origin, status };
};

const clientWeatherCache = new Map<
  string,
  { weather: WeatherContext; expiresAtMs: number }
>();

export const useLiveWeather = (origin: OriginPoint | null, startsAt?: string) => {
  const [weather, setWeather] = useState<WeatherContext>(() =>
    unavailableWeather("no-origin"),
  );

  useEffect(() => {
    if (!origin) {
      queueMicrotask(() => setWeather(unavailableWeather("no-origin")));
      return;
    }
    const lat = truncateCoordinate(origin.lat);
    const lon = truncateCoordinate(origin.lng);
    const hourKey = startsAt ? startsAt.slice(0, 13) : "now";
    const cacheKey = `${lat.toFixed(4)}:${lon.toFixed(4)}:${hourKey}:${origin.label}`;
    const cached = clientWeatherCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAtMs) {
      queueMicrotask(() => setWeather(cached.weather));
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      lat: lat.toFixed(4),
      lon: lon.toFixed(4),
      label: origin.label,
    });
    if (startsAt) params.set("startsAt", startsAt);

    fetch(`/api/weather?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("weather-unavailable");
        return response.json();
      })
      .then((payload) => {
        const nextWeather = payload as WeatherContext;
        const ttlMs =
          nextWeather.source === "unavailable" ? 2 * 60 * 1000 : 15 * 60 * 1000;
        clientWeatherCache.set(cacheKey, {
          weather: nextWeather,
          expiresAtMs: Date.now() + ttlMs,
        });
        setWeather(nextWeather);
      })
      .catch((error: unknown) => {
        if ((error as { name?: string })?.name === "AbortError") return;
        setWeather(unavailableWeather("network-error", origin.label));
      });
    return () => controller.abort();
  }, [origin, startsAt]);

  return weather;
};

export const useRoadTimes = (
  origin: OriginPoint | null,
  experiences: Experience[],
  transport: TransportMode,
) => {
  const [routeTimes, setRouteTimes] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!origin || transport === "public" || experiences.length === 0) {
      queueMicrotask(() =>
        setRouteTimes((current) =>
          Object.keys(current).length === 0 ? current : {},
        ),
      );
      return;
    }
    const controller = new AbortController();
    const mode = routeMode(transport);
    Promise.all(
      experiences.slice(0, 3).map(async (experience) => {
        try {
          const route = await fetchRoadGeometry(
            { lat: origin.lat, lng: origin.lng },
            { lat: experience.latitude, lng: experience.longitude },
            mode,
            controller.signal,
          );
          return [experience.id, route?.durationMinutes ? Math.round(route.durationMinutes) : null] as const;
        } catch (error) {
          if ((error as { name?: string })?.name === "AbortError") return [experience.id, null] as const;
          return [experience.id, null] as const;
        }
      }),
    ).then((entries) => {
      if (controller.signal.aborted) return;
      setRouteTimes(
        Object.fromEntries(entries.filter((entry): entry is readonly [string, number] => entry[1] !== null)),
      );
    });
    return () => controller.abort();
  }, [experiences, origin, transport]);

  return routeTimes;
};

export const useSelectedRoute = (
  origin: OriginPoint | null,
  experience: Experience | null,
  transport: TransportMode,
) => {
  const [coordinates, setCoordinates] = useState<Array<[number, number]>>([]);

  useEffect(() => {
    if (!origin || !experience || transport === "public") {
      queueMicrotask(() =>
        setCoordinates((current) => (current.length === 0 ? current : [])),
      );
      return;
    }
    const controller = new AbortController();
    fetchRoadGeometry(
      { lat: origin.lat, lng: origin.lng },
      { lat: experience.latitude, lng: experience.longitude },
      routeMode(transport),
      controller.signal,
    )
      .then((route: { coordinates?: Array<[number, number]> } | null) => {
        setCoordinates(route?.coordinates ?? []);
      })
      .catch((error: unknown) => {
        if ((error as { name?: string })?.name === "AbortError") return;
        setCoordinates([]);
      });
    return () => controller.abort();
  }, [experience, origin, transport]);

  return coordinates;
};
