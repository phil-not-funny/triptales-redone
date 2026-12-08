"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { SidebarMenuButton } from "../ui/sidebar";

export default function ThemeSwitcher() {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations("Sidebar");

  return (
    <SidebarMenuButton
      variant="outline"
      className="text-sidebar-foreground w-full justify-start transition-colors duration-200"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Moon className="mr-3 h-5 w-5 dark:hidden" />
      <Sun className="mr-3 hidden h-5 w-5 dark:block" />
      <span className="dark:hidden">{t("darkMode")}</span>
      <span className="hidden dark:inline">{t("lightMode")}</span>
    </SidebarMenuButton>
  );
}
