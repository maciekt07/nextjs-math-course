"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { Check } from "@/components/animate-ui/icons/check";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { APP_NAME } from "@/lib/constants/site";

type Reason = {
  title: string;
  description: string;
};

const reasons: Reason[] = [
  {
    title: "Interactive Learning",
    description:
      "Watch videos, take quizzes, and explore free previews — everything designed to keep you engaged while learning.",
  },
  {
    title: "Made for Math",
    description:
      "Full math rendering for clear formulas and clean explanations — no messy screenshots or unreadable text.",
  },
  {
    title: "Built by a Student",
    description:
      "Created by someone who actually understands what makes math hard — and how to make it click.",
  },
];

export function WhyChoose() {
  return (
    <section className="border-y bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-20 lg:py-24">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Why Choose {APP_NAME}?
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            It's not just another course platform. Here's what makes this one
            different.
          </p>
        </div>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {reasons.map((reason, idx) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: safe
            <WhyChooseCard key={idx} reason={reason} idx={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyChooseCard({ reason, idx }: { reason: Reason; idx: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <motion.div
      ref={ref}
      initial={
        prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }
      }
      animate={
        prefersReducedMotion
          ? { opacity: 1, y: 0 }
          : isInView
            ? { opacity: 1, y: 0 }
            : {}
      }
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : {
              duration: 0.6,
              ease: [0.22, 1, 0.36, 1],
              delay: idx * 0.16,
            }
      }
      className="space-y-3"
    >
      <div className="flex gap-3">
        <motion.div
          initial={
            prefersReducedMotion
              ? { scale: 1, opacity: 1 }
              : { scale: 0.6, opacity: 0 }
          }
          animate={
            prefersReducedMotion
              ? { scale: 1, opacity: 1 }
              : isInView
                ? { scale: 1, opacity: 1 }
                : {}
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : {
                  type: "spring",
                  stiffness: 300,
                  damping: 20,
                  delay: idx * 0.15 + 0.2,
                }
          }
        >
          <Check
            animate={prefersReducedMotion ? false : isInView}
            className="size-6 flex-shrink-0 text-primary mt-0.5"
          />
        </motion.div>
        <h3 className="font-semibold">{reason.title}</h3>
      </div>
      <p className="text-sm text-muted-foreground">{reason.description}</p>
    </motion.div>
  );
}
