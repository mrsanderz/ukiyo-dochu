import { seriesCollection } from "@/lib/data";
import type { ProgressState } from "@/lib/types";

/**
 * Save codes: the player's progress as a short text they can copy to another device.
 *
 * Layout (version 1), then base64url with the prefix "UD1-":
 *   version byte
 *   for each series in `seriesCollection` order:
 *     spot count (u16), story count (u16)
 *     collected bits, photographed bits (one bit per spot, in `series.spots` order)
 *     read bits (one bit per story, in `series.stories` order)
 *   Fletcher-16 checksum (u16) of everything before it
 *
 * Bits are matched to spots and stories by position, so new spots, stories and series
 * must be appended at the end of their lists for old codes to keep working.
 */

const PREFIX = "UD1-";
const VERSION = 1;

export type SaveData = { progress: ProgressState; readStoryIds: Set<string> };

function packBits(flags: boolean[]) {
  const bytes = new Uint8Array(Math.ceil(flags.length / 8));
  flags.forEach((on, index) => {
    if (on) bytes[index >> 3] |= 1 << (index & 7);
  });
  return [...bytes];
}

function readBit(bytes: Uint8Array, offset: number, index: number) {
  return (bytes[offset + (index >> 3)] & (1 << (index & 7))) !== 0;
}

function fletcher16(bytes: ArrayLike<number>, length: number) {
  let a = 0;
  let b = 0;
  for (let index = 0; index < length; index += 1) {
    a = (a + bytes[index]) % 255;
    b = (b + a) % 255;
  }
  return (b << 8) | a;
}

function toBase64Url(bytes: number[]) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string) {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function encodeSaveCode(progress: ProgressState, readStoryIds: Set<string>) {
  const bytes: number[] = [VERSION];
  for (const series of seriesCollection) {
    const entries = progress[series.id] ?? {};
    const stories = series.stories ?? [];
    bytes.push(series.spots.length >> 8, series.spots.length & 255, stories.length >> 8, stories.length & 255);
    bytes.push(...packBits(series.spots.map((spot) => Boolean(entries[spot.id]?.collected))));
    bytes.push(...packBits(series.spots.map((spot) => Boolean(entries[spot.id]?.photographed))));
    bytes.push(...packBits(stories.map((story) => readStoryIds.has(story.id))));
  }
  const sum = fletcher16(bytes, bytes.length);
  bytes.push(sum >> 8, sum & 255);
  return PREFIX + toBase64Url(bytes);
}

/** The progress in a save code, or null if the code is damaged or not a save code. */
export function decodeSaveCode(code: string): SaveData | null {
  const compact = code.replace(/\s+/g, "");
  if (!compact.toUpperCase().startsWith(PREFIX)) return null;
  let bytes: Uint8Array;
  try {
    bytes = fromBase64Url(compact.slice(PREFIX.length));
  } catch {
    return null;
  }
  if (bytes.length < 3 || bytes[0] !== VERSION) return null;
  const body = bytes.length - 2;
  if (fletcher16(bytes, body) !== ((bytes[body] << 8) | bytes[body + 1])) return null;

  const progress: ProgressState = {};
  const readStoryIds = new Set<string>();
  let offset = 1;
  for (const series of seriesCollection) {
    if (offset >= body) break; // A code made before this series existed.
    if (offset + 4 > body) return null;
    const spotCount = (bytes[offset] << 8) | bytes[offset + 1];
    const storyCount = (bytes[offset + 2] << 8) | bytes[offset + 3];
    offset += 4;
    const spotBytes = Math.ceil(spotCount / 8);
    const storyBytes = Math.ceil(storyCount / 8);
    if (offset + spotBytes * 2 + storyBytes > body) return null;

    const entries: ProgressState[string] = {};
    series.spots.slice(0, spotCount).forEach((spot, index) => {
      const collected = readBit(bytes, offset, index);
      const photographed = readBit(bytes, offset + spotBytes, index);
      if (collected || photographed) entries[spot.id] = { collected: collected || photographed, photographed };
    });
    (series.stories ?? []).slice(0, storyCount).forEach((story, index) => {
      if (readBit(bytes, offset + spotBytes * 2, index)) readStoryIds.add(story.id);
    });
    progress[series.id] = entries;
    offset += spotBytes * 2 + storyBytes;
  }
  return { progress, readStoryIds };
}

/** Everything in either save: loading a code never removes progress. */
export function mergeProgress(current: ProgressState, incoming: ProgressState): ProgressState {
  const next: ProgressState = { ...current };
  for (const [seriesId, entries] of Object.entries(incoming)) {
    const merged = { ...(next[seriesId] ?? {}) };
    for (const [spotId, entry] of Object.entries(entries)) {
      const existing = merged[spotId];
      merged[spotId] = {
        ...existing,
        collected: Boolean(existing?.collected || entry.collected),
        photographed: Boolean(existing?.photographed || entry.photographed)
      };
    }
    next[seriesId] = merged;
  }
  return next;
}
