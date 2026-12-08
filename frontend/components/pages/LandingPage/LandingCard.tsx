import LanguageSwitcher from "@/components/low/LanguageSwitcher";
import ThemeSwitcher from "@/components/low/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Home } from "lucide-react";
import Link from "next/link";

export default function LandingCard({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className="bg-card mx-2 flex w-full items-center justify-center p-4 pt-8 md:basis-1/2">
      <CardHeader className="w-full">
        <CardTitle className="font-title text-primary-dark! border-primary-light border-b pb-2 text-center text-3xl uppercase">
          {title}
        </CardTitle>
        <CardDescription className="text-center">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex w-full flex-col items-center justify-center gap-4">
        {children}
      </CardContent>
      <CardAction className="flex flex-row gap-2">
        <Link href="/">
          <Button variant="outline">
            <Home />
          </Button>
        </Link>
        <LanguageSwitcher minimal />
        <ThemeSwitcher minimal />
      </CardAction>
    </Card>
  );
}
