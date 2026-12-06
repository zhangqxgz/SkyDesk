import type { FeatureCollection, Point, Polygon } from "geojson";
import { LocateFixed, Maximize2 } from "lucide-react";
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { circleRing } from "@/lib/geo";
import type { DerivedAircraft, Theme } from "../types";

// MapLibre 6 ships its worker as a separate ES module. Vite's dev server can
// resolve it from node_modules, but a production build otherwise leaves the
// worker URL pointing at an asset that does not exist. `?url` emits the file
// and gives us a stable URL for both dev and release.
setWorkerUrl(maplibreWorkerUrl);

const STYLE_URLS: Record<Theme, string> = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  light: "https://tiles.openfreemap.org/styles/positron",
};

const RADIUS_OPTIONS = [10, 20, 50, 100];

const FALLBACK_STYLE = {
  version: 8,
  sources: {},
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#05080d" },
    },
  ],
};

type MapViewProps = {
  aircraft: DerivedAircraft[];
  center: { lat: number; lon: number };
  radiusKm: number;
  selectedIcao: string | null;
  theme: Theme;
  onSelect: (icao24: string | null) => void;
  onRadiusChange: (km: number) => void;
};

function planeSvg(color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <filter id="g" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="1.8" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <path d="M32 5.5 36.4 24.4 58.5 33.2v5.2L36.4 34l-1 16.8 8.2 5.4v4L32 56.7l-11.6 3.5v-4l8.2-5.4-1-16.8L5.5 38.4v-5.2L27.6 24.4Z"
      fill="${color}" stroke="rgba(255,255,255,0.82)" stroke-width="1.3"
      stroke-linejoin="round" filter="url(#g)"/>
  </svg>`;
}

function addPlaneImage(map: MapLibreMap, name: string, color: string) {
  if (map.hasImage(name)) return;
  const image = new Image(64, 64);
  image.onload = () => {
    if (map.hasImage(name)) return;
    try {
      map.addImage(name, image, { pixelRatio: 2 });
    } catch {
      // The style changed while the image was loading; the next style.load
      // calls setup again.
    }
  };
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(planeSvg(color))}`;
}

function radiusFeature(
  lat: number,
  lon: number,
  radiusKm: number,
): FeatureCollection<Polygon> {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: {
          type: "Polygon",
          coordinates: [circleRing(lat, lon, radiusKm)],
        },
      },
    ],
  };
}

function aircraftFeature(
  aircraft: DerivedAircraft[],
  selectedIcao: string | null,
): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: aircraft.map((item) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [item.predictedLon, item.predictedLat],
      },
      properties: {
        icao24: item.icao24,
        callsign: item.callsign ?? item.icao24,
        heading: item.headingDeg ?? 0,
        selected: item.icao24 === selectedIcao,
      },
    })),
  };
}

function updateAircraft(
  map: MapLibreMap,
  aircraft: DerivedAircraft[],
  selectedIcao: string | null,
) {
  const source = map.getSource("aircraft") as GeoJSONSource | undefined;
  source?.setData(aircraftFeature(aircraft, selectedIcao));
}

function updateRadius(
  map: MapLibreMap,
  lat: number,
  lon: number,
  radiusKm: number,
) {
  const source = map.getSource("radius") as GeoJSONSource | undefined;
  source?.setData(radiusFeature(lat, lon, radiusKm));
}

function fitRadius(
  map: MapLibreMap,
  lat: number,
  lon: number,
  radiusKm: number,
  duration = 0,
) {
  const ring = circleRing(lat, lon, radiusKm);
  const bounds = new LngLatBounds(ring[0], ring[0]);
  for (const coordinate of ring) bounds.extend(coordinate);
  map.fitBounds(bounds, { padding: 26, duration, maxZoom: 13, linear: false });
}

function syncUserMarker(
  map: MapLibreMap,
  holder: { current: Marker | null },
  lat: number,
  lon: number,
) {
  if (!holder.current) {
    const element = document.createElement("div");
    element.className = "user-dot";
    holder.current = new Marker({ element, anchor: "center" })
      .setLngLat([lon, lat])
      .addTo(map);
  } else {
    holder.current.setLngLat([lon, lat]);
  }
}

