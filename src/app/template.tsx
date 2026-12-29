"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { IOS_BEZIER } from "@/lib/motion";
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
        initial={direction === "initial" ? false : { opacity: 0.4 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.16, ease: IOS_BEZIER }}
      >
        {children}
      </motion.div>
    );
  }

  if (direction === "initial") {
    return <>{children}</>;
  }

  const isBack = direction === "back";

  return (
    <motion.div
      initial={isBack ? { opacity: 0.3, x: -14 } : { opacity: 0.2, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: isBack ? 0.2 : 0.22, ease: IOS_BEZIER }}
      onAnimationComplete={() => setIsSettled(true)}
      style={isSettled ? undefined : { willChange: "transform, opacity" }}
    >
      {children}
    </motion.div>
  );
}
