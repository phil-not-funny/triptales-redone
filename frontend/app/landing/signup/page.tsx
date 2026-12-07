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
import { getTranslations } from 'next-intl/server';

export default async function Signup() {
  const t = await getTranslations("Forms.RegisterForm");
  const tCommon = await getTranslations("Common");

  return (
    <div className="z-20 flex h-full w-full items-center justify-center">
      <Card className="flex items-center justify-center bg-card p-4 py-8 md:basis-1/2">
        <CardHeader className="w-full">
          <CardTitle className="font-title text-primary-dark! border-primary-light border-b pb-2 text-center text-3xl uppercase">
            {t("title")}
          </CardTitle>
          <CardDescription className="text-center">
            {t("description")}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex w-full flex-col items-center justify-center gap-4">
          <RegisterForm />
          <Link href={"/landing"}>
            <Button variant={"outline"}>
              <ArrowLeftIcon /> {tCommon("back")}
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
