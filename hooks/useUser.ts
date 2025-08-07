/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { User } from "@/types";

/**
 * JoinAI Vibe Coding v5.0 - 简化的用户管理Hook
 * v4.0.0移除了JWT认证系统，改为会话管理
 * 此Hook保持向后兼容，但不再处理实际的用户认证
 */
export const useUser = (initialData?: {
  user: User | null;
  errCode: number | null;
}) => {
  const router = useRouter();

  // 简化的用户状态管理，不再依赖认证
  const { data: { user, errCode } = { user: null, errCode: null }, isLoading } =
    useQuery({
      queryKey: ["user.me"],
      queryFn: async () => {
        // v5.0: 返回默认用户状态，无需认证
        return {
          user: {
            id: "anonymous",
            fullname: "Anonymous User",
            avatarUrl: "",
            name: "Anonymous User",
            isPro: false,
            isLocalUse: true
          } as User,
          errCode: null
        };
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      retry: false,
      initialData: initialData || {
        user: {
          id: "anonymous",
          fullname: "Anonymous User",
          avatarUrl: "",
          name: "Anonymous User",
          isPro: false,
          isLocalUse: true
        } as User,
        errCode: null
      },
    });

  // 保持API兼容性的空函数
  const openLoginWindow = async () => {
    // v5.0: 无需登录，直接跳转到项目页面
    router.push("/projects/new");
  };

  const loginFromCode = async (code: string) => {
    // v5.0: 无需实际登录处理
    console.log("v5.0: 认证已移除，跳过登录处理");
  };

  const logout = async () => {
    // v5.0: 无需实际登出处理
    router.push("/");
  };

  return {
    user,
    errCode,
    loading: false, // v5.0: 无认证加载状态
    openLoginWindow,
    loginFromCode,
    logout,
  };
};
