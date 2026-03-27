import { useEffect, useRef, useState, useCallback } from "react";

interface ScrollRevealOptions {
  threshold?: number;
  delay?: number;
  direction?: "up" | "left" | "right";
  once?: boolean;
}

export function useScrollReveal({
  threshold = 0.15,
  delay = 0,
  direction = "up",
  once = true,
}: ScrollRevealOptions = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Check if prefers-reduced-motion is set
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (delay > 0) {
            setTimeout(() => setIsVisible(true), delay);
          } else {
            setIsVisible(true);
          }
          if (once) observer.unobserve(el);
        }
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, delay, once]);

  const dirClass =
    direction === "left"
      ? "scroll-reveal scroll-reveal-left"
      : direction === "right"
      ? "scroll-reveal scroll-reveal-right"
      : "scroll-reveal";

  const className = `${dirClass}${isVisible ? " revealed" : ""}`;

  return { ref, isVisible, className };
}

/**
 * Helper: generates staggered scroll reveal props for a list of items.
 * Usage: items.map((item, i) => { const sr = useStaggerReveal(i, 100); ... })
 */
export function useStaggerReveal(
  index: number,
  staggerMs: number = 100,
  options: Omit<ScrollRevealOptions, "delay"> = {}
) {
  return useScrollReveal({ ...options, delay: index * staggerMs });
}
