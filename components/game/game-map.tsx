"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, Marker, PaddingOptions } from "maplibre-gl";
import type { Spot } from "@/lib/types";
import type { SpotState, UserPosition } from "@/lib/game";
import { applyLabelLanguage, applyUkiyoeStyle, BASE_STYLE_URL } from "@/components/game/map-style";
import { useI18n } from "@/lib/i18n/context";

type MapLibreModule = typeof import("maplibre-gl");

export type MapSpot = {
  spot: Spot;
  state: SpotState;
  thumbnailUrl: string | null;
};

const DESKTOP_QUERY = "(min-width: 900px)";
const RADIUS_SOURCE = "selected-radius";

/** Screen area covered by the floating UI, so the camera keeps spots clear of it. */
function getUiPadding(): PaddingOptions {
  return window.matchMedia(DESKTOP_QUERY).matches
    ? { top: 96, left: 40, right: 460, bottom: 40 }
    : { top: 120, left: 28, right: 28, bottom: 240 };
}

function circlePolygon(lng: number, lat: number, radiusM: number, steps = 64) {
  const coordinates: [number, number][] = [];
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    coordinates.push([lng + dLng * Math.cos(angle), lat + dLat * Math.sin(angle)]);
  }
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "Polygon" as const, coordinates: [coordinates] }
  };
}

function pinElement({ spot, state, thumbnailUrl }: MapSpot, selected: boolean) {
  const collected = state === "collected" || state === "photographed";
  const inner = collected && thumbnailUrl ? `<img src="${thumbnailUrl}" alt="" draggable="false" />` : `<b>${collected ? "✓" : spot.number}</b>`;
  // MapLibre positions markers via `transform` on the outer element, so animate an inner one.
  const wrapper = document.createElement("div");
  wrapper.className = "pin-icon";
  wrapper.style.zIndex = selected ? "3" : state === "in-range" ? "2" : "1";
  const pin = document.createElement("span");
  pin.className = `pin pin--${state}${selected ? " is-selected" : ""}`;
  pin.innerHTML = `<span class="pin-ring"></span><span class="pin-body">${inner}</span>${
    state === "photographed" ? '<span class="pin-star">★</span>' : ""
  }`;
  wrapper.appendChild(pin);
  return wrapper;
}

