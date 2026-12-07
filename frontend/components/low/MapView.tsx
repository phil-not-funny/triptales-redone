"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type * as MapLibre from "maplibre-gl";
import { useLocale, useTranslations } from "next-intl";
import { Expand } from "lucide-react";
import { MAP_STYLE_URL } from "@/lib/config";
import { MapGroup } from "@/lib/trip";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

type Position = [lng: number, lat: number];

type MapEntry = { group: MapGroup; name: string };

export type MapFocus = MapEntry & { positions: Position[] };

interface MapViewProps {
  groups: MapGroup[];
  fit?: string;
  focus?: MapFocus | null;
  partial?: boolean;
  onShowAll?: () => void;
  onClick?: (position: { lat: number; lng: number }) => void;
  className?: string;
}

type MapItem = MapEntry & { position: Position; isStart: boolean };

type LoadedMap = { lib: typeof MapLibre; map: MapLibre.Map };

const DEFAULT_VIEW = { center: [10, 48] as Position, zoom: 3 };
const FIT_ZOOM = 14;
const FOCUS_ZOOM = 16;
const MOVE_DURATION_MS = 1000;
const MERGE_DISTANCE_PX = 30;
const PIN_HEIGHT_PX = 42;
const POPUP_MARGIN_PX = 10;
const MAX_SHARED_DAYS = 4;

const toItems = (groups: MapGroup[]): MapItem[] =>
  groups.flatMap((group) => [
    ...group.places.map(({ name, lng, lat }) => ({
      group,
      name,
      position: [lng, lat] as Position,
      isStart: false,
    })),
    ...group.routes.map(({ name, segments }) => ({
      group,
      name,
      position: segments[0][0],
      isStart: true,
    })),
  ]);

const toPositions = (groups: MapGroup[]): Position[] =>
  groups.flatMap((group) => [
    ...group.places.map(({ lng, lat }): Position => [lng, lat]),
    ...group.routes.flatMap((route) => route.segments.flat()),
  ]);

function createElement(tag: string, className: string, text?: string) {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  return element;
}

function createBadge(group: MapGroup, className: string) {
  const badge = createElement(
    "span",
    `flex shrink-0 items-center justify-center rounded-full font-bold text-white ${className}`,
    group.label ?? "•",
  );
  badge.style.backgroundColor = group.color;
  return badge;
}

function createPin(items: MapItem[]): HTMLElement {
  const pin = createElement(
    "button",
    "cursor-pointer drop-shadow-md hover:z-10",
  ) as HTMLButtonElement;
  pin.type = "button";
  pin.setAttribute(
    "aria-label",
    items.map(({ group, name }) => `${group.title} – ${name}`).join(", "),
  );

  const days = [...new Set(items.map((item) => item.group))];
  if (days.length === 1) {
    pin.classList.add("pb-1.5");
    const drop = createBadge(
      days[0],
      "size-8 rotate-45 rounded-br-none border-2 border-white text-sm",
    );
    const label = createElement("span", "-rotate-45", days[0].label ?? "•");
    drop.replaceChildren(label);
    pin.append(drop);
    return pin;
  }

  pin.classList.add("flex", "flex-col", "items-center", "pb-1");
  const bubble = createElement(
    "span",
    "relative z-10 flex -space-x-1.5 rounded-full bg-white p-1",
  );
  const shown =
    days.length > MAX_SHARED_DAYS ? days.slice(0, MAX_SHARED_DAYS - 1) : days;
  bubble.append(
    ...shown.map((day) =>
      createBadge(day, "size-7 border-2 border-white text-xs"),
    ),
  );
  if (shown.length < days.length)
    bubble.append(
      createElement(
        "span",
        "flex size-7 items-center justify-center rounded-full border-2 border-white bg-neutral-200 text-xs font-bold text-neutral-800",
        `+${days.length - shown.length}`,
      ),
    );
  pin.append(
    bubble,
    createElement("span", "-mt-2 size-3 rotate-45 rounded-xs bg-white"),
  );
  return pin;
}

