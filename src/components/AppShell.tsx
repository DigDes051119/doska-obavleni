"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { IOS_TAB_TRANSITION } from "@/lib/motion";
import { createClient } from "@/lib/supabase/client";
import { BoardView } from "@/components/board/BoardView";
import { FavoritesClient } from "@/components/favorites/FavoritesClient";
import { MapView } from "@/components/map/MapView";
import { MyListingsView } from "@/components/my-listings/MyListingsView";
import { ProfileView } from "@/components/profile/ProfileView";
import { BottomNav, type NavTab } from "@/components/navigation/BottomNav";
import { SectionOnboarding } from "@/components/onboarding/SectionOnboarding";
import { InstallPromptBanner } from "@/components/pwa/InstallPromptBanner";
import { SplashLoader } from "@/components/ui/SplashLoader";
import type { Category, ListingWithDetails } from "@/types/database";

interface AppShellProps {
  initialTab?: NavTab;
  initialListings?: ListingWithDetails[];
  initialCategories?: Category[];
  skipSplash?: boolean;
  seoFooter?: ReactNode;
}

export function AppShell({
  initialTab = "board",
  initialListings,
  initialCategories,
  skipSplash = false,
  seoFooter,
}: AppShellProps) {
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const tabParam = new URLSearchParams(window.location.search).get("tab");
      if (
        tabParam === "board" ||
        tabParam === "favorites" ||
        tabParam === "map" ||
        tabParam === "my-listings" ||
        tabParam === "profile"
      ) {
        setActiveTab(tabParam);
      }
    }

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
    <div className="relative min-h-dvh md:pt-[80px]">
      {!skipSplash && <SplashLoader />}
      <InstallPromptBanner />
      <AnimatePresence mode="wait">
        {activeTab === "board" && (
          <motion.div
            key="board"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={IOS_TAB_TRANSITION}
          >
            <BoardView
              initialListings={initialListings}
              initialCategories={initialCategories}
              seoFooter={seoFooter}
              onSelectListing={(listing) => {
                router.push(`/listings/${listing.id}`);
              }}
              hideBottomNav
            />
          </motion.div>
        )}

        {activeTab === "favorites" && (
          <motion.div
            key="favorites"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={IOS_TAB_TRANSITION}
          >
            <FavoritesClient embedded />
          </motion.div>
        )}

        {activeTab === "map" && (
          <motion.div
            key="map"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={IOS_TAB_TRANSITION}
          >
            <MapView />
          </motion.div>
        )}

        {activeTab === "my-listings" && (
          <motion.div
            key="my-listings"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={IOS_TAB_TRANSITION}
          >
            <MyListingsView />
          </motion.div>
        )}

        {activeTab === "profile" && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={IOS_TAB_TRANSITION}
          >
            <ProfileView />
          </motion.div>
        )}
      </AnimatePresence>

      <SectionOnboarding
        section={activeTab}
        isAuthenticated={isAuthenticated}
      />

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
