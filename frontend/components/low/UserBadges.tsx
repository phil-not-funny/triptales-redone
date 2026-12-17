"use client";

import useUser from "@/hooks/useUser";
import { cn } from "@/lib/utils";
import { PropsWithClassName } from "@/types/ComponentTypes";
import { useTranslations } from "next-intl";

/** Tags shown next to a user's name everywhere, add further ones here. */
const UserBadges: React.FC<{ guid: string } & PropsWithClassName> = ({
  guid,
  className,
}) => {
  const t = useTranslations("Common");
  const { user } = useUser();

  if (!user?.friends.includes(guid)) return null;

  return (
    <span
      className={cn(
        "bg-primary text-primary-foreground shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
        className,
      )}
    >
      {t("friend")}
    </span>
  );
};

export default UserBadges;