function createPopup<T extends MapEntry>(
  lib: typeof MapLibre,
  entries: T[],
  onChoose?: (entry: T) => void,
) {
  const list = createElement("div", "flex max-h-44 flex-col overflow-y-auto");
  for (const entry of entries) {
    const row = createElement(
      onChoose ? "button" : "div",
      cn(
        "flex items-center gap-2 rounded-md px-2 py-1.5 text-left",
        onChoose && "cursor-pointer hover:bg-neutral-100",
      ),
    );
    const text = createElement("span", "flex min-w-0 flex-col");
    text.append(
      createElement("span", "text-sm font-semibold", entry.name),
      createElement("span", "text-xs text-neutral-600", entry.group.title),
    );
    row.append(createBadge(entry.group, "size-6 text-xs"), text);
    if (onChoose) row.addEventListener("click", () => onChoose(entry));
    list.append(row);
  }
  return new lib.Popup({
    offset: PIN_HEIGHT_PX,
    closeButton: false,
    anchor: "bottom",
    maxWidth: "280px",
    className:
      "font-body [&_.maplibregl-popup-content]:rounded-xl! [&_.maplibregl-popup-content]:p-1.5! [&_.maplibregl-popup-content]:shadow-lg!",
  }).setDOMContent(list);
}

function fitTo(
  { lib, map }: LoadedMap,
  positions: Position[],
  maxZoom: number,
  animate = true,
) {
  const bounds = new lib.LngLatBounds();
  positions.forEach((position) => bounds.extend(position));
  if (!bounds.isEmpty())
    map.fitBounds(bounds, {
      padding: 60,
      maxZoom,
      animate,
      duration: MOVE_DURATION_MS,
    });
}

function revealPopup(map: MapLibre.Map, popup: MapLibre.Popup) {
  const frame = map.getContainer().getBoundingClientRect();
  const box = popup.getElement().getBoundingClientRect();
  const x =
    Math.min(0, box.left - frame.left - POPUP_MARGIN_PX) +
    Math.max(0, box.right - frame.right + POPUP_MARGIN_PX);
  const y = Math.min(0, box.top - frame.top - POPUP_MARGIN_PX);
  if (x || y) map.panBy([x, y], { duration: MOVE_DURATION_MS / 3 });
}

function mergeOverlapping(map: MapLibre.Map, items: MapItem[]) {
  const merged: { x: number; y: number; items: MapItem[] }[] = [];
  for (const item of items) {
    const { x, y } = map.project(item.position);
    const near = merged.find(
      (m) => Math.hypot(m.x - x, m.y - y) < MERGE_DISTANCE_PX,
    );
    if (near) near.items.push(item);
    else merged.push({ x, y, items: [item] });
  }
  return merged.map((m) => m.items);
}

const COLORS: [layers: RegExp, color: string][] = [
  [/^background$/, "#f5f6f7"],
  [/^landuse_residential$/, "#eceff3"],
  [/^landuse_(hospital|school)$/, "#ebe9f0"],
  [/^(park|landcover_wood|landcover_grass|landuse_cemetery)$/, "#cdeed8"],
  [/^(water|waterway_(river|other|tunnel))$/, "#92d6ec"],
  [/^(road|bridge|tunnel)_.*(minor|street|link|secondary)/, "#ffffff"],
  [/^(road|bridge|tunnel)_trunk_primary/, "#d3dce8"],
  [/^(road|bridge|tunnel)_motorway/, "#a9bdd3"],
  [/^(road|bridge|tunnel)_.*_casing$/, "#c5d0dc"],
  [/^building/, "#e0e4ea"],
  [/^boundary_/, "#b3bac4"],
];

function applyColors(map: MapLibre.Map) {
  for (const { id, type } of map.getStyle().layers) {
    if (type !== "background" && type !== "fill" && type !== "line") continue;
    for (const [layers, color] of COLORS)
      if (layers.test(id)) map.setPaintProperty(id, `${type}-color`, color);
  }
  map.setPaintProperty("building", "fill-outline-color", "#d0d6de");
  map.setLayoutProperty("building-3d", "visibility", "none");
  map.setLayerZoomRange("building", 14, 24);
}

function localizeLabels(map: MapLibre.Map, locale: string) {
  for (const layer of map.getStyle().layers) {
    if (
      layer.type === "symbol" &&
      JSON.stringify(layer.layout?.["text-field"] ?? "").includes('"name')
    )
      map.setLayoutProperty(layer.id, "text-field", [
        "coalesce",
        ["get", `name:${locale}`],
        ["get", "name:latin"],
        ["get", "name"],
      ]);
  }
}

const toRouteFeatures = (groups: MapGroup[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: groups.flatMap((group) =>
    group.routes.map((route) => ({
      type: "Feature" as const,
      properties: { color: group.color, group: group.key, name: route.name },
      geometry: {
        type: "MultiLineString" as const,
        coordinates: route.segments,
      },
    })),
  ),
});

