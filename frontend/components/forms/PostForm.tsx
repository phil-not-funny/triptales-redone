"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Form, FormField, FormItem, FormLabel, FormMessage } from "../ui/form";
import { Button } from "../ui/button";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Loader2, MapPin, PenBox, Route } from "lucide-react";
import PostService from "@/lib/services/postService";
import { DayForm } from "./DayForm";
import {
  PictureForm,
  PictureTarget,
  PictureValues,
  POST_TARGET,
} from "./PictureForm";
import { PictureList } from "./PictureList";
import { haveNames, PlacePicker } from "./PlacePicker";
import { MAX_ROUTES, RouteForm, RouteValues } from "./RouteForm";
import { NCreatePostRequestDay, useDays } from "@/hooks/useDays";
import { usePictures } from "@/hooks/usePictures";
import { usePictureUpload, UploadJob } from "@/hooks/usePictureUpload";
import { DayBadge } from "../low/DayBadge";
import { FormInput } from "../low/FormInput";
import {
  SubmitPhase,
  UploadProgressOverlay,
} from "../low/UploadProgressOverlay";
import {
  beautifyDate,
  parseDateOnlyString,
  toDateOnlyString,
} from "@/lib/utils";
import { useTranslations } from "next-intl";
import { v4 as uuidv4 } from "uuid";
import { PostResponse } from "@/types/RequestTypes";
import { Place, PostRoute } from "@/types/ModelTypes";
import { dayColor, toDayGroup, toTripGroup } from "@/lib/trip";
import { IMAGE_URL } from "@/lib/config";

/** How long the finished state stays visible before leaving for the post. */
const DONE_DISPLAY_MS = 900;

type PostFormProps = { mode: "create" } | { mode: "edit"; post: PostResponse };

const toRouteValues = (routes: PostRoute[]): RouteValues[] =>
  routes.map((route) => ({ ...route, id: route.guid }));

const storedRoutes = (routes: RouteValues[]) =>
  routes.flatMap(({ guid }) => guid ?? []);

function fromPost(post: PostResponse | null) {
  if (!post) return { days: [], pictures: [], routes: [] };

  const days: NCreatePostRequestDay[] = post.days.map((day) => ({
    title: day.title,
    description: day.description,
    date: toDateOnlyString(parseDateOnlyString(day.date)),
    places: day.places,
    routes: toRouteValues(day.routes),
    uuid: uuidv4(),
  }));
  const stored = (path: string, target: string): PictureValues => ({
    id: uuidv4(),
    path,
    previewUrl: `${IMAGE_URL}/${path}`,
    target,
  });
  const pictures = [
    ...post.pictures.map((path) => stored(path, POST_TARGET)),
    ...post.days.flatMap((day, idx) =>
      day.pictures.map((path) => stored(path, days[idx].uuid)),
    ),
  ];
  return { days, pictures, routes: toRouteValues(post.routes) };
}