export function MapView({
  aircraft,
  center,
  radiusKm,
  selectedIcao,
  theme,
  onSelect,
  onRadiusChange,
}: MapViewProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const userMarkerRef = useRef<Marker | null>(null);
  const themeRef = useRef(theme);
  const autoFitRef = useRef(true);
  const hasFittedRef = useRef(false);
  const [failed, setFailed] = useState(false);

  const aircraftRef = useRef(aircraft);
  const selectedRef = useRef(selectedIcao);
  const centerRef = useRef(center);
  const radiusRef = useRef(radiusKm);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    aircraftRef.current = aircraft;
  }, [aircraft]);
  useEffect(() => {
    selectedRef.current = selectedIcao;
  }, [selectedIcao]);
  useEffect(() => {
    centerRef.current = { lat: center.lat, lon: center.lon };
  }, [center.lat, center.lon]);
  useEffect(() => {
    radiusRef.current = radiusKm;
  }, [radiusKm]);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: STYLE_URLS[themeRef.current],
        center: [centerRef.current.lon, centerRef.current.lat],
        zoom: 11.2,
        minZoom: 3,
        maxZoom: 16,
        fadeDuration: 180,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: { compact: true },
      });
    } catch (error) {
      console.warn("MapLibre failed to initialize", error);
      window.setTimeout(() => setFailed(true), 0);
      return;
    }

    mapRef.current = map;
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();

    const fallbackTimer = window.setTimeout(() => {
      if (!map.isStyleLoaded()) {
        map.setStyle(
          FALLBACK_STYLE as unknown as Parameters<MapLibreMap["setStyle"]>[0],
        );
      }
    }, 9000);

    const setup = () => {
      window.clearTimeout(fallbackTimer);

      if (!map.getSource("radius")) {
        map.addSource("radius", {
          type: "geojson",
          data: radiusFeature(
            centerRef.current.lat,
            centerRef.current.lon,
            radiusRef.current,
          ),
        });
        map.addLayer({
          id: "radius-fill",
          type: "fill",
          source: "radius",
          paint: { "fill-color": "#6ee7f9", "fill-opacity": 0.035 },
        });
        map.addLayer({
          id: "radius-line",
          type: "line",
          source: "radius",
          paint: {
            "line-color": "#6ee7f9",
            "line-opacity": 0.55,
            "line-width": 1.2,
            "line-dasharray": [4, 4],
          },
        });
      }

      if (!map.getSource("aircraft")) {
        map.addSource("aircraft", {
          type: "geojson",
          data: aircraftFeature(
            aircraftRef.current,
            selectedRef.current,
          ),
        });

        map.addLayer({
          id: "aircraft-selected-ring",
          type: "circle",
          source: "aircraft",
          filter: ["==", ["get", "selected"], true],
          paint: {
            "circle-radius": 18,
            "circle-color": "rgba(110,231,249,0.06)",
            "circle-stroke-color": "#6ee7f9",
            "circle-stroke-width": 1.1,
            "circle-stroke-opacity": 0.85,
          },
        });

        map.addLayer({
          id: "aircraft",
          type: "symbol",
          source: "aircraft",
          layout: {
            "icon-image": [
              "case",
              ["get", "selected"],
              "plane-selected",
              "plane",
            ],
            "icon-size": [
              "interpolate",
              ["linear"],
              ["zoom"],
              8,
              0.5,
              12,
              0.76,
              16,
              1,
            ],
            "icon-rotate": ["get", "heading"],
            "icon-rotation-alignment": "map",
            "icon-pitch-alignment": "map",
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
          },
        });

        map.addLayer({
          id: "aircraft-label",
          type: "symbol",
          source: "aircraft",
          minzoom: 11.8,
          layout: {
            "text-field": ["coalesce", ["get", "callsign"], ["get", "icao24"]],
            "text-font": ["Noto Sans Regular"],
            "text-size": 9.5,
            "text-offset": [0, 1.6],
            "text-anchor": "top",
            "text-allow-overlap": false,
            "text-ignore-placement": false,
          },
          paint: {
            "text-color": "#cfe8ff",
            "text-halo-color": "rgba(2,6,12,0.92)",
            "text-halo-width": 1.2,
          },
        });

        map.addLayer({
          id: "aircraft-label-selected",
          type: "symbol",
          source: "aircraft",
          filter: ["==", ["get", "selected"], true],
          layout: {
            "text-field": ["coalesce", ["get", "callsign"], ["get", "icao24"]],
            "text-font": ["Noto Sans Regular"],
            "text-size": 11,
            "text-offset": [0, 1.8],
            "text-anchor": "top",
            "text-allow-overlap": true,
          },
          paint: {
            "text-color": "#f0fdff",
            "text-halo-color": "rgba(2,6,12,0.96)",
            "text-halo-width": 1.4,
          },
        });

        map.on("click", "aircraft", (event) => {
          const icao24 = event.features?.[0]?.properties?.icao24;
          if (typeof icao24 === "string") onSelectRef.current(icao24);
        });
        map.on("mouseenter", "aircraft", () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "aircraft", () => {
          map.getCanvas().style.cursor = "";
        });
      }

      addPlaneImage(map, "plane", "#7dd3fc");
      addPlaneImage(map, "plane-selected", "#f0fdff");

      updateAircraft(map, aircraftRef.current, selectedRef.current);
      updateRadius(
        map,
        centerRef.current.lat,
        centerRef.current.lon,
        radiusRef.current,
      );
      syncUserMarker(
        map,
        userMarkerRef,
        centerRef.current.lat,
        centerRef.current.lon,
      );

      if (!hasFittedRef.current) {
        hasFittedRef.current = true;
        fitRadius(
          map,
          centerRef.current.lat,
          centerRef.current.lon,
          radiusRef.current,
        );
      }
    };

    map.on("load", setup);
    map.on("style.load", setup);
    map.on("dragstart", () => {
      autoFitRef.current = false;
    });
    map.on("error", (event) => {
      if (import.meta.env.DEV) {
        console.debug("MapLibre error", event.error?.message);
      }
    });

    return () => {
      window.clearTimeout(fallbackTimer);
      map.remove();
      mapRef.current = null;
      userMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (themeRef.current === theme) return;
    themeRef.current = theme;
    map.setStyle(STYLE_URLS[theme]);
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    updateAircraft(map, aircraft, selectedIcao);
  }, [aircraft, selectedIcao]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    updateRadius(map, center.lat, center.lon, radiusKm);
    syncUserMarker(map, userMarkerRef, center.lat, center.lon);
    if (autoFitRef.current) {
      fitRadius(map, center.lat, center.lon, radiusKm, 500);
    }
  }, [center.lat, center.lon, radiusKm]);

  const recenter = () => {
    const map = mapRef.current;
    if (!map) return;
    autoFitRef.current = true;
    fitRadius(map, center.lat, center.lon, radiusKm, 700);
  };

  const fitAll = () => {
    const map = mapRef.current;
    if (!map) return;
    autoFitRef.current = true;
    fitRadius(map, center.lat, center.lon, radiusKm, 500);
  };

  return (
    <div className="map-shell h-full w-full">
      <div
        ref={containerRef}
        className="absolute inset-0"
        style={{ position: "absolute", inset: 0 }}
      />
      <div className="map-vignette" />

      <div className="absolute left-2 top-2 z-10 flex gap-1">
        {RADIUS_OPTIONS.map((km) => (
          <button
            key={km}
            type="button"
            className="chip"
            data-active={radiusKm === km}
            onClick={() => onRadiusChange(km)}
          >
            {t("map.radius", { km })}
          </button>
        ))}
      </div>

      <div className="absolute right-2 top-2 z-10 flex gap-1">
        <button
          type="button"
          className="icon-button border border-white/10 bg-slate-950/40 backdrop-blur-md hover:bg-slate-900/60"
          title={t("map.recenter")}
          aria-label={t("map.recenter")}
          onClick={recenter}
        >
          <LocateFixed className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="icon-button border border-white/10 bg-slate-950/40 backdrop-blur-md hover:bg-slate-900/60"
          title={t("map.fit")}
          aria-label={t("map.fit")}
          onClick={fitAll}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {failed ? (
        <div className="absolute inset-0 z-10 grid place-items-center bg-[#05080d] text-[11px] text-slate-400">
          {t("map.unavailable")}
        </div>
      ) : null}
    </div>
  );
}
