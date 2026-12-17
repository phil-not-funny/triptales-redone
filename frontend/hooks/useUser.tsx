"use client";

import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import UserService from "@/lib/services/userService";
import { UserPrivateResponse } from "@/types/RequestTypes";

type UserState = {
  user: UserPrivateResponse | null;
  refreshUser: () => Promise<void>;
};

const UserContext = createContext<UserState | null>(null);

/** Loads the logged-in user once for all components below, and again on every page change. */
export function UserProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<UserPrivateResponse | null>(null);
  const pathname = usePathname();

  const refreshUser = useCallback(
    () => UserService.me().then((res) => setUser(res)),
    [],
  );

  // Page changes keep the unread count current and notice an expired login.
  useEffect(() => {
    void refreshUser();
  }, [refreshUser, pathname]);

  return (
    <UserContext.Provider value={{ user, refreshUser }}>
      {children}
    </UserContext.Provider>
  );
}

export default function useUser() {
  const context = useContext(UserContext);
  if (!context) throw new Error("useUser must be used within a UserProvider");

  return {
    ...context,
    loggedIn: !!context.user,
    isAdmin: context.user?.role === "Admin",
  };
}
