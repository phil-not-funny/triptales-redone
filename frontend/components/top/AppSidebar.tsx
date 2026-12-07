"use client";

import {
  Home,
  Inbox,
  ListPlusIcon,
  LogIn,
  LogOut,
  Search,
  Settings,
  UserPlus,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";
import Image from "next/image";
import useUser from "@/hooks/useUser";
import UserService, {
  USER_NOTIFICATIONS_UPDATED_EVENT,
} from "@/lib/services/userService";
import { NOTIFICATIONS_READ_EVENT } from "@/lib/services/notificationService";
import Avatar from "../low/Avatar";
import LanguageSwitcher from "../low/LanguageSwitcher";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type Category = {
  title: string;
  items: Item[];
};

type Item = {
  title: string;
  url: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  onClick?: () => Promise<void>;
  disabled?: boolean;
  onlyLoggedIn?: boolean;
};

export default function AppSidebar() {
  const { user, loggedIn, refreshUser } = useUser();
  const t = useTranslations("Sidebar");
  const [updatedUnreadCount, setUpdatedUnreadCount] = useState<number | null>(
    null,
  );
  const unreadCount = updatedUnreadCount ?? user?.notifications ?? 0;

  useEffect(() => {
    const refreshAfterRead = () => {
      void refreshUser();
    };
    const updateUnreadCount = (event: Event) => {
      const count = (event as CustomEvent<number>).detail;
      if (typeof count === "number") setUpdatedUnreadCount(count);
    };

    window.addEventListener(NOTIFICATIONS_READ_EVENT, refreshAfterRead);
    window.addEventListener(
      USER_NOTIFICATIONS_UPDATED_EVENT,
      updateUnreadCount,
    );
    return () => {
      window.removeEventListener(NOTIFICATIONS_READ_EVENT, refreshAfterRead);
      window.removeEventListener(
        USER_NOTIFICATIONS_UPDATED_EVENT,
        updateUnreadCount,
      );
    };
  }, [refreshUser]);

  const navItems: Item[] = [
    { title: t("home"), url: "/", icon: Home },
    { title: t("search"), url: "/search", icon: Search },
    { title: t("inbox"), url: "/inbox", icon: Inbox, onlyLoggedIn: true },
    {
      title: t("newPost"),
      url: "/post/new",
      icon: ListPlusIcon,
      onlyLoggedIn: true,
    },
    {
      title: t("settings"),
      url: "/settings",
      icon: Settings,
      onlyLoggedIn: true,
    },
  ];

  const authItems: Item[] = [
    { title: t("login"), url: "/landing/login", icon: LogIn },
    { title: t("signup"), url: "/landing/signup", icon: UserPlus },
  ];

  const unAuthItems: Item[] = [
    {
      title: t("logout"),
      url: "/landing",
      icon: LogOut,
      onClick: async () => {
        await UserService.logout();
      },
    },
  ];

  const categories: Category[] = [
    {
      title: t("navigation"),
      items: navItems.filter((item) => !item.onlyLoggedIn || loggedIn),
    },
    {
      title: t("authentication"),
      items: loggedIn ? unAuthItems : authItems,
    },
  ];

  return (
    <Sidebar className="border-sidebar-border bg-sidebar text-sidebar-foreground">
      <SidebarHeader className="border-sidebar-border flex items-center justify-between border-b px-4 py-6">
        <div className="flex items-center gap-3">
          <Image
            src={"/images/triptales_logo.png"}
            width={200}
            height={200}
            alt="TripTales Logo"
            className="h-10 w-10 transition-transform duration-300 hover:scale-105"
          />
          <h1 className="text-sidebar-foreground text-xl font-semibold tracking-wide md:text-2xl">
            TripTales
          </h1>
        </div>
      </SidebarHeader>

      <SidebarContent className="py-6">
        {categories.map((category) => (
          <SidebarGroup key={category.title}>
            <SidebarGroupLabel className="text-sidebar-foreground/70 px-4 text-sm font-medium">
              {category.title}
            </SidebarGroupLabel>
            <SidebarContent>
              <SidebarMenu>
                {category.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      variant={"outline"}
                      className="text-sidebar-foreground w-full justify-start transition-colors duration-200"
                      disabled={item.disabled}
                      asChild
                    >
                      <Link href={item.url} onClick={item.onClick}>
                        <item.icon className="mr-3 h-5 w-5" />
                        <span>{item.title}</span>
                        {item.url === "/inbox" && unreadCount > 0 && (
                          <SidebarMenuBadge
                            className="bg-primary text-primary-foreground"
                            aria-label={t("unreadCount", {
                              count: unreadCount,
                            })}
                          >
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </SidebarMenuBadge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarContent>
          </SidebarGroup>
        ))}
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/70 px-4 text-sm font-medium">
            {t("language")}
          </SidebarGroupLabel>
          <SidebarContent>
            <LanguageSwitcher asSideBarItem />
          </SidebarContent>
        </SidebarGroup>
      </SidebarContent>
      {user && (
        <SidebarFooter className="border-sidebar-border bg-sidebar border-t px-4 py-6">
          <Link
            href={`/user/${user.username}`}
            className="hover:bg-sidebar-accent flex items-center justify-between rounded-lg p-2 transition-colors duration-150"
          >
            <div className="flex items-center gap-3">
              <Avatar user={user} />
              <div>
                <p className="text-sidebar-foreground text-sm font-medium">
                  {user.displayName}
                </p>
                <p className="text-sidebar-foreground/70 text-xs">
                  @{user.username}
                </p>
              </div>
            </div>
          </Link>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
