"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BoardView } from "@/components/board/BoardView";
import { MyListingsView } from "@/components/my-listings/MyListingsView";
import { ProfileView } from "@/components/profile/ProfileView";
import { BottomNav, type NavTab } from "@/components/navigation/BottomNav";

export function AppShell() {
  const [activeTab, setActiveTab] = useState<NavTab>("board");
  const router = useRouter();

  return (
    <div className="relative min-h-dvh">
      <AnimatePresence mode="wait">
        {activeTab === "board" && (
          <motion.div
            key="board"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <BoardView
              onSelectListing={(listing) => router.push(`/listings/${listing.id}`)}
              hideBottomNav
            />
          </motion.div>
        )}

        {activeTab === "my-listings" && (
          <motion.div
            key="my-listings"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <MyListingsView />
          </motion.div>
        )}

        {activeTab === "profile" && (
          <motion.div
            key="profile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <ProfileView />
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
