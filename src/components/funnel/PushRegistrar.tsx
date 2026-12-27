"use client";

import { useEffect } from "react";
import { registerServiceWorker } from "@/lib/push-client";

export function PushRegistrar() {
  useEffect(() => {
    void registerServiceWorker();
  }, []);

  return null;
}
