import type { Transition } from "framer-motion";

/** Smooth non-bouncing deceleration curve for sheets, cards, and layout transitions */
export const APPLE_SPRING: Transition = {
  duration: 0.26,
  ease: [0.22, 1, 0.36, 1],
};

/** Snappy non-bouncing curve for segmented controls, bottom bar pills, and taps */
export const APPLE_SNAPPY: Transition = {
  duration: 0.2,
  ease: [0.22, 1, 0.36, 1],
};

/** Gentle deceleration curve for page/tab blur-fade transitions */
export const APPLE_EASE: Transition = {
  duration: 0.22,
  ease: [0.22, 1, 0.36, 1],
};
