import type { MotionProps } from "motion/react";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

/**
 * Applies reduced-motion preferences to motion props.
 * When reduced motion is preferred, entrance animations are disabled.
 */
export function useHeroIntro(props: MotionProps): MotionProps {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (prefersReducedMotion) {
    return {
      ...props,
      initial: props.animate,
      animate: undefined,
      transition: undefined,
    };
  }

  return props;
}
