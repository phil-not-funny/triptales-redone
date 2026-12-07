import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { useState } from "react";
import { CreatePostRequestDay } from "@/types/RequestTypes";
import { Place } from "@/types/ModelTypes";
import { RouteValues } from "@/components/forms/RouteForm";
import { toDateOnlyString } from "@/lib/utils";

export type NCreatePostRequestDay = CreatePostRequestDay & {
  uuid: string;
  routes: RouteValues[];
};

type DayValues = {
  title: string;
  description: string;
  date: Date;
  places: Place[];
  routes: RouteValues[];
};

export function useDays(initial: NCreatePostRequestDay[] = []) {
  const [days, setDays] = useState(initial);

  const sortDaysByDate = (
    daysArray: NCreatePostRequestDay[],
  ): NCreatePostRequestDay[] => {
    return [...daysArray].sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateA.getTime() - dateB.getTime();
    });
  };

  const addDay = ({
    title,
    description,
    date,
    places,
    routes,
  }: DayValues) => {
    setDays((prev) => {
      const newDay = {
        title,
        description,
        date: toDateOnlyString(date),
        places,
        routes,
        uuid: uuidv4(),
      };
      const updatedDays = [...prev, newDay];
      return sortDaysByDate(updatedDays);
    });
    toast.success("Day added successfully!");
  };

  const editDay = (
    index: number,
    { title, description, date, places, routes }: DayValues,
  ) => {
    setDays((prev) => {
      const newDays = [...prev];
      newDays[index] = {
        title,
        description,
        date: toDateOnlyString(date),
        places,
        routes,
        uuid: newDays[index].uuid,
      };
      return sortDaysByDate(newDays);
    });
  };

  const removeDay = (index: number) => {
    setDays((prev) => prev.filter((_, i) => i !== index));
    toast.success("Day removed successfully!");
  };

  const getDaysForApi = () =>
    days.map(({ title, description, date, places }) => ({
      title,
      description,
      date,
      places,
    }));

  return { days, addDay, editDay, removeDay, getDaysForApi };
}
