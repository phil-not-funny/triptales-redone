import { RouteLine } from "@/types/ModelTypes";

export async function readGpx(
  file: File,
): Promise<RouteLine["segments"] | null> {
  const xml = new DOMParser().parseFromString(await file.text(), "text/xml");
  const children = (parent: Document | Element, name: string) =>
    Array.from(parent.getElementsByTagNameNS("*", name));

  const segments = [...children(xml, "trkseg"), ...children(xml, "rte")]
    .map((segment) =>
      [...children(segment, "trkpt"), ...children(segment, "rtept")].map(
        (point): [number, number] => [
          parseFloat(point.getAttribute("lon") ?? ""),
          parseFloat(point.getAttribute("lat") ?? ""),
        ],
      ),
    )
    .filter((segment) => segment.length > 1);
  const valid = segments
    .flat()
    .every(([lng, lat]) => Math.abs(lng) <= 180 && Math.abs(lat) <= 90);

  return valid && segments.length > 0 ? segments : null;
}
