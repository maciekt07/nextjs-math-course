"use client";

import { type HTMLMotionProps, motion, useInView } from "motion/react";
import { useRef } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { LIMITS } from "@/lib/constants/limits";

const faqs: { question: string; answer: string }[] = [
  {
    question: "How do I access my purchased courses?",
    answer:
      'Once you purchase a course, it will be immediately available in your account. Simply log in and navigate to "My Courses" to access all your purchased content. You\'ll have lifetime access to the materials.',
  },
  {
    question: "Are there any prerequisites for the courses?",
    answer:
      "Most courses are beginner-friendly. However, check the course description for any specific prerequisites or recommended skill levels.",
  },
  {
    question: "Can I access free lessons before purchasing?",
    answer:
      'Yes! Every course includes free preview lessons so you can experience the teaching style and content quality before buying. Click "See Free Lessons" on any course card.',
  },
  {
    question: "Can I access courses on mobile devices?",
    answer: `Completely! Learn on any phone, tablet, or computer. You can be logged in on up to ${LIMITS.auth.maxSessions} devices at once per account.`,
  },
];

export function FAQ() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const prefersReducedMotion = usePrefersReducedMotion();

  const accordionContentMotionProps: HTMLMotionProps<"div"> =
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.2 },
        };

  return (
    <section
      className="mt-8 sm:mt-16 mb-4 sm:mb-8 px-4 sm:px-6 max-w-4xl mx-auto w-full scroll-mt-24"
      id="faq"
      ref={ref}
    >
      <div className="mb-8 text-left">
        <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
          Frequently Asked Questions
        </h2>
        <p className="mt-2 text-lg text-muted-foreground">
          Everything you need to know about courses
        </p>
      </div>

      <Accordion type="single" collapsible className="space-y-3 w-full">
        {faqs.map((faq, i) => (
          <motion.div
            // biome-ignore lint/suspicious/noArrayIndexKey: safe
            key={i}
            initial={
              prefersReducedMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 20 }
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
                    delay: i * 0.16,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
          >
            <AccordionItem
              value={`item-${i}`}
              className="border border-border rounded-xl bg-muted/40 px-4 shadow-md"
            >
              <AccordionTrigger className="text-left py-4 hover:no-underline [&>svg]:text-muted-foreground cursor-pointer">
                <span className="font-medium">{faq.question}</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-muted-foreground">
                <motion.div {...accordionContentMotionProps}>
                  {faq.answer}
                </motion.div>
              </AccordionContent>
            </AccordionItem>
          </motion.div>
        ))}
      </Accordion>
    </section>
  );
}
