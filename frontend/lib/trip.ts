import { Place, RouteLine } from "@/types/ModelTypes";

export type MapGroup = {
  key: string;
  label?: string;
  title: string;
  color: string;
  places: Place[];
  routes: RouteLine[];
};

const TRIP_COLOR = "#3c4043";
const DAY_COLORS = [
  "#1a73e8",
  "#c5221f",
  "#137333",
  "#8430ce",
  "#a84300",
  "#00727a",
  "#b80672",
  "#5b4b00",
];

export const TRIP_KEY = "trip";

export const dayColor = (index: number) =>
  DAY_COLORS[index % DAY_COLORS.length];

export const toTripGroup = (
  title: string,
  places: Place[],
  routes: RouteLine[],
): MapGroup => ({ key: TRIP_KEY, title, color: TRIP_COLOR, places, routes });

export const toDayGroup = (
  index: number,
  title: string,
  places: Place[],
  routes: RouteLine[],
): MapGroup => ({
  key: `day-${index}`,
  label: String(index + 1),
  title,
  color: dayColor(index),
  places,
  routes,
});