function toSpotFeatures(groups: MapGroup[]): GeoJSON.FeatureCollection {
  const spots = [
    ...toItems(groups).map(({ group, position }) => ({ group, position })),
    ...groups.flatMap((group) =>
      group.routes.map(({ segments }) => ({
        group,
        position: segments.at(-1)!.at(-1)!,
      })),
    ),
  ];
  const colors = new Map<string, Set<string>>();
  for (const { group, position } of spots) {
    const key = position.join();
    colors.set(key, (colors.get(key) ?? new Set()).add(group.color));
  }
  return {
    type: "FeatureCollection",
    features: spots.map(({ group, position }) => {
      const shared = colors.get(position.join())!.size > 1;
      return {
        type: "Feature" as const,
        properties: {
          color: shared ? "#ffffff" : group.color,
          border: shared ? "#3c4043" : "#ffffff",
        },
        geometry: { type: "Point" as const, coordinates: position },
      };
    }),
  };
}

function addTripLayers(map: MapLibre.Map) {
  map.addSource("routes", { type: "geojson", data: toRouteFeatures([]) });
  map.addSource("spots", { type: "geojson", data: toSpotFeatures([]) });
  const layout = { "line-cap": "round", "line-join": "round" } as const;
  map.addLayer({
    id: "routes-casing",
    type: "line",
    source: "routes",
    layout,
    paint: { "line-color": "#ffffff", "line-width": 8 },
  });
  map.addLayer({
    id: "routes",
    type: "line",
    source: "routes",
    layout,
    paint: { "line-color": ["get", "color"], "line-width": 5 },
  });
  map.addLayer({
    id: "spots",
    type: "circle",
    source: "spots",
    paint: {
      "circle-color": ["get", "color"],
      "circle-radius": 5,
      "circle-stroke-color": ["get", "border"],
      "circle-stroke-width": 2,
    },
  });
}

