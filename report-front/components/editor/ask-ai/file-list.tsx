"use client";

import { File, X } from "lucide-react";

interface FileListProps {
  files: Array<{id: string; name: string; content: string}>;
  onRemoveFile: (fileId: string) => void;
}

export function FileList({ files, onRemoveFile }: FileListProps) {
  if (files.length === 0) {
    return null;
  }

  return (
    <div className="px-3 pb-3 bt-2">
      <div className="flex flex-wrap items-center gap-2">
        {files.map((file) => (
          <div
            key={file.id}
            className="relative group flex flex-col items-center justify-center w-16 h-16 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
          >
            <File className="size-5 text-blue-600 dark:text-blue-400 mb-1" />
            <span className="text-[10px] text-blue-700 dark:text-blue-300 text-center leading-tight max-w-full truncate px-1">
              {file.name.length > 8 ? file.name.substring(0, 8) + '...' : file.name}
            </span>
            <button
              onClick={() => onRemoveFile(file.id)}
              className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              title={`移除文件 ${file.name}`}
            >
              <X className="size-2.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}