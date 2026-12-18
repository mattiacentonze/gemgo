"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import type { Locale } from "../domain";

type Props = {
  locale: Locale;
};

type StoryPoint = {
  latitude: number;
  longitude: number;
  tone: "warm" | "cool";
  emphasis?: "origin" | "destination";
};

const DESKTOP_BOUNDS: [[number, number], [number, number]] = [
  [45.44, 6.72],
  [46.02, 7.98],
];

const MOBILE_BOUNDS: [[number, number], [number, number]] = [
  [45.48, 6.78],
  [45.98, 7.92],
];

// The markers are a demonstrative crowd-redistribution story across Valle d’Aosta,
// not live crowd data. Coordinates correspond to real Valle d’Aosta places so every
// overlay remains geographic.
const STORY_POINTS: StoryPoint[] = [
  { latitude: 45.7969, longitude: 6.9689, tone: "warm", emphasis: "origin" }, // Courmayeur
  { latitude: 45.9347, longitude: 7.6311, tone: "warm" }, // Breuil-Cervinia
  { latitude: 45.6089, longitude: 7.3556, tone: "warm" }, // Cogne
  { latitude: 45.7372, longitude: 7.3206, tone: "warm" }, // Aosta Roman Centre
  { latitude: 45.6694, longitude: 7.3114, tone: "warm" }, // Pila
  { latitude: 45.7361, longitude: 7.4942, tone: "warm" }, // Fénis Castle
  { latitude: 45.7492, longitude: 7.6197, tone: "cool", emphasis: "destination" }, // Châtillon
  { latitude: 45.8252, longitude: 7.3259, tone: "cool" }, // Valpelline
  { latitude: 45.8022, longitude: 7.5706, tone: "cool" }, // Torgnon
  { latitude: 45.8386, longitude: 7.6186, tone: "cool" }, // Chamois
  { latitude: 45.7789, longitude: 7.8264, tone: "cool" }, // Gressoney-Saint-Jean
  { latitude: 45.5697, longitude: 7.1186, tone: "cool" }, // Rhêmes-Notre-Dame
  { latitude: 45.8736, longitude: 7.4192, tone: "cool" }, // Bionaz
  { latitude: 45.6228, longitude: 7.6164, tone: "cool" }, // Champorcher
];

const REGION_LABELS = [
  { label: "VALLE D’AOSTA", latitude: 45.72, longitude: 7.38 },
  { label: "MONTE BIANCO", latitude: 45.86, longitude: 6.91 },
  { label: "CERVINO", latitude: 45.96, longitude: 7.66 },
  { label: "GRAN PARADISO", latitude: 45.54, longitude: 7.27 },
] as const;

const copy: Record<Locale, { description: string; demo: string; loading: string }> = {
  en: {
    description: "Real topographic map of Valle d’Aosta with a demonstrative route from a crowded Alpine hotspot to a quieter local alternative.",
    demo: "Illustrative crowd scenario · not live data",
    loading: "Loading Valle d’Aosta terrain",
  },
  it: {
    description: "Mappa topografica reale della Valle d’Aosta con un percorso dimostrativo da un luogo affollato a un’alternativa locale più tranquilla.",
    demo: "Scenario di affollamento illustrativo · dati non live",
    loading: "Caricamento del rilievo della Valle d’Aosta",
  },
  de: {
    description: "Reale topografische Karte des Aostatals mit einer beispielhaften Route von einem stark besuchten Ort zu einer ruhigeren Alternative.",
    demo: "Beispielhaftes Besuchsszenario · keine Live-Daten",
    loading: "Aostatal-Relief wird geladen",
  },
  fr: {
    description: "Carte topographique réelle de la Vallée d’Aoste avec un itinéraire illustratif d’un lieu saturé vers une alternative locale plus calme.",
    demo: "Scénario d’affluence illustratif · données non live",
    loading: "Chargement du relief de la Vallée d’Aoste",
  },
  sl: {
    description: "Resnični topografski zemljevid Doline Aoste s ponazoritveno potjo od obremenjenega kraja do mirnejše lokalne alternative.",
    demo: "Ponazoritveni scenarij obiska · brez podatkov v živo",
    loading: "Nalaganje reliefa Doline Aoste",
  },
};

