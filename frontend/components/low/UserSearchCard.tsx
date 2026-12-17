import { UserPublicResponseSmall } from "@/types/RequestTypes";
import { Verified } from "lucide-react";
import Link from "next/link";
import Avatar from "./Avatar";
import UserBadges from "./UserBadges";

/**
 * Compact profile link used in search results.
 */
const UserSearchCard: React.FC<{ user: UserPublicResponseSmall }> = ({
  user,
}) => (
  <Link
    href={`/user/${user.username}`}
    className="border-border bg-card flex items-center gap-3 rounded-xl border p-4 shadow-sm transition-shadow duration-300 hover:shadow-md"
  >
    <Avatar user={user} />
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <p className="text-foreground truncate font-semibold">
          {user.displayName}
        </p>
        {user.verified && (
          <Verified className="text-primary-saturated h-4 w-4 shrink-0" />
        )}
        <UserBadges guid={user.guid} />
      </div>
      <p className="text-muted-foreground truncate text-sm">@{user.username}</p>
    </div>
  </Link>
);

export default UserSearchCard;
