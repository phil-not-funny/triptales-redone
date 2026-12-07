"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { IMAGE_URL } from "@/lib/config";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";

interface PictureGalleryProps {
  /** Picture paths as returned by the API (relative to the image host). */
  pictures: string[];
  alt: string;
  className?: string;
}

/**
 * Small thumbnails of the given pictures. Clicking one opens it enlarged in a
 * lightbox that can be paged through with the buttons or the arrow keys.
 */
export function PictureGallery({
  pictures,
  alt,
  className,
}: PictureGalleryProps) {
  const [current, setCurrent] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const t = useTranslations("Post");

  const open = current !== null;
  const count = pictures.length;

  useEffect(() => {
    if (!open) return;
    const step = (delta: number) =>
      setCurrent((prev) =>
        prev === null ? prev : (prev + delta + count) % count,
      );
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        step(-1);
        setZoomed(false);
      }
      if (e.key === "ArrowRight") {
        step(1);
        setZoomed(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, count]);

  const step = (delta: number) =>
    setCurrent((prev) =>
      prev === null ? prev : (prev + delta + count) % count,
    );

  if (pictures.length === 0) return null;

  return (
    <>
      <div className={cn("flex flex-wrap gap-2", className)}>
        {pictures.map((picture, index) => (
          <button
            key={picture}
            type="button"
            onClick={() => setCurrent(index)}
            aria-label={t("enlargePicture", { index: index + 1 })}
            className="overflow-hidden rounded-lg focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:outline-none"
          >
            <img
              src={`${IMAGE_URL}/${picture}`}
              alt={alt}
              loading="lazy"
              className="h-24 w-32 cursor-zoom-in object-cover transition-transform hover:scale-105"
            />
          </button>
        ))}
      </div>

      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!value) {
            setCurrent(null);
            setZoomed(false);
          }
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          className="fixed inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 items-center justify-center gap-0 overflow-hidden rounded-none border-0 bg-transparent p-0 shadow-none duration-200 sm:max-w-none [&>button:last-child]:absolute [&>button:last-child]:top-4 [&>button:last-child]:right-4 [&>button:last-child]:left-auto [&>button:last-child]:z-30 [&>button:last-child]:flex [&>button:last-child]:size-12 [&>button:last-child]:translate-x-0 [&>button:last-child]:translate-y-0 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-full [&>button:last-child]:border [&>button:last-child]:border-white/40 [&>button:last-child]:bg-white [&>button:last-child]:p-0 [&>button:last-child]:text-gray-950 [&>button:last-child]:opacity-100 [&>button:last-child]:shadow-lg [&>button:last-child]:transition-colors [&>button:last-child]:hover:bg-gray-100 [&>button:last-child]:focus-visible:ring-4 [&>button:last-child]:focus-visible:ring-white [&>button:last-child]:focus-visible:ring-offset-2 [&>button:last-child]:focus-visible:ring-offset-black [&>button:last-child]:[&_svg:not([class*='size-'])]:size-5"
        >
          <DialogTitle className="sr-only">{alt}</DialogTitle>
          {current !== null && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
              >
                <img
                  src={`${IMAGE_URL}/${pictures[current]}`}
                  alt=""
                  className="h-full w-full scale-110 object-cover opacity-60 blur-2xl"
                />
                <div className="absolute inset-0 bg-black/55" />
              </div>
              <button
                type="button"
                onClick={() => setZoomed((value) => !value)}
                aria-label={t(zoomed ? "zoomOut" : "zoomIn")}
                aria-pressed={zoomed}
                className="relative z-10 cursor-zoom-in focus-visible:ring-4 focus-visible:ring-white focus-visible:outline-none"
              >
                <img
                  src={`${IMAGE_URL}/${pictures[current]}`}
                  alt={alt}
                  className={`max-h-[calc(100dvh-7rem)] max-w-[calc(100vw-7rem)] rounded-lg object-contain shadow-2xl transition-transform duration-200 ${zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"}`}
                />
              </button>
              {pictures.length > 1 && (
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => {
                    step(1);
                    setZoomed(false);
                  }}
                  aria-label={t("nextPicture")}
                  className="absolute top-1/2 right-3 z-20 size-12 -translate-y-1/2 rounded-full border border-white/40 bg-white/95 text-gray-950 shadow-lg hover:bg-gray-100 focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:right-6 sm:size-14"
                >
                  <ChevronRight />
                </Button>
              )}
              {pictures.length > 1 && (
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => {
                    step(-1);
                    setZoomed(false);
                  }}
                  aria-label={t("previousPicture")}
                  className="absolute top-1/2 left-3 z-20 size-12 -translate-y-1/2 rounded-full border border-white/40 bg-white/95 text-gray-950 shadow-lg hover:bg-gray-100 focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:left-6 sm:size-14"
                >
                  <ChevronLeft />
                </Button>
              )}
              <p
                aria-live="polite"
                className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/30 bg-black/80 px-4 py-2 text-sm font-semibold text-white tabular-nums shadow-lg"
              >
                {current + 1} / {pictures.length}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
