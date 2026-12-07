import { UserDetailedResponse } from "@/types/RequestTypes";
import { Verified } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "../ui/card";
import { PropsWithClassName } from "@/types/ComponentTypes";
import { formatDateOnlyString } from "@/lib/utils";
import Image from "next/image";
import Avatar from "./Avatar";
import UserProfileControls from "./UserProfileControls";
import { FollowerCount, UserFollowProvider } from "./UserFollowContext";
import { getTranslations } from 'next-intl/server';

const UserProfileCardContent = async ({ user }: UserProfileProps) => {
  const t = await getTranslations("UserProfile");
  const tCommon = await getTranslations("Common");

  return (
    <UserFollowProvider
      initialFollowing={user.userFollowing}
      initialFollowerCount={user.followerCount}
    >
      <CardHeader className="border-border flex items-center gap-6 border-b pb-6">
        <Avatar user={user} className="h-24! w-24!" textClassName="text-4xl!" />
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">{user.displayName}</h1>
            {user.verified && (
              <Verified className="text-primary-saturated h-6 w-6" />
            )}
          </div>
          <p className="text-muted-foreground mt-1 text-sm">@{user.username}</p>
          <div className="mt-3 flex items-center gap-4 text-sm">
            <span>
              <FollowerCount />{" "}
              {tCommon("followers")}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="mt-6">
        <div className="px-4">
          <h2 className="mb-2 text-lg font-medium">{t("about")}</h2>
          <p className="text-sm leading-relaxed">
            {user.biography ||
              t("noBiography", { displayName: user.displayName })}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 rounded-lg bg-muted p-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <h3 className="text-sm font-medium">{t("joined")}</h3>
            <p className="mt-1 text-xs">
              {formatDateOnlyString(user.memberSince)}
            </p>
          </div>
          {user.placeOfResidence && (
            <div>
              <h3 className="text-sm font-medium">{t("placeOfResidence")}</h3>
              <p className="mt-1 text-xs">{user.placeOfResidence}</p>
            </div>
          )}
          {user.favoriteDestination && (
            <div>
              <h3 className="text-sm font-medium">{t("favoriteDestination")}</h3>
              <p className="mt-1 text-xs">{user.favoriteDestination}</p>
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="mt-6 flex gap-3">
        <UserProfileControls user={user} />
      </CardFooter>
    </UserFollowProvider>
  );
};

export interface UserProfileProps {
  user: UserDetailedResponse;
}

export const UserProfile = async ({
  user,
  className,
}: UserProfileProps & PropsWithClassName) => {
  return (
    <Card className={`w-full max-w-3xl p-8 ${className}`}>
      <UserProfileCardContent user={user} />
    </Card>
  );
};

interface UserProfileWithBannerProps {
  user: UserDetailedResponse;
  bannerImage?: string;
}

export const UserProfileWithBanner = async ({
  user,
  bannerImage = "/images/default-background.jpg",
  className,
}: UserProfileWithBannerProps & PropsWithClassName) => {
  return (
    <Card className={`w-full max-w-3xl pt-0 shadow-sm ${className}`}>
      <div className="relative mb-6 h-48 w-full overflow-hidden">
        {user.bannerImage ? (
          <img
            src={"https://localhost:5001/" + user.bannerImage}
            alt="User Banner"
            className="h-full w-full rounded-none object-cover lg:rounded-t-lg"
          />
        ) : (
          <Image
            src={bannerImage}
            alt="User Banner"
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="h-full w-full rounded-none object-cover lg:rounded-t-lg"
            priority
          />
        )}
      </div>

      <UserProfileCardContent user={user} />
    </Card>
  );
};
