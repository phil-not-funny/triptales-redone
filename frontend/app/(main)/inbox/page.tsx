import LoginRequired from "@/components/low/LoginRequired";
import InboxPage from "@/components/pages/InboxPage/InboxPage";
import PageHead from "@/components/top/PageHead";
import UserService from "@/lib/services/userService";
import { getTranslations } from "next-intl/server";

export default async function InboxRoute() {
  if (!(await UserService.me())) return <LoginRequired />;

  const t = await getTranslations("Inbox");

  return (
    <PageHead
      className="flex min-h-screen w-full flex-col items-center px-4"
      headingStyle="centered"
      title={t("title")}
      spaced
    >
      <InboxPage />
    </PageHead>
  );
}
