import { PostForm } from "@/components/forms/PostForm";
import PageHead from "@/components/top/PageHead";
import { getTranslations } from "next-intl/server";
import LoginRequired from "@/components/low/LoginRequired";
import UserService from "@/lib/services/userService";

export default async function NewPostPage() {
  if (!(await UserService.me())) return <LoginRequired />;

  const t = await getTranslations("Pages");

  return (
    <PageHead
      className="flex h-full w-full flex-col items-center justify-center"
      headingStyle="centered"
      spaced
      title={t("newPost")}
    >
      <div className="w-full max-w-4xl px-3 md:px-0">
        <PostForm mode="create" />
      </div>
    </PageHead>
  );
}