export function GameMap({
  spots,
  selectedSpotId,
  userPosition,
  onSelect,
  recenterToken,
  focusPlayerToken
}: {
  spots: MapSpot[];
  selectedSpotId?: string;
  userPosition: UserPosition | null;
  onSelect: (spotId: string) => void;
  recenterToken: number;
  focusPlayerToken: number;
}) {
  const { t, locale } = useI18n();
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const libRef = useRef<MapLibreModule | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const playerMarkerRef = useRef<Marker | null>(null);
  const previousSelectedRef = useRef<string | undefined>(undefined);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const spotsRef = useRef(spots);
  spotsRef.current = spots;
  const userPositionRef = useRef(userPosition);
  userPositionRef.current = userPosition;
  // The map loads asynchronously; drawing effects re-run once it is ready.
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const maplibregl = await import("maplibre-gl");
      if (cancelled || !containerRef.current || mapRef.current) return;
      libRef.current = maplibregl;

      const map = new maplibregl.Map({
        container: containerRef.current,
        style: BASE_STYLE_URL,
        center: [139.77, 35.69],
        zoom: 11,
        // Low enough to see Tokyo from elsewhere in Japan.
        minZoom: 4,
        maxZoom: 18,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        attributionControl: { compact: true },
        // Render CJK labels with a local Mincho-style serif for a woodblock feel.
        localIdeographFontFamily: "'Noto Serif TC', 'Yu Mincho', 'Hiragino Mincho ProN', serif"
      });
      map.touchZoomRotate.disableRotation();
      // 119 pins crowd central Tokyo when zoomed out: shrink them by zoom band (see globals.css).
      const container = containerRef.current;
      const updateZoomBand = () => {
        const zoom = map.getZoom();
        container.dataset.zoom = zoom < 12.3 ? "far" : zoom < 13.8 ? "mid" : "near";
      };
      updateZoomBand();
      map.on("zoom", updateZoomBand);
      map.keyboard.disableRotation();
      mapRef.current = map;

      map.on("style.load", () => {
        applyUkiyoeStyle(map, localeRef.current);
        map.addSource(RADIUS_SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({
          id: "selected-radius-fill",
          type: "fill",
          source: RADIUS_SOURCE,
          paint: { "fill-color": "#c8442c", "fill-opacity": 0.1 }
        });
        map.addLayer({
          id: "selected-radius-line",
          type: "line",
          source: RADIUS_SOURCE,
          paint: { "line-color": "#c8442c", "line-width": 2, "line-dasharray": [2, 2] }
        });
        if (!cancelled) setMapReady(true);
      });
    })();

    return () => {
      cancelled = true;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      playerMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Spot pins.
  useEffect(() => {
    const lib = libRef.current;
    const map = mapRef.current;
    if (!mapReady || !lib || !map) return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = spots.map((item) => {
      const element = pinElement(item, item.spot.id === selectedSpotId);
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectRef.current(item.spot.id);
      });
      const marker = new lib.Marker({ element, anchor: "center" }).setLngLat([item.spot.lng, item.spot.lat]).addTo(map);
      // MapLibre labels every marker "Map marker"; name it after the spot instead.
      element.setAttribute("aria-label", t("map.pin", { number: Number(item.spot.number), title: item.spot.title }));
      return marker;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, spots, selectedSpotId]);

  // Street labels follow the UI language.
  useEffect(() => {
    const map = mapRef.current;
    if (mapReady && map) applyLabelLanguage(map, locale);
  }, [mapReady, locale]);

  // Collection radius around the selected spot.
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const source = map.getSource(RADIUS_SOURCE) as GeoJSONSource | undefined;
    const item = spots.find((entry) => entry.spot.id === selectedSpotId);
    source?.setData({
      type: "FeatureCollection",
      features: item ? [circlePolygon(item.spot.lng, item.spot.lat, item.spot.radiusM)] : []
    });
  }, [mapReady, spots, selectedSpotId]);

  // Player position.
  useEffect(() => {
    const lib = libRef.current;
    const map = mapRef.current;
    if (!mapReady || !lib || !map) return;
    if (!userPosition) {
      playerMarkerRef.current?.remove();
      playerMarkerRef.current = null;
      return;
    }
    if (!playerMarkerRef.current) {
      const element = document.createElement("div");
      element.className = "pin-icon";
      element.innerHTML = '<div class="player-dot"><span></span></div>';
      playerMarkerRef.current = new lib.Marker({ element, anchor: "center" });
    }
    playerMarkerRef.current.getElement().setAttribute("aria-label", t("map.you"));
    playerMarkerRef.current.setLngLat([userPosition.lng, userPosition.lat]).addTo(map);
  }, [mapReady, userPosition, t]);

  // Fly to a newly selected spot.
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const previous = previousSelectedRef.current;
    previousSelectedRef.current = selectedSpotId;
    if (previous === undefined || previous === selectedSpotId) return;
    const item = spotsRef.current.find((entry) => entry.spot.id === selectedSpotId);
    if (!item) return;
    map.flyTo({
      center: [item.spot.lng, item.spot.lat],
      zoom: Math.max(map.getZoom(), 14.5),
      padding: getUiPadding(),
      duration: 900,
      essential: true
    });
  }, [mapReady, selectedSpotId]);

  // Fit every spot (on load, and whenever the player asks for the overview).
  useEffect(() => {
    const lib = libRef.current;
    const map = mapRef.current;
    const current = spotsRef.current;
    if (!mapReady || !lib || !map || current.length === 0) return;
    const bounds = new lib.LngLatBounds();
    current.forEach((entry) => bounds.extend([entry.spot.lng, entry.spot.lat]));
    // Include the player only when they are around the spots; someone in Sendai would push the view out to sea.
    const player = userPositionRef.current;
    if (player) {
      const margin = 0.25;
      const near =
        player.lng > bounds.getWest() - margin &&
        player.lng < bounds.getEast() + margin &&
        player.lat > bounds.getSouth() - margin &&
        player.lat < bounds.getNorth() + margin;
      if (near) bounds.extend([player.lng, player.lat]);
    }
    map.fitBounds(bounds, { padding: getUiPadding(), duration: recenterToken > 0 ? 800 : 0, maxZoom: 15 });
    // Only on load and explicit recenter; following the player is not wanted here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, recenterToken]);

  // Show the player where they are (the locate button, pressed again).
  useEffect(() => {
    const map = mapRef.current;
    const player = userPositionRef.current;
    if (!mapReady || !map || !player || focusPlayerToken === 0) return;
    map.flyTo({ center: [player.lng, player.lat], zoom: Math.max(map.getZoom(), 14), padding: getUiPadding(), duration: 900, essential: true });
  }, [mapReady, focusPlayerToken]);

  return <div ref={containerRef} className="game-map" aria-label={t("map.label")} />;
}
