import { HtmlHistory } from "@/types";
import { Button } from "@/components/ui/button";
import { MdAdd } from "react-icons/md";

import { useUser } from "@/hooks/useUser";

export function Footer({
  onReset,
}: {
  onReset: () => void;
  htmlHistory?: HtmlHistory[];
  setHtml: (html: string) => void;
}) {
  const { user } = useUser();

  return (
    <footer className="border-t bg-slate-200 border-slate-300 dark:bg-neutral-950 dark:border-neutral-800 px-3 py-2 flex items-center justify-between sticky bottom-0 z-20">
      <div className="flex items-center gap-2">
        {user &&
          (user?.isLocalUse ? (
            <>
              <div className="max-w-max bg-amber-500/10 rounded-full px-3 py-1 text-amber-500 border border-amber-500/20 text-sm font-semibold">
                Local Usage
              </div>
            </>
          ) : (
            <div className="text-sm text-neutral-600">
              JoinAI Vibe Coding v4.0.0
            </div>
          ))}
        {user && <p className="text-neutral-700">|</p>}
        <Button size="sm" variant="secondary" onClick={onReset}>
          <MdAdd className="text-sm" />
          New <span className="max-lg:hidden">Project</span>
        </Button>
      </div>
      <div className="flex justify-end items-center gap-2.5"></div>
    </footer>
  );
}
