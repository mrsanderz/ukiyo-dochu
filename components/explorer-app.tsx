"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { artworkRegistryBySpotId } from "@/lib/artwork-registry";
import { franchises, seriesCollection } from "@/lib/data";
import type { ProgressEntry, ProgressState, Spot, Story } from "@/lib/types";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useI18n } from "@/lib/i18n/context";
import type { MessageKey } from "@/lib/i18n/messages";
import { localizeFranchises, localizeSeries } from "@/lib/i18n/localize";
import { haversineMeters } from "@/lib/utils";
import { extensionOf, shrinkPhoto } from "@/lib/photo";
import { decodeSaveCode, encodeSaveCode, mergeProgress } from "@/lib/save-code";
import {
  formatDistance,
  getMetSearchUrl,
  getSeries,
  getSpotState,
  loadProgress,
  normalizeSpotId,
  POINTS_COLLECT,
  POINTS_VIEW,
  POINTS_PHOTO,
  routeCompletion,
  saveProgress,
  type UserPosition
} from "@/lib/game";
import { GameMap, type MapSpot } from "@/components/game/game-map";
import { TopHud, type PanelId } from "@/components/game/top-hud";
import { SpotSheet } from "@/components/game/spot-sheet";
import { CollectionBook, SettingsPanel } from "@/components/game/panels";
import { StoriesPanel, StoryReader, storyKicker } from "@/components/game/stories";
import { isStoryUnlocked, loadReadStories, newlyUnlockedStories, saveReadStories, spotStories, tierDone } from "@/lib/stories";
import { CelebrationOverlay, SplashScreen, Toast, type Celebration } from "@/components/game/overlays";
import { ArtViewer } from "@/components/game/art-viewer";
import { IconExpand, IconLocate } from "@/components/game/icons";

const TOKYO_STATION: UserPosition = { lat: 35.6812, lng: 139.7671 };

function artworkImage(spotId: string) {
  const record = artworkRegistryBySpotId[spotId];
  return record?.imageUrl ?? record?.thumbnailUrl ?? null;
}

type AuthStatus = { key: MessageKey; vars?: Record<string, string> };

/** Beyond this distance from every spot the player is not in Tokyo, and the game says so instead of flying away. */
const FAR_FROM_SPOTS_M = 30_000;

