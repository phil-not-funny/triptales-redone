"use client";

import { Heart, Loader2, MessageCircle, Minus, Plus } from "lucide-react";
import { PostCommentResponse, PostResponse } from "@/types/RequestTypes";
import { formatDateString } from "@/lib/utils";
import Link from "next/link";
import { useState } from "react";
import PostService from "@/lib/services/postService";
import { toast } from "sonner";
import { Button } from "../ui/button";
import CommentReplyForm from "../forms/CommentReplyForm";
import UserBadges from "./UserBadges";
import useUser from "@/hooks/useUser";
import { useLocale, useTranslations } from "next-intl";

interface CommentProps {
  comment: PostCommentResponse;
  post: PostResponse;
  handleDeleteComment: (c: PostCommentResponse) => void;
  level?: number;
}

const Comment: React.FC<CommentProps> = ({
  comment,
  post,
  handleDeleteComment,
  level = 0,
}) => {
  const [liked, setLiked] = useState<boolean>(comment.userLiked);
  const [likesCount, setLikesCount] = useState<number>(comment.likesCount);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isReplying, setIsReplying] = useState<boolean>(false);
  const [subComments, setSubComments] = useState<PostCommentResponse[]>([]);
  const [isExpandLoading, setIsExpandLoading] = useState<boolean>(false);

  const { user, loggedIn, isAdmin } = useUser();
  const t = useTranslations("Comment");
  const tCommon = useTranslations("Common");
  const locale = useLocale();

  const handleLike = async () => {
    const response = await PostService.likeComment(comment.guid);
    if (response) {
      const newLiked = !liked;
      setLiked(newLiked);
      setLikesCount((prev) => (newLiked ? prev + 1 : prev - 1));
    } else {
      toast.error(t("likeError"));
    }
  };

  const toggleExpand = async () => {
    if (isExpanded) setIsExpanded(false);
    else if (subComments.length === 0) {
      setIsExpandLoading(true);
      const response = await PostService.getComment(comment.guid);
      if (response) {
        setSubComments(response.comments);
        setIsExpanded(true);
      } else {
        toast.error(t("loadRepliesError"));
      }
      setIsExpandLoading(false);
    } else setIsExpanded(true);
  };

  const handleReplySubmit = async (content: string) => {
    const response = await PostService.commentPost({
      content,
      parent: comment.guid,
    });
    if (response) {
      // Reload instead of adding only the new one, older replies may not be loaded yet.
      const updated = await PostService.getComment(comment.guid);
      setSubComments((prev) => updated?.comments ?? [...prev, response]);
      setIsReplying(false);
      setIsExpanded(true);
      toast.success(t("postSuccess"));
    } else {
      toast.error(t("postError"));
    }
  };

  const handleDeleteSubComment = async (subComment: PostCommentResponse) => {
    const response = await PostService.deleteComment(subComment.guid);
    if (response) {
      if (subComment.commentsCount === 0) {
        setSubComments((prev) =>
          prev.filter((c) => c.guid !== subComment.guid),
        );
      } else {
        setSubComments((prev) =>
          prev.map((c) =>
            c.guid === subComment.guid ? { ...c, isDeleted: true } : c,
          ),
        );
      }
      toast.success(t("deleteSuccess"));
    } else {
      toast.error(t("deleteError"));
    }
  };

  const toggleReply = () => setIsReplying(!isReplying);

  const threadLineColor =
    level % 2 === 0 ? "border-border" : "border-muted-foreground/50";

  return (
    <div className={`relative flex space-x-3 ${level > 0 ? "ml-6" : ""} mt-3`}>
      {level > 0 && (
        <div
          className={`absolute min-h-full w-px ${threadLineColor}`}
          style={{ left: "-9px", top: "12px" }}
        />
      )}
      <div className="flex-1">
        <div
          className={`rounded-lg p-3 ${
            level % 2 === 0 ? "bg-muted" : "bg-muted/60"
          } border-border border`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {isExpandLoading ? (
                <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
              ) : (
                comment.commentsCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleExpand}
                    className="text-muted-foreground h-4! w-4! rounded-full"
                  >
                    {isExpanded ? (
                      <Minus className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </Button>
                )
              )}
              <Link
                href={`/user/${comment.author.username}`}
                className="text-foreground text-sm font-medium hover:underline"
              >
                {comment.author.username}
              </Link>
              <UserBadges guid={comment.author.guid} />
            </div>
            <span className="text-muted-foreground text-xs">
              {formatDateString(comment.createdAt, locale)}
            </span>
          </div>
          <p
            className={`text-foreground mt-1 text-sm ${comment.isDeleted ? "text-muted-foreground italic" : ""}`}
          >
            {comment.isDeleted ? `[${t("deletedComment")}]` : comment.content}
          </p>
        </div>
        <div className="mt-2 flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            disabled={!loggedIn}
            onClick={handleLike}
            className="text-muted-foreground hover:text-destructive"
          >
            <Heart
              className={`h-4 w-4 ${liked ? "fill-destructive text-destructive" : ""}`}
            />
            <span className="ml-1 text-xs">{likesCount}</span>
          </Button>
          <div className="text-muted-foreground flex items-center">
            <MessageCircle className="h-4 w-4" />
            <span className="ml-1 text-xs">{comment.commentsCount}</span>
          </div>
          {loggedIn && (
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleReply}
              className="text-muted-foreground hover:text-primary-dark"
            >
              {tCommon("reply")}
            </Button>
          )}
          {(user?.guid === comment.author.guid || isAdmin) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDeleteComment(comment)}
              className="text-muted-foreground hover:text-destructive"
            >
              {tCommon("delete")}
            </Button>
          )}
        </div>
        {isReplying && (
          <CommentReplyForm
            onSubmit={handleReplySubmit}
            onCancel={toggleReply}
          />
        )}
        {subComments.length > 0 && isExpanded && (
          <div className="mt-2">
            {subComments.map((nestedComment) => (
              <Comment
                post={post}
                key={nestedComment.guid}
                comment={nestedComment}
                handleDeleteComment={handleDeleteSubComment}
                level={level + 1}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Comment;
