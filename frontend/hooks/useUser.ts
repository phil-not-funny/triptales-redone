import { useCallback, useEffect, useState } from "react";
import UserService from "@/lib/services/userService";
import { UserPrivateResponse } from "@/types/RequestTypes";

export default function useUser() {
  const [user, setUser] = useState<UserPrivateResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const res = await UserService.me();
    if (res) setUser(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    UserService.me().then((res) => {
      setUser(res ?? null);
      setLoading(false);
    });
  }, []);

  return {
    user,
    loggedIn: !!user,
    isAdmin: user?.role === "Admin",
    loading,
    refreshUser,
  };
}
