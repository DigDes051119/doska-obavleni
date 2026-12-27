"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ListingCard } from "@/components/board/ListingCard";
import { AuthPromptModal } from "@/components/auth/AuthPromptModal";
import type { ListingWithDetails } from "@/types/database";

interface CategoryFeedClientProps {
  listings: ListingWithDetails[];
}

export function CategoryFeedClient({ listings }: CategoryFeedClientProps) {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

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

  if (listings.length === 0) {
    return (
      <div className="bg-white rounded-[28px] p-[28px] text-center space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
        <img
          src="/illustrations/empty-board.jpg"
          alt="Пока пусто"
          className="size-[136px] mx-auto object-contain rounded-[20px]"
        />
        <div className="space-y-[4px]">
          <p className="text-[18px] font-semibold text-[#323232]">
            В этой категории пока нет объявлений
          </p>
          <p className="text-[14px] text-[#8a94a6]">
            Посмотрите все предложения родителей и специалистов на главной доске
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center h-[42px] px-[20px] rounded-full bg-[#007de4] text-white text-[15px] font-medium"
        >
          Смотреть все объявления
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-[7px] md:gap-[14px]">
        {listings.map((item, idx) => (
          <ListingCard
            key={item.id}
            listing={item}
            index={idx}
            onSelect={(selected) => {
              if (!isAuthenticated) {
                setIsAuthModalOpen(true);
                return;
              }
              router.push(`/listings/${selected.id}`);
            }}
          />
        ))}
      </div>

      <AuthPromptModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </>
  );
}