export function ExplorerApp() {
  const { t, locale } = useI18n();
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [selectedSeriesId, setSelectedSeriesId] = useState(seriesCollection[0].id);
  const [selectedSpotId, setSelectedSpotId] = useState(seriesCollection[0].spots[0]?.id ?? "");
  const [progress, setProgress] = useState<ProgressState>({});
  const [userPosition, setUserPosition] = useState<UserPosition | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({ key: "auth.local" });
  const [isUploading, setIsUploading] = useState(false);
  const [recenterToken, setRecenterToken] = useState(0);
  const [focusPlayerToken, setFocusPlayerToken] = useState(0);
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [readStoryIds, setReadStoryIds] = useState<Set<string>>(new Set());
  const [readingStoryId, setReadingStoryId] = useState<string | null>(null);
  const [viewingSpotId, setViewingSpotId] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const pendingNearestRef = useRef(false);
  // A spot the player tried to collect before the first location fix; collected once the fix arrives.
  const pendingCollectRef = useRef<string | null>(null);

  const notify = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    setProgress(loadProgress());
    setReadStoryIds(loadReadStories());
  }, []);

  useEffect(() => () => {
    if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
  }, []);

  // ----- Supabase auth & cloud progress -----
  useEffect(() => {
    if (!supabase) return;
    setAuthStatus({ key: "auth.signedOut" });
    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      const next = data.session?.user ?? null;
      if (mounted) setAuthUser((previous) => (previous?.id === next?.id ? previous : next));
    });
    // Token refreshes hand over a new user object; keep the old one so cloud sync runs once per sign-in.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      setAuthUser((previous) => (previous?.id === next?.id ? previous : next));
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !authUser) return;
    void (async () => {
      const { error: profileError } = await supabase.from("profiles").upsert({ id: authUser.id, display_name: authUser.email ?? null });
      if (profileError) console.error(profileError);

      const { data: collections, error: collectionsError } = await supabase.from("collections").select("spot_id,distance_m").eq("user_id", authUser.id);
      const { data: photos } = await supabase.from("photo_submissions").select("spot_id").eq("user_id", authUser.id);
      if (collectionsError) {
        console.error(collectionsError);
        notify(t("toast.syncFailed", { error: collectionsError.message }));
        return;
      }

      // Start from what this device already has, so nothing collected while signed out is lost.
      const local = loadProgress();
      const next: ProgressState = {};
      for (const item of seriesCollection) next[item.id] = { ...(local[item.id] ?? {}) };
      const seriesOf = (spotId: string) => seriesCollection.find((item) => item.spots.some((spot) => spot.id === spotId));
      const inCloud = new Set<string>();
      collections?.forEach((row) => {
        const spotId = normalizeSpotId(row.spot_id);
        inCloud.add(spotId);
        const owner = seriesOf(spotId);
        if (!owner) return;
        const existing = next[owner.id][spotId];
        next[owner.id][spotId] = {
          ...existing,
          collected: true,
          photographed: existing?.photographed ?? false,
          lastDistanceM: existing?.lastDistanceM ?? row.distance_m ?? undefined
        };
      });
      photos?.forEach((row) => {
        const spotId = normalizeSpotId(row.spot_id);
        const owner = seriesOf(spotId);
        if (owner) next[owner.id][spotId] = { ...(next[owner.id][spotId] ?? {}), collected: true, photographed: true };
      });

      // Upload spots collected on this device that the cloud does not have yet.
      const localOnly = Object.values(next)
        .flatMap((entries) => Object.entries(entries))
        .filter(([spotId, entry]) => entry.collected && !inCloud.has(spotId))
        .map(([spotId, entry]) => ({ user_id: authUser.id, spot_id: spotId, distance_m: entry.lastDistanceM ?? null, method: "device" }));
      if (localOnly.length > 0) {
        const { error } = await supabase.from("collections").upsert(localOnly, { onConflict: "user_id,spot_id" });
        if (error) {
          console.error(error);
          notify(t("toast.syncFailed", { error: error.message }));
        }
      }

      setProgress(next);
      saveProgress(next);
      const email = authUser.email ?? "";
      setAuthStatus(localOnly.length > 0 ? { key: "auth.merged", vars: { email, count: String(localOnly.length) } } : { key: "auth.signedIn", vars: { email } });
    })();
  }, [supabase, authUser]);

  // ----- Derived game state -----
  const series = useMemo(() => localizeSeries(getSeries(selectedSeriesId), locale, t), [selectedSeriesId, locale, t]);
  const seriesProgress = useMemo(() => progress[selectedSeriesId] ?? {}, [progress, selectedSeriesId]);
  const spotIndex = Math.max(0, series.spots.findIndex((spot) => spot.id === selectedSpotId));
  const selectedSpot = series.spots[spotIndex];

  const distanceTo = useCallback(
    (spot: Spot) => (userPosition ? haversineMeters(userPosition.lat, userPosition.lng, spot.lat, spot.lng) : null),
    [userPosition]
  );

  const mapSpots = useMemo<MapSpot[]>(
    () =>
      series.spots.map((spot) => ({
        spot,
        state: getSpotState(seriesProgress[spot.id], distanceTo(spot), spot.radiusM),
        thumbnailUrl: artworkRegistryBySpotId[spot.id]?.thumbnailUrl ?? null
      })),
    [series, seriesProgress, distanceTo]
  );

  const stats = useMemo(() => {
    const collected = series.spots.filter((spot) => seriesProgress[spot.id]?.collected).length;
    const photographed = series.spots.filter((spot) => seriesProgress[spot.id]?.photographed).length;
    const unreadStories = (series.stories ?? []).filter(
      (story) => isStoryUnlocked(story, { progress: seriesProgress, badges: series.routeBadges }) && !readStoryIds.has(story.id)
    ).length;
    const viewed = series.spots.filter((spot) => tierDone(seriesProgress[spot.id], "view")).length;
    return { viewed, collected, photographed, unreadStories, score: viewed * POINTS_VIEW + collected * POINTS_COLLECT + photographed * POINTS_PHOTO };
  }, [series, seriesProgress, readStoryIds]);

  const saveCode = useMemo(() => encodeSaveCode(progress, readStoryIds), [progress, readStoryIds]);

  const selectedDistance = selectedSpot ? distanceTo(selectedSpot) : null;
  const selectedState = selectedSpot ? getSpotState(seriesProgress[selectedSpot.id], selectedDistance, selectedSpot.radiusM) : "locked";
  const selectedArtwork = selectedSpot ? artworkRegistryBySpotId[selectedSpot.id] : undefined;

  // The first fix after the player taps "locate" jumps to the nearest spot not yet collected.
  useEffect(() => {
    if (!userPosition || !pendingNearestRef.current) return;
    pendingNearestRef.current = false;
    const candidates = series.spots.filter((spot) => !seriesProgress[spot.id]?.collected);
    const pool = candidates.length > 0 ? candidates : series.spots;
    const nearest = pool.reduce((best, spot) => ((distanceTo(spot) ?? Infinity) < (distanceTo(best) ?? Infinity) ? spot : best));
    const meters = distanceTo(nearest);
    if (meters === null) return;
    if (meters > FAR_FROM_SPOTS_M) {
      // Far from Tokyo: flying to a spot hundreds of km away only confuses. Show the spots and explain.
      setRecenterToken((value) => value + 1);
      notify(t("toast.farAway", { title: nearest.title, distance: formatDistance(meters) }));
      return;
    }
    setSelectedSpotId(nearest.id);
    notify(t("toast.nearest", { title: nearest.title, distance: formatDistance(meters) }));
  }, [userPosition, series, seriesProgress, distanceTo, notify, t]);

  // A collect tapped before the first fix finishes once the fix arrives.
  useEffect(() => {
    if (!userPosition || !pendingCollectRef.current) return;
    const spot = series.spots.find((entry) => entry.id === pendingCollectRef.current);
    pendingCollectRef.current = null;
    if (spot) void collect(spot);
    // Runs on the new position only; collect reads the latest state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPosition]);

  // The phone's back button closes the topmost layer instead of leaving the game.
  const closeTopLayer = () => {
    if (readingStoryId) setReadingStoryId(null);
    else if (celebration) setCelebration(null);
    else if (viewingSpotId) setViewingSpotId(null);
    else if (panel) setPanel(null);
    else if (sheetExpanded) setSheetExpanded(false);
  };
  const closeTopLayerRef = useRef(closeTopLayer);
  closeTopLayerRef.current = closeTopLayer;
  const layerKey = [readingStoryId && "story", celebration && "celebration", viewingSpotId && "viewer", panel, sheetExpanded && "sheet"].filter(Boolean).join("|");
  const historyArmedRef = useRef(false);
  const ignorePopRef = useRef(false);
  useEffect(() => {
    if (layerKey && !historyArmedRef.current) {
      window.history.pushState({ ukiyoLayer: true }, "");
      historyArmedRef.current = true;
    } else if (!layerKey && historyArmedRef.current) {
      // Closed from the UI: drop the entry we added so back still leaves the page later.
      historyArmedRef.current = false;
      ignorePopRef.current = true;
      window.history.back();
    }
  }, [layerKey]);
  useEffect(() => {
    const onPop = () => {
      if (ignorePopRef.current) {
        ignorePopRef.current = false;
        // A layer opened while that back was in flight: give it an entry again.
        if (historyArmedRef.current) window.history.pushState({ ukiyoLayer: true }, "");
        return;
      }
      if (!historyArmedRef.current) return;
      historyArmedRef.current = false;
      closeTopLayerRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // ----- Actions -----
  function writeProgress(spotId: string, patch: Partial<ProgressEntry>) {
    const current = seriesProgress[spotId] ?? { collected: false, photographed: false };
    const nextSeries = { ...seriesProgress, [spotId]: { ...current, ...patch } };
    const next: ProgressState = { ...progress, [selectedSeriesId]: nextSeries };
    setProgress(next);
    saveProgress(next);
    // A badge newly completed by this change, and any stories it unlocks.
    const badge = series.routeBadges.find(
      (item) => item.requiredSpotIds.includes(spotId) && routeCompletion(item, nextSeries).done && !routeCompletion(item, seriesProgress).done
    );
    const stories = newlyUnlockedStories(series.stories ?? [], series.routeBadges, seriesProgress, nextSeries);
    return { badge, stories };
  }

  function importSave(code: string) {
    const data = decodeSaveCode(code);
    if (!data) {
      notify(t("save.invalid"));
      return;
    }
    const nextProgress = mergeProgress(progress, data.progress);
    const nextRead = new Set([...readStoryIds, ...data.readStoryIds]);
    setProgress(nextProgress);
    saveProgress(nextProgress);
    setReadStoryIds(nextRead);
    saveReadStories(nextRead);
    const collected = Object.values(nextProgress[selectedSeriesId] ?? {}).filter((entry) => entry.collected).length;
    notify(t("save.loaded", { n: String(collected) }));
  }

  function openStory(story: Story) {
    setReadingStoryId(story.id);
    if (!readStoryIds.has(story.id)) {
      const next = new Set(readStoryIds).add(story.id);
      setReadStoryIds(next);
      saveReadStories(next);
    }
  }

  async function syncCollection(spot: Spot, distanceM: number | null) {
    if (!supabase || !authUser) return;
    const { error } = await supabase.from("collections").upsert(
      {
        user_id: authUser.id,
        spot_id: spot.id,
        collected_lat: userPosition?.lat ?? null,
        collected_lng: userPosition?.lng ?? null,
        distance_m: distanceM === null ? null : Math.round(distanceM),
        method: userPosition ? "gps" : "manual"
      },
      { onConflict: "user_id,spot_id" }
    );
    if (error) {
      console.error(error);
      notify(t("toast.syncFailed", { error: error.message }));
    }
  }

  /** The 観 stage: finishing the viewing guide, from anywhere. */
  function completeView(spot: Spot) {
    setViewingSpotId(null);
    if (tierDone(seriesProgress[spot.id], "view")) return;
    const { badge, stories } = writeProgress(spot.id, { viewed: true });
    setCelebration({ spot, thumbnailUrl: artworkImage(spot.id), points: POINTS_VIEW, kind: "view", badge, stories });
  }

  async function collect(spot: Spot) {
    const distance = distanceTo(spot);
    if (distance === null) {
      // Collecting needs a location: ask for one, then come back here.
      if (!navigator.geolocation) {
        notify(t("toast.noGeo"));
        return;
      }
      pendingCollectRef.current = spot.id;
      notify(t("toast.checkingLocation"));
      startWatching(false);
      return;
    }
    if (distance > spot.radiusM) {
      setShakeKey((value) => value + 1);
      notify(
        distance > FAR_FROM_SPOTS_M
          ? t("toast.tooFarAway", { distance: formatDistance(distance) })
          : t("toast.tooFar", { distance: formatDistance(distance - spot.radiusM) })
      );
      return;
    }
    const wasViewed = tierDone(seriesProgress[spot.id], "view");
    const { badge, stories } = writeProgress(spot.id, { viewed: true, collected: true, lastDistanceM: Math.round(distance) });
    const points = POINTS_COLLECT + (wasViewed ? 0 : POINTS_VIEW);
    setCelebration({ spot, thumbnailUrl: artworkImage(spot.id), points, kind: "collect", badge, stories });
    await syncCollection(spot, distance);
  }

  async function submitPhoto(file: File, spot: Spot) {
    const wasCollected = Boolean(seriesProgress[spot.id]?.collected);
    const distance = distanceTo(spot);
    if (!wasCollected && (distance === null || distance > spot.radiusM)) {
      // A photo collects the spot too, so it needs the same visit.
      notify(t("toast.photoLocked"));
      return;
    }
    const finish = () => {
      const { badge, stories } = writeProgress(spot.id, { viewed: true, collected: true, photographed: true });
      setCelebration({
        spot,
        thumbnailUrl: artworkImage(spot.id),
        points: POINTS_PHOTO + (wasCollected ? 0 : POINTS_COLLECT) + (tierDone(seriesProgress[spot.id], "view") ? 0 : POINTS_VIEW),
        kind: "photo",
        badge,
        stories,
        photo: file
      });
    };

    if (!supabase || !authUser) {
      finish();
      notify(t("toast.localPhoto"));
      return;
    }

    setIsUploading(true);
    const photo = await shrinkPhoto(file);
    const path = `${authUser.id}/${spot.id}/${Date.now()}.${photo.type === "image/jpeg" ? "jpg" : extensionOf(file)}`;
    const { error: uploadError } = await supabase.storage
      .from("spot-photos")
      .upload(path, photo, { cacheControl: "3600", upsert: false, contentType: photo.type || undefined });
    if (uploadError) {
      notify(t("toast.uploadFailed", { error: uploadError.message }));
      setIsUploading(false);
      return;
    }
    const { error: insertError } = await supabase.from("photo_submissions").insert({
      user_id: authUser.id,
      spot_id: spot.id,
      image_path: path,
      captured_at: new Date().toISOString(),
      lat: userPosition?.lat ?? null,
      lng: userPosition?.lng ?? null
    });
    setIsUploading(false);
    if (insertError) {
      notify(t("toast.recordFailed", { error: insertError.message }));
      return;
    }
    finish();
    await syncCollection(spot, distanceTo(spot));
  }

  function locate() {
    if (!navigator.geolocation) {
      notify(t("toast.noGeo"));
      return;
    }
    if (watchIdRef.current !== null) {
      // Already tracking: show the player where they are.
      if (userPosition) setFocusPlayerToken((value) => value + 1);
      else notify(t("toast.checkingLocation"));
      return;
    }
    startWatching(true);
  }

  function stopWatching() {
    if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    watchIdRef.current = null;
    pendingNearestRef.current = false;
    pendingCollectRef.current = null;
  }

  function startWatching(jumpToNearest: boolean) {
    if (jumpToNearest) pendingNearestRef.current = true;
    if (watchIdRef.current !== null) return;
    setIsLocating(true);
    let hasFix = false;
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        hasFix = true;
        setIsLocating(false);
        setUserPosition({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      (error) => {
        setIsLocating(false);
        if (error.code === 1) {
          // PERMISSION_DENIED
          stopWatching();
          notify(t("toast.geoDenied"));
          return;
        }
        // Weak signal (under tracks, between buildings). Once tracking, keep watching: the next fix updates the dot.
        if (hasFix) return;
        stopWatching();
        notify(t("toast.geoWeak"));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }

  function selectSpot(spotId: string) {
    setSelectedSpotId(spotId);
    setPanel(null);
  }

  function stepSpot(delta: number) {
    const next = (spotIndex + delta + series.spots.length) % series.spots.length;
    setSelectedSpotId(series.spots[next].id);
  }

  const selectedStories = selectedSpot ? spotStories(series.stories ?? [], selectedSpot.id) : [];
  const viewingSpot = viewingSpotId ? series.spots.find((spot) => spot.id === viewingSpotId) : undefined;
  const spotsById = useMemo(() => Object.fromEntries(series.spots.map((spot) => [spot.id, spot])), [series]);
  const readingStory = readingStoryId ? series.stories?.find((story) => story.id === readingStoryId) : undefined;
  const readingSpot = readingStory?.imageSpotId ? spotsById[readingStory.imageSpotId] : undefined;

  const heroUrl = artworkRegistryBySpotId[series.spots[0]?.id]?.thumbnailUrl ?? null;

  return (
    <main className="game">
      <GameMap
        spots={mapSpots}
        selectedSpotId={selectedSpot?.id}
        userPosition={userPosition}
        onSelect={setSelectedSpotId}
        recenterToken={recenterToken}
        focusPlayerToken={focusPlayerToken}
      />
      <div className="map-wash" aria-hidden="true" />

      <TopHud
        seriesTitle={series.title}
        collected={stats.collected}
        total={series.spots.length}
        score={stats.score}
        unreadStories={stats.unreadStories}
        onOpen={setPanel}
      />

      <div className="map-fabs">
        <button
          type="button"
          className={`fab${userPosition ? " is-active" : ""}${isLocating ? " is-busy" : ""}`}
          onClick={locate}
          aria-label={t("fab.locate")}
        >
          <IconLocate />
        </button>
        <button type="button" className="fab" onClick={() => setRecenterToken((value) => value + 1)} aria-label={t("fab.fit")}>
          <IconExpand />
        </button>
      </div>

      {selectedSpot ? (
        <SpotSheet
          spot={selectedSpot}
          index={spotIndex}
          total={series.spots.length}
          state={selectedState}
          distanceM={selectedDistance}
          hasPosition={userPosition !== null}
          thumbnailUrl={selectedArtwork?.imageUrl ?? selectedArtwork?.thumbnailUrl ?? null}
          officialUrl={selectedArtwork?.officialPageUrl ?? getMetSearchUrl(selectedSpot)}
          expanded={sheetExpanded}
          onExpandedChange={setSheetExpanded}
          onPrev={() => stepSpot(-1)}
          onNext={() => stepSpot(1)}
          onCollect={() => void collect(selectedSpot)}
          onPhoto={(file) => void submitPhoto(file, selectedSpot)}
          isUploading={isUploading}
          shakeKey={shakeKey}
          viewed={tierDone(seriesProgress[selectedSpot.id], "view")}
          onView={() => setViewingSpotId(selectedSpot.id)}
          stories={selectedStories}
          readIds={readStoryIds}
          onReadStory={openStory}
        />
      ) : null}

      {panel === "book" ? (
        <CollectionBook
          series={series}
          progress={seriesProgress}
          registry={artworkRegistryBySpotId}
          selectedSpotId={selectedSpot?.id}
          onPick={selectSpot}
          onClose={() => setPanel(null)}
        />
      ) : null}
      {panel === "stories" ? (
        <StoriesPanel
          series={series}
          progress={seriesProgress}
          registry={artworkRegistryBySpotId}
          readIds={readStoryIds}
          onOpen={openStory}
          onClose={() => setPanel(null)}
        />
      ) : null}
      {panel === "settings" ? (
        <SettingsPanel
          franchises={localizeFranchises(franchises, locale)}
          enabledSeriesIds={seriesCollection.map((item) => item.id)}
          selectedSeriesId={selectedSeriesId}
          onSeriesChange={(seriesId) => {
            setSelectedSeriesId(seriesId);
            setSelectedSpotId(getSeries(seriesId).spots[0]?.id ?? "");
            setPanel(null);
          }}
          hasSupabase={supabase !== null}
          authUser={authUser}
          authMessage={t(authStatus.key, authStatus.vars)}
          onSignIn={async () => {
            if (!supabase) return;
            const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
            if (error) setAuthStatus({ key: "auth.failed", vars: { error: error.message } });
          }}
          saveCode={saveCode}
          onImportSave={importSave}
          onNotify={notify}
          onSignOut={async () => {
            await supabase?.auth.signOut();
            setAuthUser(null);
            setAuthStatus({ key: "auth.signedOutDone" });
          }}
          onDemoLocation={() => {
            stopWatching();
            setIsLocating(false);
            pendingNearestRef.current = true;
            setUserPosition(TOKYO_STATION);
            setPanel(null);
          }}
          onResetProgress={() => {
            const next = { ...progress, [selectedSeriesId]: {} };
            setProgress(next);
            saveProgress(next);
            notify(t("toast.reset"));
          }}
          onShowIntro={() => {
            setPanel(null);
            setShowSplash(true);
          }}
          onClose={() => setPanel(null)}
        />
      ) : null}

      {viewingSpot ? (
        <ArtViewer
          spot={viewingSpot}
          imageUrl={artworkImage(viewingSpot.id)}
          viewed={tierDone(seriesProgress[viewingSpot.id], "view")}
          onComplete={() => completeView(viewingSpot)}
          onClose={() => setViewingSpotId(null)}
        />
      ) : null}
      {celebration ? (
        <CelebrationOverlay
          celebration={celebration}
          onClose={() => setCelebration(null)}
          onReadStory={(story) => {
            setCelebration(null);
            openStory(story);
          }}
        />
      ) : null}
      {readingStory ? (
        <StoryReader
          story={readingStory}
          spot={readingSpot}
          imageUrl={readingSpot ? artworkImage(readingSpot.id) : null}
          kicker={storyKicker(readingStory, spotsById, t)}
          onClose={() => setReadingStoryId(null)}
        />
      ) : null}
      {showSplash ? (
        <SplashScreen heroUrl={heroUrl} collected={stats.collected} total={series.spots.length} onStart={() => setShowSplash(false)} />
      ) : null}
      {toast ? <Toast key={toast.id} message={toast.text} onDone={clearToast} /> : null}
    </main>
  );
}
