import { getTranslations } from "next-intl/server";
import LandingCard from "@/components/pages/LandingPage/LandingCard";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function Landing() {
  const t = await getTranslations("Landing");

  return (
    <LandingCard title={t("welcomeBack")} description={t("chooseOption")}>
      <Link href={"/landing/login"}>
        <Button variant={"default"}>{t("logIn")}</Button>
      </Link>
      <Link href={"/landing/signup"}>
        <Button variant={"outline"}>{t("signUp")}</Button>
      </Link>
    </LandingCard>
  );
}
