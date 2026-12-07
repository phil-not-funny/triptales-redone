"use client";

import { useId } from "react";
import { Route } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { readGpx } from "@/lib/gpx";
import { RouteLine } from "@/types/ModelTypes";

const MAX_ROUTE_SIZE = 10 * 1024 * 1024;
export const MAX_ROUTES = 30;

export type RouteValues = RouteLine & {
  id: string;
  guid?: string;
  file?: File;
};

interface RouteFormProps {
  value: RouteValues[];
  onChange: (routes: RouteValues[]) => void;
  max: number;
  label?: string;
}

export function RouteForm({ value, onChange, max, label }: RouteFormProps) {
  const inputId = useId();
  const t = useTranslations("Forms.RouteForm");
  const tCommon = useTranslations("Common");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const added: RouteValues[] = [];
    for (const file of Array.from(input.files ?? [])) {
      if (value.length + added.length >= max) {
        toast.error(t("tooMany", { max: MAX_ROUTES }));
        break;
      }
      if (file.size > MAX_ROUTE_SIZE) {
        toast.error(t("tooLarge"));
        continue;
      }
      const segments = await readGpx(file);
      if (segments)
        added.push({
          id: uuidv4(),
          name: file.name.replace(/\.gpx$/i, ""),
          segments,
          file,
        });
      else toast.error(t("invalid"));
    }
    input.value = "";
    if (added.length > 0) onChange([...value, ...added]);
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>{label ?? t("label")}</Label>
      <Input
        id={inputId}
        type="file"
        accept=".gpx"
        multiple
        onChange={handleFileChange}
      />
      <p className="text-muted-foreground text-sm">{t("hint")}</p>
      {value.map((route) => (
        <div
          key={route.id}
          className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm shadow-xs"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Route className="text-primary-saturated h-4 w-4 shrink-0" />
            <span className="truncate">{route.name}</span>
          </span>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => onChange(value.filter((r) => r.id !== route.id))}
          >
            {tCommon("remove")}
          </Button>
        </div>
      ))}
    </div>
  );
}
