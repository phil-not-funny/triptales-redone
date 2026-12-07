import { cn } from "@/lib/utils";
import { Avatar as RAvatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { PropsWithClassName } from "@/types/ComponentTypes";
import Link from "next/link";

type AvatarProps = PropsWithClassName & {
  user: { username: string; profilePicture?: string };
  textClassName?: string;
  linkToProfile?: boolean;
  linkLabel?: string;
};

const avatarUrl = "https://localhost:5001";

const Avatar: React.FC<AvatarProps> = ({
  user,
  className,
  textClassName,
  linkToProfile,
  linkLabel,
}) => {
  const avatar = (
    <RAvatar className={cn("h-12 w-12", className)}>
      {user.profilePicture && (
        <AvatarImage
          src={`${avatarUrl}/${user.profilePicture}`}
          alt={user.username}
        />
      )}
      <AvatarFallback
        className={cn("text-xl leading-0 font-semibold", textClassName)}
      >
        {user.username.charAt(0).toUpperCase()}
      </AvatarFallback>
    </RAvatar>
  );

  if (!linkToProfile) return avatar;

  return (
    <Link
      href={`/user/${user.username}`}
      aria-label={linkLabel ?? user.username}
      className="focus-visible:ring-ring inline-flex shrink-0 rounded-full focus-visible:ring-2"
    >
      {avatar}
    </Link>
  );
};

export default Avatar;
