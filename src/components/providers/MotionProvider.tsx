"use client";

import { useEffect, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";

let hasHydrated = false;
let lastPath: string | null = null;
let lastDepth = 0;
let isPopNavigation = false;

export function getRouteDepth(pathname: string): number {
  if (pathname === "/") return 0;
  if (
    pathname === "/favorites" ||
    pathname === "/map" ||
    pathname === "/my-listings" ||
    pathname === "/tariffs" ||
    pathname === "/admin"
  ) {
    return 1;
  }
  if (/^\/my-listings\/[^/]+\/edit/.test(pathname)) {
    return 3;
  }
  return 2;
}

export function resolveTransitionDirection(pathname: string): "initial" | "forward" | "back" {
  const depth = getRouteDepth(pathname);

  if (!hasHydrated || lastPath === null) {
    hasHydrated = true;
    lastPath = pathname;
    lastDepth = depth;
    return "initial";
  }

  if (lastPath === pathname) {
    return "initial";
  }

  const direction: "forward" | "back" =
    isPopNavigation || depth < lastDepth ? "back" : "forward";

  isPopNavigation = false;
  lastPath = pathname;
  lastDepth = depth;
  return direction;
}

export function MotionProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    hasHydrated = true;

    const handlePopState = () => {
      isPopNavigation = true;
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
