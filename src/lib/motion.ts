import type { Transition } from "framer-motion";

/** Smooth Apple-like spring for sheets, cards, and layout transitions */
export const APPLE_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 32,
  mass: 0.85,
};

/** Snappy spring for segmented controls, bottom bar pills, and micro-interactions */
export const APPLE_SNAPPY: Transition = {
  type: "spring",
  stiffness: 500,
  damping: 36,
  mass: 0.7,
};

/** Gentle deceleration curve for page/tab crossfades */
export const APPLE_EASE: Transition = {
  duration: 0.24,
  ease: [0.22, 1, 0.36, 1],
};
