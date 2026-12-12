import type { Map as MapLibreMap } from "maplibre-gl";
import type { Locale } from "@/lib/i18n/locales";

/** Free vector tiles, no key: https://openfreemap.org — swap this URL to self-host later. */
export const BASE_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

const PALETTE = {
  paper: "#efe5cf",
  paperDeep: "#e6d9bb",
  park: "#d9dbb8",
  wood: "#cfd3ad",
  water: "#8fb0c6",
  waterLine: "#7a9fbb",
  building: "#e2d4b4",
  buildingEdge: "#d3c29d",
  roadMinor: "#f8f1e1",
  roadMajor: "#fbf5e8",
  roadCasing: "#d6c39b",
  motorway: "#f0d9a6",
  motorwayCasing: "#c4a669",
  rail: "#b3a07c",
  boundary: "#b29d73",
  label: "#4a3e30",
  labelHalo: "#f3ead6",
  waterLabel: "#2c4d73"
};

/** Kanji place names fit the Edo theme, so Chinese and Japanese players see Japanese names; English players see romanised ones. */
function nameField(locale: Locale) {
  return locale === "en"
    ? ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]]
    : ["coalesce", ["get", "name:ja"], ["get", "name:nonlatin"], ["get", "name"]];
}

/** Switch every label layer to the player's language. */
export function applyLabelLanguage(map: MapLibreMap, locale: Locale) {
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type === "symbol" && !HIDDEN_LAYERS.includes(layer.id)) map.setLayoutProperty(layer.id, "text-field", nameField(locale));
  }
}

const HIDDEN_LAYERS = [
  "highway-name-path",
  "highway-name-minor",
  "highway-shield-non-us",
  "highway-shield-us-interstate",
  "road_shield_us",
  "label_country_1",
  "label_country_2",
  "label_country_3"
];

/** Recolour the OpenFreeMap Positron style into a washi-and-indigo print palette. */
export function applyUkiyoeStyle(map: MapLibreMap, locale: Locale) {
  const style = map.getStyle();
  for (const layer of style.layers ?? []) {
    const id = layer.id;
    const set = (property: string, value: unknown) => {
      try {
        map.setPaintProperty(id, property, value);
      } catch {
        /* property not valid for this layer */
      }
    };

    if (HIDDEN_LAYERS.includes(id)) {
      map.setLayoutProperty(id, "visibility", "none");
      continue;
    }

    if (layer.type === "raster") {
      map.setLayoutProperty(id, "visibility", "none");
    } else if (id === "background") {
      set("background-color", PALETTE.paper);
    } else if (id === "water") {
      set("fill-color", PALETTE.water);
    } else if (id === "waterway") {
      set("line-color", PALETTE.waterLine);
    } else if (id === "park") {
      set("fill-color", PALETTE.park);
    } else if (id === "landcover_wood") {
      set("fill-color", PALETTE.wood);
    } else if (id === "landuse_residential") {
      set("fill-color", PALETTE.paperDeep);
    } else if (id === "building") {
      set("fill-color", PALETTE.building);
      set("fill-outline-color", PALETTE.buildingEdge);
    } else if (id.startsWith("road_") || id === "road_area_pier") {
      set("fill-color", PALETTE.paper);
      set("line-color", PALETTE.paper);
    } else if (id.includes("motorway") && id.includes("casing")) {
      set("line-color", PALETTE.motorwayCasing);
    } else if (id.includes("motorway") && (id.includes("inner") || id.includes("subtle"))) {
      set("line-color", PALETTE.motorway);
    } else if (id.includes("casing")) {
      set("line-color", PALETTE.roadCasing);
    } else if (id === "highway_major_inner" || id === "highway_major_subtle") {
      set("line-color", PALETTE.roadMajor);
    } else if (id === "highway_minor" || id === "highway_path") {
      set("line-color", PALETTE.roadMinor);
    } else if (id.startsWith("railway")) {
      set("line-color", id.endsWith("dashline") ? PALETTE.paper : PALETTE.rail);
    } else if (id.startsWith("boundary")) {
      set("line-color", PALETTE.boundary);
    } else if (id.startsWith("aeroway")) {
      set("fill-color", PALETTE.paperDeep);
      set("line-color", PALETTE.paperDeep);
    }

    if (layer.type === "symbol") {
      map.setLayoutProperty(id, "text-field", nameField(locale));
      const isWater = id.startsWith("water");
      set("text-color", isWater ? PALETTE.waterLabel : PALETTE.label);
      set("text-halo-color", PALETTE.labelHalo);
      set("text-halo-width", 1.4);
      set("text-halo-blur", 0.4);
    }
  }
}
