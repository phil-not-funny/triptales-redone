"use client";

import { useState } from "react";
import { PostProps } from "./Post";
import { Button } from "../ui/button";
import { Heart, MessageCircle, Settings } from "lucide-react";
import { toast } from "sonner";
import PostService from "@/lib/services/postService";
import { useRouter } from "next/navigation";

import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { DialogClose } from "@radix-ui/react-dialog";
import useUser from "@/hooks/useUser";
import { useTranslations } from 'next-intl';
import Link from "next/link";

export const PostControls: React.FC<PostProps> = ({ post, embed }) => {
  const [liked, setLiked] = useState<boolean>(post.userLiked);
  const [likesCount, setLikesCount] = useState<number>(post.likesCount);
  const router = useRouter();
  const t = useTranslations("PostControls");
  const tCommon = useTranslations("Common");

  const { loggedIn, user, isAdmin } = useUser();

  const handleViewMore = () => {
    router.push(`/post/${post.guid}`);
  };

  const handleLike = async () => {
    const response = await PostService.likePost(post.guid);
    if (response) {
      const newLiked = !liked;
      setLiked(newLiked);
      setLikesCount((prev) => (newLiked ? prev + 1 : prev - 1));
      const actionText = newLiked ? t("liked") : t("unliked");
      toast.success(t("likeSuccess", { action: actionText }));
    } else {
      toast.error(t("likeError"));
    }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <Button
          variant={"ghost"}
          disabled={!loggedIn}
          className="text-muted-foreground transition-colors duration-200 hover:text-destructive"
          onClick={handleLike}
        >
          <Heart
            className={
              liked ? "fill-destructive text-destructive" : undefined
            }
          />
          {likesCount} {likesCount !== 1 ? tCommon("likes") : tCommon("like")}
        </Button>
        <div className="text-muted-foreground flex items-center text-sm">
          <MessageCircle className="h-4 w-4" />
          <span className="ml-2">
            {post.commentsCount} {post.commentsCount !== 1 ? tCommon("comments") : tCommon("comment")}
          </span>
        </div>
        {post.author.guid === user?.guid || isAdmin ? (
          <PostSettings post={post} />
        ) : null}
      </div>
      {embed ? (
        <Button
          variant={"default"}
          className="hover:text-primary-foreground"
          onClick={handleViewMore}
        >
          {tCommon("viewMore")}
        </Button>
      ) : null}
    </>
  );
};

export const PostSettings: React.FC<{
  post: PostProps["post"];
}> = ({ post }) => {
  const router = useRouter();
  const t = useTranslations("PostControls");
  const tCommon = useTranslations("Common");

  const handleDelete = async () => {
    const response = await PostService.deletePost(post.guid);
    if (response) {
      toast.success(t("deleteSuccess"));
      router.push("/user/" + post.author.username);
    } else {
      toast.error(t("deleteError"));
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant={"ghost"} className="h-7 w-7">
          <Settings className="h-5! w-5!" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="flex flex-col items-start justify-center gap-2">
        <h3 className="text-base font-semibold uppercase">{t("quickSettings")}</h3>
        <Button asChild variant={"outline"} size={"sm"}>
          <Link href={`/post/${post.guid}/edit`}>{t("editPost")}</Link>
        </Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant={"destructive"} size={"sm"}>
              {t("deletePost")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("deleteConfirmTitle")}</DialogTitle>
              <DialogDescription>
                {t("deleteConfirmDescription")}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex w-full flex-row items-center justify-between">
              <DialogClose asChild>
                <Button
                  type="button"
                  onClick={handleDelete}
                  variant={"destructive"}
                >
                  {t("permanentlyDelete")}
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button type="button" variant={"outline"}>
                  {tCommon("cancel")}
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PopoverContent>
    </Popover>
  );
};
