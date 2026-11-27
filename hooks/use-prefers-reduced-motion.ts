import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

let mediaQueryList: MediaQueryList | null = null;

function getMediaQueryList(): MediaQueryList {
  mediaQueryList ??= window.matchMedia(QUERY);
  return mediaQueryList;
}

function subscribe(onChange: () => void): () => void {
  const list = getMediaQueryList();
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

const getSnapshot = (): boolean => getMediaQueryList().matches;

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
