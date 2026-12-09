"use client";

import { AnimateIcon } from "@animate-ui/react/icons";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "@/components/animate-ui/icons/external-link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/ui";
import { useSettingsStore } from "@/stores/settings-store";
import { MarkdownWrapper } from "../wrapper";

interface DesmosGraphProps {
  graphUrl: string;
  noEmbed?: boolean;
  title?: string;
  children?: ReactNode;
}

export function DesmosGraph({
  graphUrl,
  noEmbed = false,
  title,
  children,
}: DesmosGraphProps) {
  const desmosForceDarkMode = useSettingsStore(
    (state) => state.desmosForceDarkMode,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState<boolean>(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || shouldLoad) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [shouldLoad]);

  const [baseUrl] = graphUrl.split("?");

  const graphId = baseUrl.split("/").pop() ?? graphUrl;
  const iframeUrl = noEmbed ? graphUrl : `${baseUrl}?embed`;
  const editUrl = baseUrl;
  const forceDarkMode = !noEmbed && desmosForceDarkMode;

  return (
    <div
      className={cn(
        "w-full rounded-2xl border-1 border-border bg-background shadow-sm",
        "flex flex-col overflow-hidden",
      )}
    >
      {(title || children) && (
        <div className="border-b-1 border-border px-3 py-2">
          {title && (
            <h3 className="text-center my-1 mt-2 truncate text-base font-semibold leading-snug">
              {title}
            </h3>
          )}
          {children && (
            <MarkdownWrapper className="m-1 [&>.table-container]:my-3 [&>p]:my-0 [&>p]:text-sm [&>p]:leading-snug [&>p]:text-muted-foreground">
              {children}
            </MarkdownWrapper>
          )}
        </div>
      )}
      <div
        ref={containerRef}
        className="relative w-full h-[400px] sm:h-[500px]"
      >
        {shouldLoad ? (
          <iframe
            title={title || `Desmos Graph: ${graphId}`}
            src={iframeUrl}
            loading="lazy"
            className={cn(
              "block size-full transition-all duration-300",
              forceDarkMode && "dark:[filter:invert(1)_hue-rotate(180deg)]",
            )}
          />
        ) : (
          <div className="size-full flex items-center justify-center bg-background" />
        )}
      </div>
      <div className="border-t-1 border-border p-3">
        <AnimateIcon animateOnHover>
          <Button asChild className="w-full" variant="outline">
            <a
              href={editUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="no-underline"
            >
              Edit Graph on Desmos <ExternalLink size={24} />
            </a>
          </Button>
        </AnimateIcon>
      </div>
    </div>
  );
}
