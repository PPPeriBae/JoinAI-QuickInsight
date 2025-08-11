import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-current-host", request.nextUrl.host);
  return NextResponse.next({ headers });
}

// 修改matcher以包含新的路径前缀
export const config = {
  matcher: ["/agentV2/general-agent/vibe-coding/((?!api|_next/static|_next/image|favicon.ico).*)"],
};