import { type NextRequest, NextResponse } from "next/server";
import {
  isValidCoordinate,
  MetNorwayWeatherClient,
  unavailableWeather,
} from "../../product/weather";

const weatherClient = new MetNorwayWeatherClient({
  userAgent: process.env.GEMGO_WEATHER_USER_AGENT,
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));
  const startsAt = searchParams.get("startsAt") ?? undefined;
  const label = searchParams.get("label")?.slice(0, 80) ?? undefined;

  if (!isValidCoordinate(lat, lon)) {
    return NextResponse.json(
      unavailableWeather("invalid-coordinates", label),
      { status: 400 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const result = await weatherClient.getWeather({
      lat,
      lon,
      startsAt,
      locationLabel: label,
      signal: controller.signal,
    });

    if (result.deprecated) {
      console.warn(
        "[gemgo:weather] MET Norway returned HTTP 203 (product deprecation notice).",
      );
    }

    const headers: Record<string, string> = {
      "Cache-Control": `public, max-age=${result.maxAgeSeconds}, s-maxage=${result.maxAgeSeconds}, stale-while-revalidate=300`,
      "X-GemGo-Weather-Cache": result.cacheStatus,
    };
    if (result.expiresHeader) {
      headers.Expires = result.expiresHeader;
    }

    return NextResponse.json(result.weather, { status: 200, headers });
  } finally {
    clearTimeout(timeout);
  }
}
