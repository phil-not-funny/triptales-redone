"use client";

import { useMemo, useState } from "react";
import { MapPin, Route } from "lucide-react";
import { useTranslations } from "next-intl";
import { MapGroup } from "@/lib/trip";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { DayBadge } from "./DayBadge";
import { MapFocus, MapView } from "./MapView";

interface TripMapProps {
  groups: MapGroup[];
  focus?: MapFocus | null;
  onClick?: (position: { lat: number; lng: number }) => void;
  className?: string;
}

export function TripMap({ groups, focus, onClick, className }: TripMapProps) {
  const t = useTranslations("Map");
  const [active, setActive] = useState<string | null>(null);
  const [chosen, setChosen] = useState<MapFocus | null>(null);
  const [lastFocus, setLastFocus] = useState(focus);
  const count = groups.reduce(
    (sum, g) => sum + g.places.length + g.routes.length,
    0,
  );
  const [lastCount, setLastCount] = useState(count);

  if (focus !== lastFocus) {
    setLastFocus(focus);
    setChosen(focus ?? null);
  }
  if (count !== lastCount) {
    setLastCount(count);
    if (count > lastCount) setActive(null);
  }

  const filled = useMemo(
    () => groups.filter((g) => g.places.length + g.routes.length > 0),
    [groups],
  );
  const selected = filled.some((g) => g.key === active) ? active : null;
  const visible = useMemo(
    () => (selected ? filled.filter((g) => g.key === selected) : filled),
    [filled, selected],
  );

  const toggle = (key: string) => {
    setChosen(null);
    setActive(selected === key ? null : key);
  };

  return (
    <div className="space-y-3">
      <MapView
        groups={visible}
        fit={selected ?? undefined}
        focus={chosen}
        partial={selected !== null}
        onShowAll={() => {
          setActive(null);
          setChosen(null);
        }}
        onClick={onClick}
        className={className}
      />
      {filled.length > 0 && (
        <ul aria-label={t("legend")} className="divide-y rounded-lg border">
          {filled.map((group) => (
            <li
              key={group.key}
              className={cn(
                "space-y-2 p-3",
                selected && selected !== group.key && "opacity-50",
              )}
            >
              <button
                type="button"
                aria-pressed={selected === group.key}
                title={t(selected === group.key ? "showAll" : "showOnly")}
                onClick={() => toggle(group.key)}
                className="text-foreground focus-visible:ring-ring flex w-full cursor-pointer items-center gap-2 rounded text-left text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:outline-none"
              >
                <DayBadge label={group.label} color={group.color} />
                {group.title}
              </button>
              <div className="flex flex-wrap gap-2 pl-8">
                {[
                  ...group.places.map(({ name, lng, lat }) => ({
                    Icon: MapPin,
                    name,
                    positions: [[lng, lat]] as MapFocus["positions"],
                  })),
                  ...group.routes.map(({ name, segments }) => ({
                    Icon: Route,
                    name,
                    positions: segments.flat(),
                  })),
                ].map(({ Icon, name, positions }, index) => (
                  <Button
                    key={index}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto min-h-8 max-w-full shrink border text-left font-normal whitespace-normal"
                    onClick={() => {
                      if (selected !== group.key) setActive(null);
                      setChosen({ group, name, positions });
                    }}
                  >
                    <Icon style={{ color: group.color }} /> {name}
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