const quadraticRoute = (
  start: [number, number],
  control: [number, number],
  end: [number, number],
  steps = 44,
) => Array.from({ length: steps + 1 }, (_, index) => {
  const progress = index / steps;
  const inverse = 1 - progress;
  return [
    inverse * inverse * start[0] + 2 * inverse * progress * control[0] + progress * progress * end[0],
    inverse * inverse * start[1] + 2 * inverse * progress * control[1] + progress * progress * end[1],
  ] as [number, number];
});

const ROUTE_POINTS = quadraticRoute(
  [45.7969, 6.9689],
  [45.94, 7.34],
  [45.7492, 7.6197],
);

const markerMarkup = (point: StoryPoint) => {
  const emphasis = point.emphasis ? ` is-${point.emphasis}` : "";
  return `<span class="hero-story-dot is-${point.tone}${emphasis}" aria-hidden="true"><span class="hero-story-dot-halo"></span><span class="hero-story-dot-ring"></span><span class="hero-story-dot-core"></span></span>`;
};

export default function HeroAlpineMap({ locale }: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const arrowRef = useRef<LeafletMarker | null>(null);
  const [terrainReady, setTerrainReady] = useState(false);
  const descriptionId = useId();
  const text = copy[locale];

  useEffect(() => {
    let active = true;
    let resizeFrame = 0;
    let settleTimer = 0;
    let resizeObserver: ResizeObserver | null = null;

    const setup = async () => {
      const { default: L } = await import("leaflet");
      if (!active || !mapContainerRef.current || mapRef.current) return;

      const map = L.map(mapContainerRef.current, {
        attributionControl: false,
        boxZoom: false,
        doubleClickZoom: false,
        dragging: false,
        fadeAnimation: true,
        inertia: false,
        keyboard: false,
        maxZoom: 12,
        minZoom: 8,
        preferCanvas: false,
        scrollWheelZoom: false,
        tapHold: false,
        touchZoom: false,
        zoomAnimation: false,
        zoomControl: false,
        zoomSnap: 0.1,
      });

      map.createPane("heroLabelsPane");
      map.getPane("heroLabelsPane")!.style.zIndex = "430";
      map.createPane("heroRoutePane");
      map.getPane("heroRoutePane")!.style.zIndex = "450";
      map.createPane("heroMarkersPane");
      map.getPane("heroMarkersPane")!.style.zIndex = "470";

      const tiles = L.tileLayer(
        "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        {
          attribution: "© OpenStreetMap contributors · © OpenTopoMap (CC-BY-SA)",
          maxNativeZoom: 17,
          maxZoom: 17,
          subdomains: "abc",
          updateWhenIdle: true,
          keepBuffer: 1,
        },
      );
      tiles.once("tileload", () => active && setTerrainReady(true));
      tiles.once("load", () => active && setTerrainReady(true));
      tiles.addTo(map);

      REGION_LABELS.forEach(({ label, latitude, longitude }) => {
        L.marker([latitude, longitude], {
          pane: "heroLabelsPane",
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "hero-country-label",
            html: `<span>${label}</span>`,
            iconAnchor: [54, 10],
            iconSize: [108, 20],
          }),
        }).addTo(map);
      });

      STORY_POINTS.forEach((point) => {
        const primary = Boolean(point.emphasis);
        const size = primary ? 64 : 22;
        L.marker([point.latitude, point.longitude], {
          pane: "heroMarkersPane",
          interactive: false,
          keyboard: false,
          zIndexOffset: primary ? 300 : 0,
          icon: L.divIcon({
            className: "hero-story-marker",
            html: markerMarkup(point),
            iconAnchor: [size / 2, size / 2],
            iconSize: [size, size],
          }),
        }).addTo(map);
      });

      L.polyline(ROUTE_POINTS, {
        pane: "heroRoutePane",
        className: "hero-route-casing",
        color: "#ffffff",
        interactive: false,
        opacity: 0.9,
        smoothFactor: 1.35,
        weight: 7.5,
      }).addTo(map);

      L.polyline(ROUTE_POINTS, {
        pane: "heroRoutePane",
        className: "hero-route-line",
        color: "#ec6049",
        dashArray: "14 12",
        interactive: false,
        lineCap: "round",
        lineJoin: "round",
        opacity: 1,
        smoothFactor: 1.35,
        weight: 3.5,
      }).addTo(map);

      const arrowCoordinate = ROUTE_POINTS[ROUTE_POINTS.length - 3];
      const arrow = L.marker(arrowCoordinate, {
        pane: "heroMarkersPane",
        interactive: false,
        keyboard: false,
        zIndexOffset: 250,
        icon: L.divIcon({
          className: "hero-route-arrow-marker",
          html: '<span class="hero-route-arrow" aria-hidden="true"></span>',
          iconAnchor: [12, 12],
          iconSize: [24, 24],
        }),
      }).addTo(map);
      arrowRef.current = arrow;

      const positionArrow = () => {
        const previous = ROUTE_POINTS[ROUTE_POINTS.length - 5];
        const current = ROUTE_POINTS[ROUTE_POINTS.length - 2];
        const start = map.latLngToContainerPoint(previous);
        const end = map.latLngToContainerPoint(current);
        const angle = Math.atan2(end.y - start.y, end.x - start.x) * (180 / Math.PI);
        const element = arrow.getElement();
        element?.style.setProperty("--hero-route-angle", `${angle}deg`);
      };

      const fitStory = (width: number) => {
        const bounds = width <= 820 ? MOBILE_BOUNDS : DESKTOP_BOUNDS;
        map.fitBounds(bounds, {
          animate: false,
          padding: width <= 820 ? [2, 2] : [10, 12],
        });
        // Crop the top 10% of the fitted scene and reframe the geography upward.
        // The existing mask remains fixed to the viewport, so its soft fade is
        // reapplied after the crop while the route and both endpoints move up.
        const topCropOffset = (mapContainerRef.current?.clientHeight ?? 0) * 0.1;
        const cardClearance = width <= 820 ? 46 : 86;
        map.panBy([0, cardClearance + topCropOffset], { animate: false });
        positionArrow();
      };

      mapRef.current = map;
      fitStory(mapContainerRef.current.clientWidth);
      map.whenReady(positionArrow);

      resizeObserver = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width ?? 0;
        window.cancelAnimationFrame(resizeFrame);
        resizeFrame = window.requestAnimationFrame(() => {
          map.invalidateSize({ animate: false, pan: false });
          fitStory(width);
        });
      });
      resizeObserver.observe(mapContainerRef.current);

      // A slow tile response must not leave the shimmer running indefinitely.
      settleTimer = window.setTimeout(() => active && setTerrainReady(true), 5000);
    };

    setup();
    return () => {
      active = false;
      resizeObserver?.disconnect();
      window.cancelAnimationFrame(resizeFrame);
      window.clearTimeout(settleTimer);
      arrowRef.current = null;
      mapRef.current?.stop();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <figure
      className={`hero-cartography ${terrainReady ? "is-ready" : "is-loading"}`}
      aria-describedby={descriptionId}
    >
      <figcaption id={descriptionId} className="sr-only">{text.description}</figcaption>
      <div className="hero-cartography-clip">
        <div ref={mapContainerRef} className="hero-leaflet-map" aria-hidden="true" />
        <div className="hero-map-colour-wash" aria-hidden="true" />
        <div className="hero-map-edge-veil" aria-hidden="true" />
      </div>
      {!terrainReady && <span className="hero-map-loading" aria-live="polite">{text.loading}</span>}
      <span className="hero-map-demo-label">{text.demo}</span>
      <small className="hero-map-attribution">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
        <span> · </span>
        <a href="https://opentopomap.org/about" target="_blank" rel="noreferrer">© OpenTopoMap</a>
      </small>
    </figure>
  );
}
