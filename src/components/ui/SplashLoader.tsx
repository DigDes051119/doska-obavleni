"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function SplashLoader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.sessionStorage.getItem("kido_splash_done")) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      window.sessionStorage.setItem("kido_splash_done", "1");
      setVisible(false);
    }, 1350);

    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(8px)" }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[200] bg-[#e9f0fb] flex flex-col items-center justify-center px-[32px]"
        >
          <motion.img
            src="/kido-logo.svg"
            alt="KIDO DESK"
            initial={{ opacity: 0, scale: 0.88, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="w-[220px] h-auto select-none"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
