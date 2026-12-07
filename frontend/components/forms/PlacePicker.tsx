"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import PlaceService, { FoundPlace } from "@/lib/services/placeService";
import { Place } from "@/types/ModelTypes";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { MapFocus, MapView } from "../low/MapView";
import { TripMap } from "../low/TripMap";
import { MapGroup } from "@/lib/trip";

const MAX_PLACES = 50;
const MAX_NAME_LENGTH = 255;
const MIN_QUERY_LENGTH = 3;
const SEARCH_DELAY_MS = 300;

export const haveNames = (places: Place[]) =>
  places.every((place) => place.name.trim() !== "");

interface PlacePickerProps {
  value: Place[];
  onChange: (places: Place[]) => void;
  group: MapGroup;
  others: MapGroup[];
  overview?: boolean;
}

export function PlacePicker({
  value,
  onChange,
  group,
  others,
  overview = false,
}: PlacePickerProps) {
  const t = useTranslations("Forms.PlacePicker");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<FoundPlace[] | null>(null);
  const [searchFailed, setSearchFailed] = useState(false);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const full = value.length >= MAX_PLACES;

  const latest = useRef<Pick<PlacePickerProps, "value" | "onChange">>(null);
  useEffect(() => {
    latest.current = { value, onChange };
    return () => {
      latest.current = null;
    };
  });

  useEffect(() => {
    const term = query.trim();
    if (term.length < MIN_QUERY_LENGTH) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const result = await PlaceService.search(term, locale);
      if (stale) return;
      setSearchFailed(result === null);
      setFound(result ?? []);
    }, SEARCH_DELAY_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query, locale]);

  const handleQueryChange = (text: string) => {
    setQuery(text);
    setFound(null);
    setSearchFailed(false);
  };

  const handlePick = ({ name, lat, lng }: FoundPlace) => {
    const place = { name, lat, lng };
    onChange([...value, place]);
    setFocus({ group, name, positions: [[lng, lat]] });
    handleQueryChange("");
  };

  const handleMapClick = useCallback(
    async ({ lat, lng }: { lat: number; lng: number }) => {
      if (!latest.current || latest.current.value.length >= MAX_PLACES) return;
      const coordinates = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      latest.current.onChange([
        ...latest.current.value,
        { name: coordinates, lat, lng },
      ]);

      const name = await PlaceService.nameOf(lat, lng, locale);
      if (!name || !latest.current) return;
      const { value, onChange } = latest.current;
      onChange(
        value.map((place) =>
          place.lat === lat && place.lng === lng && place.name === coordinates
            ? { ...place, name }
            : place,
        ),
      );
    },
    [locale],
  );

  const groups = useMemo(
    () => [{ ...group, places: value }, ...others],
    [group, others, value],
  );

  return (
    <div className="space-y-2">
      <Input
        type="search"
        value={query}
        disabled={full}
        onChange={(e) => handleQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          if (found?.[0]) handlePick(found[0]);
        }}
        placeholder={t("search")}
        aria-label={t("search")}
      />
      {found && (
        <ul aria-live="polite" className="bg-popover rounded-md border text-sm">
          {found.map((place, index) => (
            <li key={index}>
              <button
                type="button"
                onClick={() => handlePick(place)}
                className="hover:bg-accent focus-visible:bg-accent w-full cursor-pointer px-3 py-2 text-left outline-none"
              >
                {place.name}{" "}
                <span className="text-muted-foreground">{place.region}</span>
              </button>
            </li>
          ))}
          {found.length === 0 && (
            <li className="text-muted-foreground px-3 py-2">
              {t(searchFailed ? "searchFailed" : "nothingFound")}
            </li>
          )}
        </ul>
      )}
      <p className="text-muted-foreground text-sm">{t(overview ? "overviewHint" : "hint")}</p>
      {overview ? (
        <TripMap
          groups={groups}
          focus={focus}
          onClick={handleMapClick}
          className="h-96"
        />
      ) : (
        <MapView
          groups={groups}
          fit={group.key}
          focus={focus}
          onClick={handleMapClick}
          className="h-72"
        />
      )}
      {value.map((place, index) => (
        <div key={index} className="flex gap-2">
          <Input
            value={place.name}
            maxLength={MAX_NAME_LENGTH}
            aria-label={t("name")}
            onChange={(e) =>
              onChange(
                value.map((p, i) =>
                  i === index ? { ...p, name: e.target.value } : p,
                ),
              )
            }
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`${tCommon("remove")}: ${place.name}`}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <X />
          </Button>
        </div>
      ))}
    </div>
  );
}
