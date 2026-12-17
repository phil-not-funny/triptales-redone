import DynamicPostComments from "@/components/low/DynamicPostComments";
import Post from "@/components/low/Post";
import Sorry from "@/components/low/Sorry";
import PageHead from "@/components/top/PageHead";
import PostService from "@/lib/services/postService";
import { IMAGE_URL } from "@/lib/config";
import type { Metadata } from "next";
import { getTranslations } from 'next-intl/server';
import { cache } from "react";

interface UserPageProps {
  params: Promise<{ guid: string }>;
}

export const revalidate = 60;

// generateMetadata and the page both need the post, cache() makes it one request.
const getPost = cache(async (guid: string) => (await PostService.getPost(guid)).data);

const MAX_PREVIEW_LENGTH = 200;

// shortcut: strips only common markdown syntax, use a real parser if previews show leftovers
const toPreviewText = (markdown: string): string => {
  const text = markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > MAX_PREVIEW_LENGTH
    ? `${text.slice(0, MAX_PREVIEW_LENGTH).trimEnd()}…`
    : text;
};

export async function generateMetadata({ params }: UserPageProps): Promise<Metadata> {
  const post = await getPost((await params).guid);
  if (!post) return {};

  const description = toPreviewText(post.description);
  const picture = [...post.pictures, ...post.days.flatMap((day) => day.pictures)].at(0);

  return {
    title: `${post.title} | Triptales`,
    description,
    openGraph: {
      type: "article",
      siteName: "Triptales",
      title: post.title,
      description,
      images: picture && `${IMAGE_URL}/${picture}`,
    },
  };
}

export default async function PostPage({ params }: UserPageProps) {
  const { guid } = await params;
  const t = await getTranslations("Sorry");

  const post = await getPost(guid);

  return !post ? (
    <Sorry>{t("postNotFound")}</Sorry>
  ) : (
    <PageHead className="gap-6 md:pt-12">
      <Post embed={false} post={post} />
      <DynamicPostComments post={post} />
    </PageHead>
  );
}
