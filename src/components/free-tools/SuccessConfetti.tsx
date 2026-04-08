import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";

interface SuccessConfettiProps {
  /** Toggle to true to fire once */
  trigger: boolean;
  /** Particle count, default 80 */
  particleCount?: number;
}

/**
 * Imperative confetti pop, fired exactly once per truthy `trigger` flip.
 * Use to celebrate first successful tool result (e.g. compress complete).
 *
 * Respects prefers-reduced-motion (skips entirely).
 */
export const SuccessConfetti = ({ trigger, particleCount = 80 }: SuccessConfettiProps) => {
  const lastFired = useRef(false);

  useEffect(() => {
    if (!trigger) {
      lastFired.current = false;
      return;
    }
    if (lastFired.current) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    lastFired.current = true;

    confetti({
      particleCount,
      spread: 65,
      origin: { y: 0.6 },
      colors: ["#8b5cf6", "#a78bfa", "#c4b5fd", "#ddd6fe", "#10b981"],
      disableForReducedMotion: true,
    });
  }, [trigger, particleCount]);

  return null;
};
