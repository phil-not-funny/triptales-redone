import { hasKeys } from "@/lib/utils";
import { Place, PostDay, PostRoute } from "./ModelTypes";

export type LoginRequest = {
  username: string;
  password: string;
};

export type RegisterRequest = {
  username: string;
  password: string;
  email: string;
  displayName: string;
};

export type UserPrivateResponse = {
  guid: string;
  username: string;
  displayName: string;
  email: string;
  profilePicture?: string;
  role: UserRole;
  notifications: number;
};

export type UserRole = "User" | "Admin";

export const isUserPrivateResponse = (u: unknown): u is UserPrivateResponse =>
  hasKeys(u, "guid", "username", "displayName", "email", "notifications") &&
  typeof u.notifications === "number";

export type NotificationType =
  | "FOLLOW"
  | "POST_LIKE"
  | "POST_COMMENT"
  | "COMMENT_LIKE"
  | "COMMENT_REPLY"
  | "VERIFY"
  | "NO_VERIFY";

export type NotificationResponse = {
  guid: string;
  read: boolean;
  createdAt: string;
  type: NotificationType;
  context: {
    causer?: {
      guid: string;
      username: string;
      displayName: string;
      profilePicture?: string | null;
    } | null;
    post?: Pick<PostResponseSmall, "guid" | "title"> | null;
    comment?: Pick<PostCommentResponse, "guid" | "content"> | null;
  };
};

const notificationTypes: NotificationType[] = [
  "FOLLOW",
  "POST_LIKE",
  "POST_COMMENT",
  "COMMENT_LIKE",
  "COMMENT_REPLY",
  "VERIFY",
  "NO_VERIFY",
];

const isNotificationResponse = (n: unknown): n is NotificationResponse => {
  if (
    !hasKeys(n, "guid", "read", "createdAt", "type", "context") ||
    typeof n.guid !== "string" ||
    typeof n.read !== "boolean" ||
    typeof n.createdAt !== "string" ||
    !Number.isFinite(Date.parse(n.createdAt)) ||
    typeof n.type !== "string" ||
    !notificationTypes.includes(n.type as NotificationType) ||
    !hasKeys(n.context, "causer", "post", "comment")
  ) {
    return false;
  }

  const { causer, post, comment } = n.context;
  return (
    (causer === null ||
      (hasKeys(causer, "guid", "username", "displayName") &&
        typeof causer.guid === "string" &&
        typeof causer.username === "string" &&
        typeof causer.displayName === "string" &&
        (!("profilePicture" in causer) ||
          causer.profilePicture === null ||
          typeof causer.profilePicture === "string"))) &&
    (post === null ||
      (hasKeys(post, "guid", "title") &&
        typeof post.guid === "string" &&
        typeof post.title === "string")) &&
    (comment === null ||
      (hasKeys(comment, "guid", "content") &&
        typeof comment.guid === "string" &&
        typeof comment.content === "string"))
  );
};

export const isNotificationListResponse = (
  data: unknown,
): data is NotificationResponse[] =>
  Array.isArray(data) && data.every(isNotificationResponse);

export type UserPublicResponse = {
  guid: string;
  username: string;
  displayName: string;
  verified: boolean;
  profilePicture?: string;
  following?: UserPublicResponseSmall[];
};

export type UserPublicResponseSmall = {
  guid: string;
  username: string;
  displayName: string;
  verified: boolean;
  profilePicture?: string;
};

export const isUserPublicResponse = (u: unknown): u is UserPublicResponse =>
  hasKeys(u, "guid", "username", "displayName", "verified", "following") &&
  Array.isArray(u.following);

export type UserDetailedResponse = {
  guid: string;
  username: string;
  displayName: string;
  verified?: boolean;
  biography?: string;
  placeOfResidence?: string;
  favoriteDestination?: string;
  memberSince: string;
  followerCount: number;
  posts: PostResponseSmall[];
  userFollowing: boolean;
  profilePicture?: string;
  bannerImage?: string;
};

