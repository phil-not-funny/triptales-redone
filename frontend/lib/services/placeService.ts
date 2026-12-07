import axios from "axios";
import { GEOCODER_URL } from "../config";
import { hasKeys } from "../utils";
import { fetchValidated } from "./requestHelpers";
import { Place } from "@/types/ModelTypes";

export type FoundPlace = Place & {
  region: string;
};

type PhotonResponse = {
  features: {
    properties: Partial<
      Record<
        "name" | "street" | "housenumber" | "city" | "state" | "country",
        string
      >
    >;
    geometry: { coordinates: [number, number] };
  }[];
};

const isPhotonResponse = (r: unknown): r is PhotonResponse =>
  hasKeys(r, "features") &&
  Array.isArray(r.features) &&
  r.features.every((f) => hasKeys(f, "properties", "geometry"));

const PHOTON_LANGUAGES = ["en", "de"];

const request = async (
  path: string,
  params: Record<string, string | number>,
  locale: string,
): Promise<FoundPlace[] | null> => {
  const lang = PHOTON_LANGUAGES.includes(locale) ? locale : "default";
  const response = await fetchValidated(
    () => axios.get(`${GEOCODER_URL}${path}`, { params: { ...params, lang } }),
    isPhotonResponse,
  );
  if (!response) return null;

  return response.features.flatMap(({ properties: p, geometry }) => {
    const name =
      p.name ?? [p.street, p.housenumber].filter(Boolean).join(" ");
    if (!name) return [];
    const [lng, lat] = geometry.coordinates;
    const region = [p.city, p.state, p.country]
      .filter((part, i, all) => part && part !== name && all.indexOf(part) === i)
      .join(", ");
    return [{ name, lat, lng, region }];
  });
};

const search = (term: string, locale: string): Promise<FoundPlace[] | null> =>
  request("/api/", { q: term, limit: 5 }, locale);

const nameOf = async (
  lat: number,
  lng: number,
  locale: string,
): Promise<string | null> =>
  (await request("/reverse", { lat, lon: lng }, locale))?.[0]?.name ?? null;

const PlaceService = { search, nameOf };

export default PlaceService;
