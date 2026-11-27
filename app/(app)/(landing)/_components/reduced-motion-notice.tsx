"use client";

import { AlertCircle } from "lucide-react";
import { useMounted } from "@/hooks/use-mounted";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

export function ReducedMotionNotice() {
  const mounted = useMounted();
  const prefersReducedMotion = usePrefersReducedMotion();

  if (!mounted || !prefersReducedMotion) return null;

  return (
    <p className="absolute left-1/2 top-2 mt-1 z-10 flex -translate-x-1/2 animate-in items-center gap-1 whitespace-nowrap text-xs text-orange-600 duration-300 fade-in dark:text-orange-400">
      <AlertCircle className="size-3.5" aria-hidden="true" />
      Reduced motion is enabled. Turn it off for the best experience.
    </p>
  );
}
