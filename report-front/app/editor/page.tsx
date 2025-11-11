"use client";

import { Suspense } from "react";
import { AppEditor } from "@/components/editor";

export default function PPTEditorPage() {
  return (
    <Suspense fallback={<div className="h-screen w-full flex items-center justify-center">加载中...</div>}>
      <div className="h-screen w-full">
        <AppEditor />
      </div>
    </Suspense>
  );
}
