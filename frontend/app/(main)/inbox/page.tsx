import LoginRequired from "@/components/low/LoginRequired";
import InboxPage from "@/components/pages/InboxPage/InboxPage";
import PageHead from "@/components/top/PageHead";
import UserService from "@/lib/services/userService";

export default async function InboxRoute() {
  if (!(await UserService.me())) return <LoginRequired />;

  return (
    <PageHead className="pt-24">
      <div className="flex min-h-screen w-full flex-col items-center gap-6 px-4 pb-16">
        <InboxPage />
      </div>
    </PageHead>
  );
}
