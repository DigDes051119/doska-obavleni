"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { IOS_BEZIER, IOS_PAGE_TRANSITION } from "@/lib/motion";
import { resolveTransitionDirection } from "@/components/providers/MotionProvider";

export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const [direction] = useState<"initial" | "forward" | "back">(() =>
    resolveTransitionDirection(pathname)
  );
  const [isSettled, setIsSettled] = useState(direction === "initial");

  // Keep root `/` strictly transform-free so fixed TopHeader & BottomNav stay pinned to the viewport
  if (pathname === "/") {
    return (
      <motion.div
        initial={direction === "initial" ? false : { opacity: 0.25 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22, ease: IOS_BEZIER }}
      >
        {children}
      </motion.div>
    );
  }

  if (direction === "initial") {
    return <>{children}</>;
  }

  const initialProps =
    direction === "back"
      ? { opacity: 0.35, x: -18 }
      : { opacity: 0, x: 24 };

  return (
    <motion.div
      initial={initialProps}
      animate={{ opacity: 1, x: 0 }}
      transition={IOS_PAGE_TRANSITION}
      onAnimationComplete={() => setIsSettled(true)}
      style={isSettled ? undefined : { willChange: "transform, opacity" }}
    >
      {children}
    </motion.div>
  );
}
