"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import {
  UiconEnvelope,
  UiconMarker,
  UiconPhone,
  UiconSignOut,
  UiconUser,
} from "@/components/ui/Uicons";
import { createClient } from "@/lib/supabase/client";
import { ProfileSkeleton } from "@/components/ui/Skeletons";
import type { Profile } from "@/types/database";

export function ProfileView() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadProfile() {
      try {
        const res = await fetch("/api/profile");
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && json.profile) {
            setProfile(json.profile);
            setFullName(json.profile.full_name ?? "");
            setPhone(json.profile.phone ?? "");
            setCity(json.profile.city ?? "");
            return;
          }
        }

        // Fallback: check client-side Supabase session directly
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!cancelled && user) {
          const clientProfile: Profile = {
            id: user.id,
            email: user.email ?? "",
            full_name:
              (user.user_metadata?.full_name as string | undefined) ||
              (user.user_metadata?.name as string | undefined) ||
              "",
            avatar_url:
              (user.user_metadata?.avatar_url as string | undefined) ||
              (user.user_metadata?.picture as string | undefined) ||
              "",
            phone: null,
            city: null,
            created_at: user.created_at,
            updated_at: user.updated_at ?? user.created_at,
          };
          setProfile(clientProfile);
          setFullName(clientProfile.full_name ?? "");
        }
      } catch {
        // Not signed in
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleGoogleLogin() {
    try {
      const supabase = createClient();
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback`,
        },
      });
    } catch {
      alert("Добавьте NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY в .env.local");
    }
  }

  async function handleLogout() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setProfile(null);
    } catch {
      // Ignore
    }
  }

  async function handleSave() {
    setIsSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim() || undefined,
          phone: phone.trim() || null,
          city: city.trim() || null,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setProfile(json.profile);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="min-h-dvh pb-[104px] px-[19px] pt-[19px]">
      {isLoading ? (
        <ProfileSkeleton />
      ) : !profile ? (
        <motion.div
          initial={{ opacity: 0, filter: "blur(6px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-[28px] p-[24px] text-center space-y-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
        >
          <div className="size-[68px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mx-auto">
            <UiconUser className="size-[28px]" />
          </div>

          <div className="space-y-[6px]">
            <h2 className="text-[18px] font-semibold text-[#323232]">
              Вход через Gmail
            </h2>
            <p className="text-[13px] text-[#8a94a6] leading-[1.4]">
              Авторизуйтесь, чтобы публиковать объявления и услуги, загружать фото и управлять своими карточками
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleGoogleLogin}
            className="w-full h-[48px] rounded-full bg-[#007de4] text-white text-[14px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
          >
            <UiconEnvelope className="size-[17px]" />
            Войти через Google
          </motion.button>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-[12px]"
        >
          {/* User Card */}
          <div className="bg-white rounded-[28px] p-[18px] flex items-center gap-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <div className="size-[58px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center overflow-hidden shrink-0">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name ?? "Avatar"}
                  className="size-full object-cover"
                />
              ) : (
                <UiconUser className="size-[24px]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[16px] font-semibold text-[#323232] truncate">
                {profile.full_name || "Пользователь"}
              </p>
              <p className="text-[12px] text-[#8a94a6] truncate">
                {profile.email}
              </p>
            </div>
          </div>

          {/* Edit Form */}
          <div className="bg-white rounded-[28px] p-[18px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <div>
              <label className="text-[11px] font-medium text-[#8a94a6] ml-[4px]">
                Имя
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ваше имя"
                className="mt-[4px] w-full h-[44px] px-[14px] rounded-[14px] bg-[#f4f7fc] text-[14px] text-[#323232] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#8a94a6] ml-[4px]">
                Телефон
              </label>
              <div className="mt-[4px] flex items-center gap-[8px] h-[44px] px-[14px] rounded-[14px] bg-[#f4f7fc]">
                <UiconPhone className="size-[15px] text-[#8a94a6] shrink-0" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+7 (700) 000-00-00"
                  className="w-full bg-transparent text-[14px] text-[#323232] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#8a94a6] ml-[4px]">
                Город
              </label>
              <div className="mt-[4px] flex items-center gap-[8px] h-[44px] px-[14px] rounded-[14px] bg-[#f4f7fc]">
                <UiconMarker className="size-[15px] text-[#8a94a6] shrink-0" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Алматы"
                  className="w-full bg-transparent text-[14px] text-[#323232] focus:outline-none"
                />
              </div>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={isSaving}
              onClick={handleSave}
              className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[14px] font-medium flex items-center justify-center gap-[6px] mt-[4px]"
            >
              {isSaving ? (
                <Loader2 className="size-[16px] animate-spin" />
              ) : saved ? (
                <>
                  <Check className="size-[16px]" />
                  Сохранено
                </>
              ) : (
                "Сохранить изменения"
              )}
            </motion.button>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-[46px] rounded-full bg-white text-red-500 text-[13px] font-medium flex items-center justify-center gap-[6px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
          >
            <UiconSignOut className="size-[15px]" />
            Выйти из аккаунта
          </button>
        </motion.div>
      )}
    </div>
  );
}
