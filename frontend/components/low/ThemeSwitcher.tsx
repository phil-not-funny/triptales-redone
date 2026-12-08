"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { SidebarMenuButton } from "../ui/sidebar";
import { Button } from "../ui/button";

export default function ThemeSwitcher({
  minimal = false,
  asSideBarItem = false,
}: {
  minimal?: boolean;
  asSideBarItem?: boolean;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations("Sidebar");

  const components = {
    btn: Button,
    sBtn: SidebarMenuButton,
  };

  const DynamicButton = asSideBarItem ? components.sBtn : components.btn;

  return (
    <DynamicButton
      variant="outline"
      className="text-sidebar-foreground justify-start transition-colors duration-200"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Moon className={`h-5 w-5 dark:hidden ${minimal ? "mr-0" : "mr-3"}`} />
      <Sun
        className={`hidden h-5 w-5 dark:block ${minimal ? "mr-0" : "mr-3"}`}
      />
      {!minimal && (
        <>
          <span className="dark:hidden">{t("darkMode")}</span>
          <span className="hidden dark:inline">{t("lightMode")}</span>
        </>
      )}
    </DynamicButton>
  );
}
