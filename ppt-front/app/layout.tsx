import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { Inter } from "next/font/google";
import AppContext from "@/components/contexts/app-context";
import TanstackProvider from "@/components/providers/tanstack-query-provider";
import { Toaster } from "@/components/ui/sonner";
import MY_TOKEN_KEY from "@/lib/get-cookie-name";
import { apiServer } from "@/lib/api";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "聚智氛围编程 | PPT助手",
  description:
    "聚智氛围编程助手-PPT助手。",
  openGraph: {
    title: "聚智 | 氛围编程助手",
    description:
      "人人都是 AI 编程专家",
    images: [
      {
        url: "/agentV2/general-agent/ppt/logo.png",
        width: 1200,
        height: 630,
      },
    ],
  },
  icons: {
    icon: "/agentV2/general-agent/ppt/logo.png",
    shortcut: "/agentV2/general-agent/ppt/logo.png",
    apple: "/agentV2/general-agent/ppt/logo.png",
  },
};

async function getMe() {
  const cookieStore = await cookies();
  const token = cookieStore.get(MY_TOKEN_KEY())?.value;
  if (!token) return { user: null, errCode: null };
  try {
    const res = await apiServer.get("/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return { user: res.data.user, errCode: null };
  } catch (err: any) {
    return { user: null, errCode: err.status };
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const data = await getMe();
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        <TanstackProvider>
          <AppContext me={data}>
            {children}
            <Toaster />
          </AppContext>
        </TanstackProvider>
      </body>
    </html>
  );
}