export function MapView({
  groups,
  fit,
  focus,
  partial = false,
  onShowAll,
  onClick,
  className,
}: MapViewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const openPopup = useRef<MapLibre.Popup | null>(null);
  const fitted = useRef<{
    map: MapLibre.Map;
    fit?: string;
    positions: string;
  } | null>(null);
  const keepView = useRef(false);
  const [loaded, setLoaded] = useState<LoadedMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [outOfView, setOutOfView] = useState(false);
  const locale = useLocale();
  const t = useTranslations("Map");

  useEffect(() => {
    let map: MapLibre.Map | undefined;
    let cancelled = false;

    const load = async () => {
      const lib = await import("maplibre-gl");
      if (cancelled || !container.current) return;
      lib.setWorkerUrl(
        new URL(
          "maplibre-gl/dist/maplibre-gl-worker.mjs",
          import.meta.url,
        ).toString(),
      );
      const created = new lib.Map({
        container: container.current,
        style: MAP_STYLE_URL,
        ...DEFAULT_VIEW,
        cooperativeGestures: true,
        locale: {
          "CooperativeGesturesHandler.WindowsHelpText": t("zoomHelp"),
          "CooperativeGesturesHandler.MacHelpText": t("zoomHelpMac"),
          "CooperativeGesturesHandler.MobileHelpText": t("moveHelpMobile"),
          "NavigationControl.ZoomIn": t("zoomIn"),
          "NavigationControl.ZoomOut": t("zoomOut"),
          "FullscreenControl.Enter": t("fullscreen"),
          "FullscreenControl.Exit": t("exitFullscreen"),
        },
      });
      map = created;
      created.addControl(new lib.NavigationControl({ showCompass: false }));
      created.addControl(
        new lib.FullscreenControl({ container: frame.current ?? undefined }),
      );
      let styleLoaded = false;
      created.on("style.load", () => {
        styleLoaded = true;
        applyColors(created);
        localizeLabels(created, locale);
        addTripLayers(created);
        setLoaded({ lib, map: created });
      });
      created.on("error", () => {
        if (!styleLoaded) setFailed(true);
      });
    };
    load().catch(() => setFailed(true));

    return () => {
      cancelled = true;
      map?.remove();
      setLoaded(null);
    };
  }, [locale, t]);

  useEffect(() => {
    if (!loaded) return;
    const { map } = loaded;
    const positions = toPositions(groups);
    const update = () => {
      const bounds = map.getBounds();
      setOutOfView(positions.some((position) => !bounds.contains(position)));
    };
    map.on("moveend", update);
    return () => {
      map.off("moveend", update);
    };
  }, [loaded, groups]);

  useEffect(() => {
    if (!loaded) return;
    const { map } = loaded;
    const chosen = toPositions(groups.filter((group) => group.key === fit));
    const positions = chosen.length > 0 ? chosen : toPositions(groups);
    const previous = fitted.current?.map === map ? fitted.current : null;
    const key = positions.join(";");
    fitted.current = { map, fit, positions: key };
    if (previous && previous.fit === fit) {
      if (previous.positions === key) return;
      if (keepView.current) {
        keepView.current = false;
        return;
      }
    }

    fitTo(loaded, positions, FIT_ZOOM, previous !== null);
  }, [loaded, groups, fit]);

  useEffect(() => {
    if (!loaded) return;
    const { lib, map } = loaded;
    const items = toItems(groups);
    let pins: MapLibre.Marker[] = [];

    const showPins = () => {
      pins.forEach((pin) => pin.remove());
      pins = mergeOverlapping(map, items).map((merged) => {
        const element = createPin(merged);
        const points = merged.map((item) => map.project(item.position));
        const middle = map.unproject([
          points.reduce((sum, { x }) => sum + x, 0) / points.length,
          points.reduce((sum, { y }) => sum + y, 0) / points.length,
        ]);
        element.addEventListener("click", (e) => {
          e.stopPropagation();
          const popup: MapLibre.Popup = createPopup(
            lib,
            merged,
            merged.length === 1
              ? undefined
              : ({ position }) => {
                  popup.remove();
                  map.flyTo({
                    center: position,
                    zoom: Math.max(map.getZoom() + 1, FOCUS_ZOOM),
                    duration: MOVE_DURATION_MS,
                  });
                },
          )
            .setLngLat(middle)
            .addTo(map);
          openPopup.current = popup;
          revealPopup(map, popup);
        });
        return new lib.Marker({ element, anchor: "bottom" })
          .setLngLat(middle)
          .addTo(map);
      });
    };

    map
      .getSource<MapLibre.GeoJSONSource>("routes")
      ?.setData(toRouteFeatures(groups));
    map
      .getSource<MapLibre.GeoJSONSource>("spots")
      ?.setData(toSpotFeatures(groups));
    showPins();
    map.on("zoomend", showPins);
    return () => {
      map.off("zoomend", showPins);
      pins.forEach((pin) => pin.remove());
    };
  }, [loaded, groups]);

  useEffect(() => {
    if (!loaded || !focus) return;
    const { lib, map } = loaded;
    fitTo(loaded, focus.positions, FOCUS_ZOOM);
    const popup = createPopup(lib, [focus])
      .setLngLat(focus.positions[0])
      .addTo(map);
    return () => {
      popup.remove();
    };
  }, [loaded, focus]);

  useEffect(() => {
    if (!loaded) return;
    const { lib, map } = loaded;
    const handleClick = (e: MapLibre.MapMouseEvent) => {
      if (e.originalEvent.target !== map.getCanvas()) return;
      const { lng, lat } = e.lngLat.wrap();
      if (onClick) {
        keepView.current = true;
        return onClick({ lat, lng });
      }
      const [route] = map.queryRenderedFeatures(e.point, {
        layers: ["routes-casing"],
      });
      const group = groups.find((g) => g.key === route?.properties.group);
      if (group)
        openPopup.current = createPopup(lib, [
          { group, name: String(route.properties.name) },
        ])
          .setOffset(8)
          .setLngLat(e.lngLat)
          .addTo(map);
    };
    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [loaded, groups, onClick]);

  const handleShowAll = () => {
    openPopup.current?.remove();
    onShowAll?.();
    if (loaded) fitTo(loaded, toPositions(groups), FIT_ZOOM);
  };

  if (failed)
    return <p className="text-muted-foreground text-sm">{t("unavailable")}</p>;

  return (
    <div
      ref={frame}
      className={cn(
        "border-border bg-muted relative w-full overflow-hidden rounded-lg border text-black",
        className,
      )}
    >
      <div ref={container} className="h-full w-full" />
      {loaded && (outOfView || partial) && (
        <Button
          type="button"
          size="sm"
          onClick={handleShowAll}
          className="absolute top-2.5 left-2.5 z-10 border border-neutral-200 bg-white text-neutral-900 shadow-md hover:bg-neutral-100"
        >
          <Expand /> {t("showAll")}
        </Button>
      )}
    </div>
  );
}