export function PostForm(props: PostFormProps) {
  const editPost = props.mode === "edit" ? props.post : null;
  const router = useRouter();
  const [initial] = useState(() => fromPost(editPost));
  const [phase, setPhase] = useState<SubmitPhase>("idle");
  const [savedGuid, setSavedGuid] = useState<string | null>(null);
  const { pictures, addPictures, removePicture, removePicturesOfTarget } =
    usePictures(initial.pictures);
  const [routes, setRoutes] = useState(initial.routes);
  const { progress, upload } = usePictureUpload();
  const { days, addDay, editDay, removeDay, getDaysForApi } = useDays(
    initial.days,
  );
  const t = useTranslations("Forms.NewPostForm");
  const tMap = useTranslations("Map");
  const tCommon = useTranslations("Common");
  const tDay = useTranslations("Forms.NewPostForm.day");
  const tPicture = useTranslations("Forms.PictureForm");

  const rangeError = t("validation.dateRangeRequired");
  const formSchema = z.object({
    title: z.string().min(1, { message: t("validation.titleRequired") }),
    description: z
      .string()
      .min(1, { message: t("validation.descriptionRequired") }),
    dateRange: z.custom<{ from: Date; to: Date }>(
      (value) => {
        const range = value as Partial<{ from: Date; to: Date }> | undefined;
        return !!range?.from && !!range?.to;
      },
      { message: rangeError },
    ),
    places: z
      .custom<Place[]>()
      .refine(haveNames, { message: t("validation.placeNameRequired") }),
  });

  type FormValues = z.infer<typeof formSchema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: editPost
      ? {
          title: editPost.title,
          description: editPost.description,
          dateRange: {
            from: parseDateOnlyString(editPost.startDate),
            to: parseDateOnlyString(editPost.endDate),
          },
          places: editPost.places,
        }
      : { title: "", description: "", places: [] },
  });

  const range = useWatch({ control: form.control, name: "dateRange" });
  const minDate = range?.from;
  const maxDate = range?.to;
  const hasRange = !!minDate && !!maxDate;

  const wholeTrip = tMap("wholeTrip");
  const dayName = tCommon("day");
  const tripPlaces = useWatch({ control: form.control, name: "places" });
  const tripGroup = useMemo(
    () => toTripGroup(wholeTrip, tripPlaces, routes),
    [wholeTrip, tripPlaces, routes],
  );
  const dayGroups = useMemo(
    () =>
      days.map((day, idx) =>
        toDayGroup(
          idx,
          `${dayName} ${idx + 1}: ${day.title}`,
          day.places,
          day.routes,
        ),
      ),
    [days, dayName],
  );
  const groups = useMemo(
    () => [tripGroup, ...dayGroups],
    [tripGroup, dayGroups],
  );
  const freeRoutes =
    MAX_ROUTES - groups.reduce((sum, group) => sum + group.routes.length, 0);

  const pictureTargets: PictureTarget[] = [
    { value: POST_TARGET, label: tPicture("wholePost") },
    ...days.map((day, idx) => ({
      value: day.uuid,
      label: `${tCommon("day")} ${idx + 1}`,
    })),
  ];

  const handleRemoveDay = (idx: number) => {
    removePicturesOfTarget(days[idx].uuid);
    removeDay(idx);
  };

  const toRouteJobs = (added: RouteValues[], dayIndex?: number): UploadJob[] =>
    added.flatMap(({ file }) =>
      file ? [{ file, dayIndex, isRoute: true }] : [],
    );

  const toUploadJobs = (): UploadJob[] => [
    ...pictures.flatMap((picture) =>
      picture.file
        ? [
            {
              file: picture.file,
              dayIndex:
                picture.target === POST_TARGET
                  ? undefined
                  : days.findIndex((d) => d.uuid === picture.target),
            },
          ]
        : [],
    ),
    ...toRouteJobs(routes),
    ...days.flatMap((day, idx) => toRouteJobs(day.routes, idx)),
  ];

  const storedPicturesOf = (target: string) =>
    pictures.flatMap((p) => (p.path && p.target === target ? [p.path] : []));

  const handleSubmit = form.handleSubmit(async (values) => {
    const outsideRange = days.some(
      (day) =>
        parseDateOnlyString(day.date) < values.dateRange.from ||
        parseDateOnlyString(day.date) > values.dateRange.to,
    );
    if (outsideRange) return toast.error(t("validation.daysOutsideRange"));

    const content = {
      title: values.title,
      description: values.description,
      startDate: toDateOnlyString(values.dateRange.from),
      endDate: toDateOnlyString(values.dateRange.to),
      places: values.places,
    };
    setPhase(editPost ? "saving" : "creating");
    const guid = editPost
      ? (await PostService.updatePost(editPost.guid, {
          ...content,
          pictures: storedPicturesOf(POST_TARGET),
          routes: storedRoutes(routes),
          days: getDaysForApi().map((day, idx) => ({
            ...day,
            pictures: storedPicturesOf(days[idx].uuid),
            routes: storedRoutes(days[idx].routes),
          })),
        })) && editPost.guid
      : await PostService.createPost({ ...content, days: getDaysForApi() });
    if (!guid) {
      toast.error(t(editPost ? "edit.error" : "error"));
      return setPhase("idle");
    }

    const jobs = toUploadJobs();
    setPhase("uploading");
    const failed = jobs.length > 0 ? await upload(guid, jobs) : 0;

    if (failed > 0) {
      toast.error(t(editPost ? "edit.pictureError" : "pictureError"));
      setSavedGuid(guid);
      return setPhase("failed");
    }

    toast.success(t(editPost ? "edit.success" : "success"));
    setPhase("done");
    if (jobs.length > 0)
      await new Promise((resolve) => setTimeout(resolve, DONE_DISPLAY_MS));
    router.push(`/post/${guid}`);
  });

  return (
    <div className="w-full space-y-3">
      <UploadProgressOverlay
        phase={phase}
        progress={progress}
        onContinue={() => router.push(`/post/${savedGuid}`)}
      />
      <Form {...form}>
        <form onSubmit={handleSubmit} className="w-full space-y-3">
          <FormInput
            control={form.control}
            name="title"
            label={t("title")}
            required
          />
          <FormInput
            control={form.control}
            name="description"
            label={t("description")}
            type="markdown"
            required
          />
          <FormInput
            control={form.control}
            name="dateRange"
            label={t("dateRange")}
            type="dateRange"
            required
          />
          <DayForm
            onSubmit={addDay}
            index={days.length}
            groups={groups}
            freeRoutes={freeRoutes}
            minDate={minDate}
            maxDate={maxDate}
            disabled={!hasRange}
          />

          {days.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {days.map((day, idx) => (
                <DayForm
                  key={day.uuid}
                  defaultValues={{
                    date: parseDateOnlyString(day.date),
                    title: day.title,
                    description: day.description,
                    places: day.places,
                    routes: day.routes,
                  }}
                  index={idx}
                  groups={groups}
                  freeRoutes={freeRoutes}
                  onSubmit={(values) => editDay(idx, values)}
                  headers={{
                    title: tDay("edit", { day: idx + 1 }),
                    description: tDay("editDescription"),
                  }}
                  minDate={minDate}
                  maxDate={maxDate}
                  removeBtn
                  onRemove={() => handleRemoveDay(idx)}
                >
                  <PenBox className="h-4 w-4" />
                  <DayBadge label={String(idx + 1)} color={dayColor(idx)} />
                  {tCommon("day")} {idx + 1}{" "}
                  <span className="text-muted-foreground">
                    {beautifyDate(parseDateOnlyString(day.date))}
                  </span>
                  {day.places.length > 0 && (
                    <span className="text-muted-foreground flex items-center gap-1">
                      <MapPin /> {day.places.length}
                    </span>
                  )}
                  {day.routes.length > 0 && (
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Route /> {day.routes.length}
                    </span>
                  )}
                </DayForm>
              ))}
            </div>
          )}

          <PictureForm targets={pictureTargets} onSubmit={addPictures} />
          <PictureList
            pictures={pictures}
            targets={pictureTargets}
            onRemove={removePicture}
          />

          <FormField
            control={form.control}
            name="places"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("places")}</FormLabel>
                <PlacePicker
                  value={field.value}
                  onChange={field.onChange}
                  group={tripGroup}
                  others={dayGroups}
                  overview
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <RouteForm
            value={routes}
            onChange={setRoutes}
            max={routes.length + freeRoutes}
            label={t("routes")}
          />

          <Button type="submit" disabled={phase !== "idle"}>
            {phase !== "idle" && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {tCommon(editPost ? "save" : "submit")}
          </Button>
        </form>
      </Form>
    </div>
  );
}
