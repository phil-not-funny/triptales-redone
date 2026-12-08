"use client";

import { Globe, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { cn, setLocaleCookie } from "@/lib/utils";
import { SidebarMenuButton } from "../ui/sidebar";
import { LANGUAGES } from "@/i18n/utils";

export default function LanguageSwitcher({
  asSideBarItem = false,
  minimal: minimal = false,
}: {
  asSideBarItem?: boolean;
  minimal?: boolean;
}) {
  const router = useRouter();
  const currentLocale = useLocale();
  const t = useTranslations("Sidebar");
  const [isChanging, setIsChanging] = useState(false);
  const [open, setOpen] = useState(false);

  const changeLanguage = async (locale: string) => {
    if (locale === currentLocale || isChanging) {
      setOpen(false);
      return;
    }
    setIsChanging(true);
    const available = await import(`@/messages/${locale}.json`).then(
      () => true,
      () => false,
    );
    if (!available) {
      toast.error(t("languageUnavailable"));
      setIsChanging(false);
      return;
    }
    setLocaleCookie(locale);
    setOpen(false);
    router.refresh();

    setTimeout(() => {
      setIsChanging(false);
    }, 100);
  };

  const currentLanguage =
    LANGUAGES.find((lang) => lang.code === currentLocale) || LANGUAGES[0];

  const components = {
    btn: Button,
    sBtn: SidebarMenuButton,
  };

  const DynamicButton = asSideBarItem ? components.sBtn : components.btn;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <DynamicButton
          variant="outline"
          className={cn(
            "justify-start transition-colors duration-200",
            asSideBarItem ? "text-sidebar-foreground" : "text-foreground",
          )}
          disabled={isChanging}
        >
          <currentLanguage.flag
            className={`h-5 w-5 ${minimal ? "mr-0" : "mr-3"}`}
          />
          {!minimal && (
            <span>
              {t("language")}: {currentLanguage.name}
            </span>
          )}
        </DynamicButton>
      </PopoverTrigger>
      <PopoverContent align="center" className="w-fit p-2">
        <div className="flex flex-col gap-1">
          {LANGUAGES.map((language) => (
            <Button
              variant="ghost"
              size="sm"
              key={language.code}
              onClick={() => changeLanguage(language.code)}
              className={cn(
                "justify-start",
                currentLocale === language.code
                  ? "bg-accent text-accent-foreground font-medium"
                  : "",
              )}
            >
              <span className="text-lg">
                <language.flag />
              </span>
              <span>{language.name}</span>
              {currentLocale === language.code ? (
                <Check className="h-4 w-4" />
              ) : (
                <span className="w-4" />
              )}
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
