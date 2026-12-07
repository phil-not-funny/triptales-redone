import {
  isNotificationListResponse,
  NotificationResponse,
} from "@/types/RequestTypes";
import api from "../api";
import { fetchValidated, succeeds } from "./requestHelpers";

export const NOTIFICATIONS_READ_EVENT = "triptales:notifications-read";

const getAll = (): Promise<NotificationResponse[] | null> =>
  fetchValidated(
    () => api.get("/Notification"),
    isNotificationListResponse,
  );

const readAll = (): Promise<boolean> =>
  succeeds(() => api.post("/Notification/read"));

const NotificationService = { getAll, readAll };

export default NotificationService;
