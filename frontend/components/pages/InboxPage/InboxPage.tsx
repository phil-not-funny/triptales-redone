"use client";

import Avatar from "@/components/low/Avatar";
import Loading from "@/components/top/Loading";
import { NOTIFICATIONS_READ_EVENT } from "@/lib/services/notificationService";
import NotificationService from "@/lib/services/notificationService";
import { NotificationResponse } from "@/types/RequestTypes";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  BadgeX,
  Heart,
  MessageCircle,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

const notificationIcons: Record<NotificationResponse["type"], LucideIcon> = {
  FOLLOW: UserPlus,
  POST_LIKE: Heart,
  POST_COMMENT: MessageCircle,
  COMMENT_LIKE: Heart,
  COMMENT_REPLY: MessageCircle,
  VERIFY: BadgeCheck,
  NO_VERIFY: BadgeX,
};

export default function InboxPage() {
  const t = useTranslations("Inbox");
  const locale = useLocale();
  const [notifications, setNotifications] = useState<NotificationResponse[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const getRequest = useRef<ReturnType<
    typeof NotificationService.getAll
  > | null>(null);
  const readRequest = useRef<ReturnType<
    typeof NotificationService.readAll
  > | null>(null);

  useEffect(() => {
    let active = true;

    const loadNotifications = async () => {
      getRequest.current ??= NotificationService.getAll();
      const result = await getRequest.current;
      if (active) {
        if (result === null) setLoadError(true);
        else setNotifications(result);
        setLoading(false);
      }

      readRequest.current ??= NotificationService.readAll().then(
        (markedAsRead) => {
          if (markedAsRead) {
            window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));
          }
          return markedAsRead;
        },
      );
    };

    void loadNotifications();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="flex w-full flex-col items-center gap-6 xl:w-4xl">
      <h1 className="text-4xl font-bold">{t("title")}</h1>
      {loading && <Loading />}
      {loadError && (
        <p role="alert" className="text-destructive">
          {t("loadError")}
        </p>
      )}
      {!loading && !loadError && notifications.length === 0 && (
        <p className="text-muted-foreground">{t("empty")}</p>
      )}
      {!loadError && notifications.length > 0 && (
        <ul className="divide-border border-border bg-card w-full divide-y overflow-hidden rounded-lg border">
          {notifications.map((notification) => {
            const name =
              notification.context.causer?.displayName ?? t("someone");
            const Icon = notificationIcons[notification.type];
            const postHref = notification.context.post
              ? `/post/${notification.context.post.guid}`
              : undefined;
            const postTitle = notification.context.post?.title ?? t("yourPost");
            const postTitleInContext =
              notification.context.post?.title ?? t("yourPostContext");
            const linkPost = (chunks: ReactNode) =>
              postHref ? (
                <Link
                  href={postHref}
                  className="text-primary-dark focus-visible:ring-ring underline underline-offset-2 focus-visible:ring-2"
                >
                  {chunks}
                </Link>
              ) : (
                chunks
              );
            let message: ReactNode;

            switch (notification.type) {
              case "FOLLOW":
                message = t("follow", { name });
                break;
              case "POST_LIKE":
                message = t.rich("postLike", {
                  name,
                  postTitle,
                  post: linkPost,
                });
                break;
              case "POST_COMMENT":
                message = t.rich("postComment", {
                  name,
                  postTitle,
                  post: linkPost,
                });
                break;
              case "COMMENT_LIKE":
                message = t.rich("commentLike", {
                  name,
                  postTitle: postTitleInContext,
                  post: linkPost,
                });
                break;
              case "COMMENT_REPLY":
                message = t.rich("commentReply", {
                  name,
                  postTitle: postTitleInContext,
                  post: linkPost,
                });
                break;
              case "VERIFY":
                message = t("verify");
                break;
              case "NO_VERIFY":
                message = t("noVerify");
                break;
            }

            return (
              <li
                key={notification.guid}
                className={
                  notification.read
                    ? "bg-card"
                    : "border-primary bg-primary/10 border-l-4"
                }
              >
                <div className="flex items-start gap-3 px-5 py-4">
                  <Icon
                    aria-hidden="true"
                    className="text-primary-saturated mt-1 h-5 w-5 shrink-0"
                  />
                  {notification.context.causer && (
                    <Avatar
                      user={{
                        username: notification.context.causer.username,
                        profilePicture:
                          notification.context.causer.profilePicture ??
                          undefined,
                      }}
                      linkToProfile
                      linkLabel={t("viewProfile", { name })}
                      className="h-6 w-6"
                      textClassName="text-sm"
                    />
                  )}
                  <div className="flex min-w-0 flex-1 items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-foreground">{message}</p>
                      {(notification.type === "COMMENT_REPLY" ||
                        notification.type === "POST_COMMENT") &&
                        notification.context.comment && (
                          <blockquote className="text-muted-foreground border-border mt-2 border-l-2 pl-3 wrap-break-word whitespace-pre-wrap">
                            {postHref ? (
                              <Link
                                href={postHref}
                                className="hover:text-foreground focus-visible:ring-ring focus-visible:ring-2"
                              >
                                {notification.context.comment.content}
                              </Link>
                            ) : (
                              notification.context.comment.content
                            )}
                          </blockquote>
                        )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {!notification.read && (
                        <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-medium">
                          {t("new")}
                        </span>
                      )}
                      <time
                        className="text-muted-foreground text-sm"
                        dateTime={notification.createdAt}
                      >
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(notification.createdAt))}
                      </time>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
