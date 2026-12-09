"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { APPLE_EASE } from "@/lib/motion";
import { createClient } from "@/lib/supabase/client";
import { BoardView } from "@/components/board/BoardView";
import { MapView } from "@/components/map/MapView";
import { MyListingsView } from "@/components/my-listings/MyListingsView";
import { ProfileView } from "@/components/profile/ProfileView";
import { BottomNav, type NavTab } from "@/components/navigation/BottomNav";
import { AuthPromptModal } from "@/components/auth/AuthPromptModal";
import { SectionOnboarding } from "@/components/onboarding/SectionOnboarding";
import { InstallPromptBanner } from "@/components/pwa/InstallPromptBanner";
import { SplashLoader } from "@/components/ui/SplashLoader";

export function AppShell() {
  const [activeTab, setActiveTab] = useState<NavTab>("board");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setIsAuthenticated(Boolean(user));
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session?.user));
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <div className="relative min-h-dvh">
      <SplashLoader />
      <InstallPromptBanner />
      <AnimatePresence mode="wait">
        {activeTab === "board" && (
          <motion.div
            key="board"
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)" }}
            transition={APPLE_EASE}
          >
            <BoardView
              onSelectListing={(listing) => {
                if (!isAuthenticated) {
                  setIsAuthModalOpen(true);
                  return;
                }
                router.push(`/listings/${listing.id}`);
              }}
              hideBottomNav
            />
          </motion.div>
        )}

        {activeTab === "map" && (
          <motion.div
            key="map"
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)" }}
            transition={APPLE_EASE}
          >
            <MapView />
          </motion.div>
        )}

        {activeTab === "my-listings" && (
          <motion.div
            key="my-listings"
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)" }}
            transition={APPLE_EASE}
          >
            <MyListingsView />
          </motion.div>
        )}

        {activeTab === "profile" && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)" }}
            transition={APPLE_EASE}
          >
            <ProfileView />
          </motion.div>
        )}
      </AnimatePresence>

      <SectionOnboarding
        section={activeTab}
        isAuthenticated={isAuthenticated}
      />

      <AuthPromptModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