export const isUserDetailedResponse = (u: unknown): u is UserDetailedResponse =>
  hasKeys(
    u,
    "guid",
    "username",
    "displayName",
    "verified",
    "biography",
    "placeOfResidence",
    "favoriteDestination",
    "memberSince",
    "followerCount",
    "posts",
    "userFollowing",
  ) &&
  Array.isArray(u.posts) &&
  u.posts.every(isPostResponseSmall);

export type UserPutFlavorRequest = {
  username?: string;
  displayName?: string;
  biography?: string;
  placeOfResidence?: string;
  favoriteDestination?: string;
};

export type UserUploadRequest = {
  ProfilePicture: File | null;
  BannerImage: File | null;
};

// ANCHOR POST SECTION

export type PostResponse = {
  title: string;
  description: string;
  author: UserPublicResponseSmall;
  createdAt: string;
  startDate: string;
  endDate: string;
  likesCount: number;
  guid: string;
  days: PostDay[];
  userLiked: boolean;
  commentsCount: number;
  comments: PostCommentResponse[];
  userCommented: boolean;
  pictures: string[];
  places: Place[];
  routes: PostRoute[];
};

export type PostResponseSmall = {
  title: string;
  description: string;
  author: UserPublicResponseSmall;
  createdAt: string;
  startDate: string;
  endDate: string;
  likesCount: number;
  guid: string;
  userLiked: boolean;
  commentsCount: number;
  picture?: string;
};

export type PostCommentResponse = {
  guid: string;
  author: UserPublicResponseSmall;
  content: string;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  userLiked: boolean;
  isDeleted: boolean;
  comments: PostCommentResponse[];
};

export type DeleteCommentResponse = {
  isDeleted: boolean;
};

export const isDeleteCommentResponse = (
  data: unknown,
): data is DeleteCommentResponse =>
  hasKeys(data, "isDeleted") && typeof data.isDeleted === "boolean";

export const isPostResponse = (p: unknown): p is PostResponse =>
  hasKeys(
    p,
    "guid",
    "title",
    "description",
    "author",
    "createdAt",
    "startDate",
    "endDate",
    "likesCount",
    "days",
    "pictures",
    "places",
    "routes",
    "userLiked",
    "commentsCount",
    "comments",
    "userCommented",
  ) &&
  Array.isArray(p.days) &&
  Array.isArray(p.pictures) &&
  Array.isArray(p.places) &&
  Array.isArray(p.routes) &&
  Array.isArray(p.comments) &&
  p.comments.every(isPostCommentResponse);

export const isPostResponseSmall = (p: unknown): p is PostResponseSmall =>
  hasKeys(
    p,
    "guid",
    "title",
    "description",
    "author",
    "createdAt",
    "startDate",
    "endDate",
    "likesCount",
    "userLiked",
    "commentsCount",
  );

export const isPostCommentResponse = (p: unknown): p is PostCommentResponse =>
  hasKeys(
    p,
    "author",
    "content",
    "createdAt",
    "likesCount",
    "commentsCount",
    "comments",
    "userLiked",
    "isDeleted",
  ) &&
  Array.isArray(p.comments) &&
  p.comments.every(isPostCommentResponse);

export type SearchResponse = {
  users: UserPublicResponseSmall[];
  posts: PostResponseSmall[];
};

export const isSearchResponse = (s: unknown): s is SearchResponse =>
  hasKeys(s, "users", "posts") &&
  Array.isArray(s.users) &&
  Array.isArray(s.posts) &&
  s.posts.every(isPostResponseSmall);

export type CreatePostRequest = {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  days: CreatePostRequestDay[] | [];
  places: Place[];
};

export type CreatePostRequestDay = {
  title: string;
  description: string;
  date: string;
  places: Place[];
};

export type UpdatePostRequest = Omit<CreatePostRequest, "days"> & {
  pictures: string[];
  routes: string[];
  days: (CreatePostRequestDay & { pictures: string[]; routes: string[] })[];
};

export type CommentPostRequest = {
  parent?: string;
  post?: string;
  content: string;
};
