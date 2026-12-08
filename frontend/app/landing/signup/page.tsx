import { RegisterForm } from "@/components/forms/RegisterForm";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowLeftIcon } from "@heroicons/react/24/solid";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import LandingCard from "@/components/pages/LandingPage/LandingCard";

export default async function Signup() {
  const t = await getTranslations("Forms.RegisterForm");
  const tCommon = await getTranslations("Common");

  return (
    <LandingCard title={t("title")} description={t("description")}>
      <RegisterForm />
      <Link href={"/landing"}>
        <Button variant={"outline"}>
          <ArrowLeftIcon /> {tCommon("back")}
        </Button>
      </Link>
    </LandingCard>
  );
}
