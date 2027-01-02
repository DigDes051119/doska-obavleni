"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { IOS_BEZIER } from "@/lib/motion";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseAuthCookie } from "@/lib/in-app-browser";
import { BoardView } from "@/components/board/BoardView";
import { FavoritesClient } from "@/components/favorites/FavoritesClient";
import { MapView } from "@/components/map/MapView";
import { MyListingsView } from "@/components/my-listings/MyListingsView";
import { ProfileView } from "@/components/profile/ProfileView";
import { BottomNav, type NavTab } from "@/components/navigation/BottomNav";
import { SectionOnboarding } from "@/components/onboarding/SectionOnboarding";
import { InstallPromptBanner } from "@/components/pwa/InstallPromptBanner";
import { SplashLoader } from "@/components/ui/SplashLoader";
import type { CatalogCounts, CategoryCountsByCatalog } from "@/lib/seo";
import type { Category, ListingWithDetails } from "@/types/database";

interface AppShellProps {
  initialTab?: NavTab;
  initialListings?: ListingWithDetails[];
  initialCategories?: Category[];
  initialCatalogCounts?: CatalogCounts;
  initialCategoryCountsByCatalog?: CategoryCountsByCatalog;
  skipSplash?: boolean;
  seoFooter?: ReactNode;
}

export function AppShell({
  initialTab = "board",
  initialListings,
  initialCategories,
  initialCatalogCounts,
  initialCategoryCountsByCatalog,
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
    if (hasSupabaseAuthCookie()) {
      supabase.auth.getUser().then(({ data: { user } }) => {
        setIsAuthenticated(Boolean(user));
      });
    }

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
      <motion.div
        key={activeTab}
        initial={{ opacity: 0.15 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15, ease: IOS_BEZIER }}
      >
        {activeTab === "board" && (
          <BoardView
            initialListings={initialListings}
            initialCategories={initialCategories}
            initialCatalogCounts={initialCatalogCounts}
            initialCategoryCountsByCatalog={initialCategoryCountsByCatalog}
            seoFooter={seoFooter}
            onSelectListing={(listing) => {
              router.push(`/listings/${listing.id}`);
            }}
            hideBottomNav
          />
        )}

        {activeTab === "favorites" && <FavoritesClient embedded />}

        {activeTab === "map" && <MapView />}

        {activeTab === "my-listings" && <MyListingsView />}

        {activeTab === "profile" && <ProfileView />}
      </motion.div>

      <SectionOnboarding
        section={activeTab}
        isAuthenticated={isAuthenticated}
      />

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
