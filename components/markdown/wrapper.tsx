"use client";

import type React from "react";
import { cn } from "@/lib/ui";
import { useSettingsStore } from "@/stores/settings-store";

export function MarkdownWrapper({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const coloredMarkdown = useSettingsStore((state) => state.coloredMarkdown);
  const largeMath = useSettingsStore((state) => state.largeMath);

  return (
    <div
      className={cn(
        "prose dark:prose-invert max-w-none wrap-break-word",
        coloredMarkdown && "colored-markdown marker:text-primary",
        largeMath && "large-math",
        className,
      )}
    >
      {children}
    </div>
  );
}
