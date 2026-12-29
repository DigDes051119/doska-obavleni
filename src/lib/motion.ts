import type { Transition } from "framer-motion";

/** Authentic Apple UIKit deceleration curve */
export const IOS_BEZIER = [0.32, 0.72, 0, 1] as const;

/** Smooth non-bouncing deceleration curve for sheets, cards, and layout transitions */
export const APPLE_SPRING: Transition = {
  duration: 0.4,
  ease: [0.22, 1, 0.36, 1],
};

/** Snappy non-bouncing curve for segmented controls, bottom bar pills, and taps */
export const APPLE_SNAPPY: Transition = {
  duration: 0.32,
  ease: [0.22, 1, 0.36, 1],
};

/** Gentle deceleration curve for page/tab fade transitions */
export const APPLE_EASE: Transition = {
  duration: 0.36,
  ease: [0.22, 1, 0.36, 1],
};

/** GPU-only iOS push/pop route transition */
export const IOS_PAGE_TRANSITION: Transition = {
  duration: 0.28,
  ease: [0.32, 0.72, 0, 1],
};

/** Crisp GPU-only iOS tab transition */
export const IOS_TAB_TRANSITION: Transition = {
  duration: 0.2,
  ease: [0.32, 0.72, 0, 1],
};

/** Non-wobbly iOS spring for segmented pills & interactive indicators */
export const IOS_SPRING: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 36,
  mass: 0.9,
};

/** Subtle native tap feedback */
export const IOS_TAP = { scale: 0.965 };
