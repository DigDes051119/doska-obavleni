"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Check,
  Loader2,
  Camera,
  ShieldCheck,
  Crown,
  ChevronRight,
  Download,
  FileText,
  Cookie,
  ScanSearch,
  Bell,
  Trash2,
  Ban,
} from "lucide-react";
import { ChildProfileModal } from "@/components/board/ChildProfileModal";
import { ProductRadarModal } from "@/components/board/ProductRadarModal";
import { SeoFooterBlock } from "@/components/seo/SeoFooterBlock";
import { HOME_FAQS } from "@/lib/seo";
import { useFavorites, getOrCreateVisitorId } from "@/lib/favorites";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import {
  CHILD_PROFILE_EVENT,
  getAgeGroupLabel,
  getGenderLabel,
  getLocalChildProfile,
  saveLocalChildProfile,
  type ChildProfile,
} from "@/lib/listing-features";
import {
  getPushUiState,
  subscribeToPush,
  unsubscribeFromPush,
  type PushUiState,
} from "@/lib/push-client";
import {
  UiconBaby,
  UiconBellRing,
  UiconEnvelope,
  UiconHeart,
  UiconMarker,
  UiconMoon,
  UiconPhone,
  UiconSignOut,
  UiconSun,
  UiconUser,
} from "@/components/ui/Uicons";
import { useTheme } from "@/lib/theme";
import { createClient } from "@/lib/supabase/client";
import { convertToWebp } from "@/lib/image/toWebp";
import { ProfileSkeleton } from "@/components/ui/Skeletons";
import { InAppBrowserAuth } from "@/components/auth/InAppBrowserAuth";
import { getPlanConfig } from "@/lib/plans";
import type { Profile } from "@/types/database";

const PROFILE_LEGAL_ITEMS = [
  {
    href: "/legal/privacy",
    label: "Политика конфиденциальности",
    desc: "Какие данные мы храним",
    icon: ShieldCheck,
  },
  {
    href: "/legal/terms",
    label: "Пользовательское соглашение",
    desc: "Правила площадки",
    icon: FileText,
  },
  {
    href: "/legal/cookies",
    label: "Политика Cookie",
    desc: "Настройка согласия",
    icon: Cookie,
  },
  {
    href: "/legal/sdk",
    label: "Проверка SDK",
    desc: "Трекеры и хранилище",
    icon: ScanSearch,
    badge: "OK",
  },
];

function ThemeSettingsCard() {
  const { theme, isDark, setTheme, mounted } = useTheme();
  const activeTheme = mounted ? theme : "light";

  return (
    <div className="bg-white rounded-[28px] px-[18px] py-[14px] md:px-[22px] md:py-[16px] flex items-center justify-between gap-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
      <div className="flex items-center gap-[12px] min-w-0">
        <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
          {mounted && isDark ? (
            <UiconSun className="size-[18px]" />
          ) : (
            <UiconMoon className="size-[18px]" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-[16px] font-semibold text-[#323232] truncate">
            Тема оформления
          </p>
          <p className="text-[14px] text-[#8a94a6] truncate">
            {mounted && isDark ? "Тёмная тема" : "Светлая тема"}
          </p>
        </div>
      </div>
      <div className="h-[38px] bg-[#f0f4fa] rounded-full p-[3px] flex items-center shrink-0">
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={`h-full px-[11px] rounded-full text-[13px] font-medium flex items-center gap-[4px] transition-colors ${
            activeTheme === "light"
              ? "bg-white text-[#007de4] shadow-sm"
              : "text-[#8a94a6]"
          }`}
          aria-label="Светлая тема"
        >
          <UiconSun className="size-[14px]" />
          <span className="hidden sm:inline">Светлая</span>
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          className={`h-full px-[11px] rounded-full text-[13px] font-medium flex items-center gap-[4px] transition-colors ${
            activeTheme === "dark"
              ? "bg-[#007de4] text-white shadow-sm"
              : "text-[#8a94a6]"
          }`}
          aria-label="Тёмная тема"
        >
          <UiconMoon className="size-[14px]" />
          <span className="hidden sm:inline">Тёмная</span>
        </button>
      </div>
    </div>
  );
}

function LegalLinksSection() {
  return (
    <div className="space-y-[8px]">
      <h3 className="px-[6px] text-[14px] font-semibold text-[#8a94a6] uppercase tracking-wider">
        Документы и приватность
      </h3>
      <div className="bg-white rounded-[28px] overflow-hidden shadow-[0_2px_12px_rgba(0,30,80,0.03)] divide-y divide-[#f0f4fa]">
        {PROFILE_LEGAL_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="px-[18px] py-[13px] flex items-center justify-between gap-[12px] hover:bg-[#f7faff] transition-colors"
            >
              <div className="flex items-center gap-[12px] min-w-0">
                <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                  <Icon className="size-[18px]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[16px] font-semibold text-[#323232] truncate">
                    {item.label}
                  </p>
                  <p className="text-[14px] text-[#8a94a6] truncate">
                    {item.desc}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-[6px] shrink-0">
                {item.badge && (
                  <span className="px-[7px] py-[2px] rounded-full bg-[#e7f8ee] text-[#16a34a] text-[12px] font-semibold">
                    {item.badge}
                  </span>
                )}
                <ChevronRight className="size-[18px] text-[#8a94a6]" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function PushSettingsCard({ segment }: { segment: "parent" | "business" }) {
  const [pushState, setPushState] = useState<PushUiState>("unsubscribed");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    void getPushUiState().then(setPushState);
  }, []);

  async function handleToggle() {
    setBusy(true);
    setHint(null);
    try {
      if (pushState === "subscribed") {
        const res = await unsubscribeFromPush();
        setPushState(res.state);
        setHint("Уведомления отключены");
      } else {
        const res = await subscribeToPush(segment);
        setPushState(res.state);
        setHint(
          res.ok
            ? "Push-уведомления включены!"
            : res.error || "Не удалось включить уведомления"
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const isOn = pushState === "subscribed";
  const statusText =
    pushState === "subscribed"
      ? "Включены — алерты воздуха и находки"
      : pushState === "needs-ios-install"
        ? "На iPhone сначала добавьте на экран «Домой»"
        : pushState === "denied"
          ? "Заблокированы в настройках браузера"
          : pushState === "unsupported"
            ? "Не поддерживаются в этом браузере"
            : "Алерты чистого воздуха и новые находки";

  return (
    <div className="space-y-[8px]">
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        disabled={busy || pushState === "unsupported"}
        onClick={handleToggle}
        className="w-full bg-white rounded-[24px] px-[18px] py-[14px] flex items-center justify-between shadow-[0_2px_12px_rgba(0,30,80,0.03)] disabled:opacity-70"
      >
        <div className="flex items-center gap-[12px] min-w-0">
          <div
            className={`size-[38px] rounded-full flex items-center justify-center shrink-0 ${
              isOn ? "bg-[#e7f8ee] text-[#16a34a]" : "bg-[#deeaff] text-[#007de4]"
            }`}
          >
            {busy ? (
              <Loader2 className="size-[17px] animate-spin" />
            ) : (
              <Bell className="size-[18px]" />
            )}
          </div>
          <div className="text-left min-w-0">
            <p className="text-[16px] font-semibold text-[#323232] truncate">
              Push-уведомления
            </p>
            <p className="text-[14px] text-[#8a94a6] truncate">{statusText}</p>
          </div>
        </div>
        <div
          className={`w-[44px] h-[26px] rounded-full p-[3px] transition-colors shrink-0 flex items-center ${
            isOn ? "bg-[#007de4] justify-end" : "bg-[#d1d9e6] justify-start"
          }`}
        >
          <span className="size-[20px] rounded-full bg-white shadow-sm block" />
        </div>
      </motion.button>
      {hint && (
        <p className="text-[14px] text-[#007de4] px-[10px] font-medium">{hint}</p>
      )}
    </div>
  );
}

let cachedProfile: Profile | null = null;

export function ProfileView() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(cachedProfile);
  const [isLoading, setIsLoading] = useState(cachedProfile === null);
  const [fullName, setFullName] = useState(cachedProfile?.full_name ?? "");
  const [phone, setPhone] = useState(cachedProfile?.phone ?? "");
  const [city, setCity] = useState(cachedProfile?.city ?? "");
  const [instagramUrl, setInstagramUrl] = useState(cachedProfile?.instagram_url ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(cachedProfile?.avatar_url ?? null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [installHint, setInstallHint] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const { count: favoritesCount } = useFavorites();
  const [childProfile, setChildProfile] = useState<ChildProfile | null>(null);
  const [isChildModalOpen, setIsChildModalOpen] = useState(false);
  const [isRadarModalOpen, setIsRadarModalOpen] = useState(false);
  const [radarsCount, setRadarsCount] = useState(0);

  useEffect(() => {
    setChildProfile(getLocalChildProfile());
    function onChildChanged(e: Event) {
      setChildProfile((e as CustomEvent<ChildProfile | null>).detail ?? null);
    }
    window.addEventListener(CHILD_PROFILE_EVENT, onChildChanged);

    const visitorId = getOrCreateVisitorId();
    fetch(`/api/radars?visitor_id=${encodeURIComponent(visitorId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (Array.isArray(json?.radars)) setRadarsCount(json.radars.length);
      })
      .catch(() => {});

    return () => window.removeEventListener(CHILD_PROFILE_EVENT, onChildChanged);
  }, []);

  const childSummary = childProfile
    ? [
        childProfile.name || null,
        getAgeGroupLabel(childProfile.ageGroup, true),
        getGenderLabel(childProfile.gender),
      ]
        .filter(Boolean)
        .join(" · ")
    : "Настроить подбор по возрасту";

  const quickFeatureCards = (
    <div className="bg-white rounded-[28px] overflow-hidden shadow-[0_2px_12px_rgba(0,30,80,0.03)] divide-y divide-[#f0f4fa]">
      <button
        type="button"
        onClick={() => setIsChildModalOpen(true)}
        className="w-full px-[18px] py-[13px] flex items-center justify-between gap-[12px] hover:bg-[#f7faff] transition-colors text-left"
      >
        <div className="flex items-center gap-[12px] min-w-0">
          <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
            <UiconBaby className="size-[18px]" />
          </div>
          <div className="min-w-0">
            <p className="text-[16px] font-semibold text-[#323232] truncate">
              Профиль малыша
            </p>
            <p className="text-[14px] text-[#8a94a6] truncate">
              {childSummary}
            </p>
          </div>
        </div>
        <ChevronRight className="size-[18px] text-[#8a94a6] shrink-0" />
      </button>

      <Link
        href="/favorites"
        className="px-[18px] py-[13px] flex items-center justify-between gap-[12px] hover:bg-[#f7faff] transition-colors"
      >
        <div className="flex items-center gap-[12px] min-w-0">
          <div className="size-[38px] rounded-full bg-[#ffe8ed] text-[#e11d48] flex items-center justify-center shrink-0">
            <UiconHeart className="size-[18px]" />
          </div>
          <div className="min-w-0">
            <p className="text-[16px] font-semibold text-[#323232] truncate">
              Избранное
            </p>
            <p className="text-[14px] text-[#8a94a6] truncate">
              Отправить подборку мужу / бабушке
            </p>
          </div>
        </div>
        <div className="flex items-center gap-[6px] shrink-0">
          {favoritesCount > 0 && (
            <span className="px-[8px] py-[2px] rounded-full bg-[#ffe8ed] text-[#e11d48] text-[12px] font-semibold">
              {favoritesCount}
            </span>
          )}
          <ChevronRight className="size-[18px] text-[#8a94a6]" />
        </div>
      </Link>

      <button
        type="button"
        onClick={() => setIsRadarModalOpen(true)}
        className="w-full px-[18px] py-[13px] flex items-center justify-between gap-[12px] hover:bg-[#f7faff] transition-colors text-left"
      >
        <div className="flex items-center gap-[12px] min-w-0">
          <div className="size-[38px] rounded-full bg-[#e8f8ee] text-[#15803d] flex items-center justify-center shrink-0">
            <UiconBellRing className="size-[18px]" />
          </div>
          <div className="min-w-0">
            <p className="text-[16px] font-semibold text-[#323232] truncate">
              Радар товаров
            </p>
            <p className="text-[14px] text-[#8a94a6] truncate">
              {radarsCount > 0
                ? `Активных подписок: ${radarsCount}`
                : "Уведомление, когда появится нужное"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-[6px] shrink-0">
          {radarsCount > 0 && (
            <span className="px-[8px] py-[2px] rounded-full bg-[#e8f8ee] text-[#15803d] text-[12px] font-semibold">
              {radarsCount}
            </span>
          )}
          <ChevronRight className="size-[18px] text-[#8a94a6]" />
        </div>
      </button>
    </div>
  );

  async function handleInstallApp() {
    setInstallHint((prev) => !prev);
  }

  useEffect(() => {
    let cancelled = false;
    async function loadProfile() {
      try {
        const res = await fetch("/api/profile");
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && json.profile) {
            cachedProfile = json.profile;
            setProfile(json.profile);
            setFullName(json.profile.full_name ?? "");
            setPhone(json.profile.phone ?? "");
            setCity(json.profile.city ?? "");
            setInstagramUrl(json.profile.instagram_url ?? "");
            setAvatarUrl(json.profile.avatar_url ?? null);
            if (json.profile.child_profile) {
              saveLocalChildProfile(json.profile.child_profile);
              setChildProfile(json.profile.child_profile);
            }
            return;
          }
        }

        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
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
              null,
            phone: null,
            city: null,
            created_at: user.created_at,
            updated_at: user.updated_at ?? user.created_at,
          };
          cachedProfile = clientProfile;
          setProfile(clientProfile);
          setFullName(clientProfile.full_name ?? "");
          setAvatarUrl(clientProfile.avatar_url);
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
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    cachedProfile = null;
    setProfile(null);
  }

  async function handleDeleteAccount() {
    setIsDeletingAccount(true);
    setProfileError(null);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setProfileError(json.error || "Не удалось удалить аккаунт");
        setShowDeleteModal(false);
        return;
      }
      const supabase = createClient();
      await supabase.auth.signOut().catch(() => {});
      setShowDeleteModal(false);
      cachedProfile = null;
      setProfile(null);
      router.push("/");
    } catch {
      setProfileError("Ошибка сети при удалении аккаунта");
      setShowDeleteModal(false);
    } finally {
      setIsDeletingAccount(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    try {
      const webpFile = await convertToWebp(file, 512, 0.85);
      const formData = new FormData();
      formData.append("files", webpFile);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (uploadRes.ok) {
        const json = await uploadRes.json();
        const newUrl = json.urls?.[0];
        if (newUrl) {
          setAvatarUrl(newUrl);
          await fetch("/api/profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ avatar_url: newUrl }),
          });
        }
      }
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    setSaved(false);
    setProfileError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim() || undefined,
          phone: phone.trim() || null,
          city: city.trim() || null,
          instagram_url: instagramUrl.trim() || null,
          avatar_url: avatarUrl,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        cachedProfile = json.profile;
        setProfile(json.profile);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } else {
        const json = await res.json().catch(() => ({}));
        setProfileError(json.error || "Не удалось сохранить изменения");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="min-h-dvh pb-[104px] md:pb-[56px] px-[19px] md:px-[36px] pt-[19px] md:pt-[32px] max-w-[960px] mx-auto">
      {isLoading ? (
        <ProfileSkeleton />
      ) : !profile ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
          className="max-w-[440px] mx-auto bg-white rounded-[28px] p-[24px] text-center space-y-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
        >
          <img
            src="/illustrations/empty-profile.jpg"
            alt="Вход через Gmail"
            className="size-[136px] mx-auto object-contain rounded-[20px]"
          />

          <div className="space-y-[6px]">
            <h2 className="text-[20px] font-semibold text-[#323232]">
              Вход через Gmail
            </h2>
            <p className="text-[15px] text-[#8a94a6] leading-[1.4]">
              Авторизуйтесь, чтобы публиковать объявления и услуги, загружать фото и управлять своими карточками
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleGoogleLogin}
            className="w-full h-[48px] rounded-full bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
          >
            <UiconEnvelope className="size-[17px]" />
            Войти через Google
          </motion.button>

          <InAppBrowserAuth nextPath="/?tab=profile" />

          <div className="pt-[4px] text-left">
            <p className="text-[13px] text-[#8a94a6] text-center leading-[1.4]">
              Входя в сервис, вы принимаете{" "}
              <Link href="/legal/terms" className="text-[#007de4] underline underline-offset-2">
                Соглашение
              </Link>{" "}
              и{" "}
              <Link href="/legal/privacy" className="text-[#007de4] underline underline-offset-2">
                Политику конфиденциальности
              </Link>
            </p>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
          className="space-y-[18px] md:space-y-0 md:grid md:grid-cols-12 md:gap-[24px] md:items-start"
        >
          {/* Left Column: Identity + Tariff + App + Push */}
          <div className="space-y-[18px] md:space-y-[16px] md:col-span-5">
          {profile.is_banned && (
            <div className="bg-red-50 border border-red-200 rounded-[24px] p-[16px] flex items-start gap-[12px] text-red-700">
              <div className="size-[34px] rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <Ban className="size-[17px]" />
              </div>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold leading-tight">
                  Аккаунт заблокирован
                </p>
                {profile.ban_reason && (
                  <p className="text-[13.5px] mt-[4px] leading-[1.4]">
                    Причина: {profile.ban_reason}
                  </p>
                )}
              </div>
            </div>
          )}

          {profileError && (
            <div className="bg-red-50 border border-red-200 rounded-[18px] px-[16px] py-[11px] text-[14px] text-red-700">
              {profileError}
            </div>
          )}

          {/* Telegram-style Centered Avatar Hero */}
          <div className="flex flex-col items-center pt-[12px] pb-[4px] md:bg-white md:rounded-[28px] md:p-[20px] md:shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <label className="relative cursor-pointer group">
              <div className="size-[96px] rounded-full bg-white p-[3px] shadow-[0_6px_24px_rgba(0,30,80,0.08)]">
                <div className="size-full rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center overflow-hidden">
                  {isUploadingAvatar ? (
                    <Loader2 className="size-[26px] animate-spin" />
                  ) : avatarUrl ? (
                    <img
                      src={toCdnImageUrl(avatarUrl)}
                      alt={fullName || "Avatar"}
                      className="size-full object-cover"
                    />
                  ) : (
                    <UiconUser className="size-[36px]" />
                  )}
                </div>
              </div>

              <div className="absolute bottom-0 right-0 size-[32px] rounded-full bg-[#007de4] text-white flex items-center justify-center ring-[3px] ring-[#e9f0fb] shadow-sm">
                <Camera className="size-[15px]" />
              </div>

              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </label>

            <div className="mt-[12px] flex items-center gap-[6px]">
              <h2 className="text-[20px] font-semibold text-[#323232] leading-tight">
                {fullName || "Пользователь"}
              </h2>
              {getPlanConfig(profile.plan).isVerified && (
                <span className="inline-flex items-center gap-[4px] px-[8px] py-[2px] rounded-full bg-[#deeaff] text-[#007de4] text-[13px] font-medium">
                  <ShieldCheck className="size-[14px]" />
                  Проверен
                </span>
              )}
            </div>
            <p className="mt-[2px] text-[14px] text-[#8a94a6]">
              {profile.email}
            </p>
          </div>

          {/* Current Tariff Banner */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => router.push("/tariffs")}
            className="w-full bg-white rounded-[24px] px-[18px] py-[14px] md:px-[22px] md:py-[18px] flex items-center justify-between shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
          >
            <div className="flex items-center gap-[12px]">
              <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                <Crown className="size-[18px]" />
              </div>
              <div className="text-left">
                <p className="text-[16px] font-semibold text-[#323232]">
                  Тариф {getPlanConfig(profile.plan).name}
                </p>
                <p className="text-[14px] text-[#8a94a6]">
                  {profile.plan === "max"
                    ? "Всё безлимитно"
                    : "Посмотреть тарифы и лимиты"}
                </p>
              </div>
            </div>
            <ChevronRight className="size-[18px] text-[#8a94a6]" />
          </motion.button>

          {/* Install App Button */}
          <div className="space-y-[8px]">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleInstallApp}
              className="w-full bg-white rounded-[24px] px-[18px] py-[14px] md:px-[22px] md:py-[18px] flex items-center justify-between shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
            >
              <div className="flex items-center gap-[12px]">
                <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                  <Download className="size-[18px]" />
                </div>
                <div className="text-left">
                  <p className="text-[16px] font-semibold text-[#323232]">
                    Установить приложение
                  </p>
                  <p className="text-[14px] text-[#8a94a6]">
                    На экран «Домой» для iPhone и Android
                  </p>
                </div>
              </div>
              <ChevronRight className="size-[18px] text-[#8a94a6]" />
            </motion.button>

            {installHint && (
              <div className="bg-white rounded-[20px] px-[16px] py-[12px] text-[14px] text-[#323232] leading-[1.45] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                • <b>iPhone (Safari):</b> нажмите «Поделиться» внизу экрана → «На экран „Домой“».
                <br />• <b>Android (Chrome):</b> нажмите меню (⋮) → «Установить приложение».
              </div>
            )}
          </div>

          <div className="hidden md:block space-y-[16px]">
            <ThemeSettingsCard />
            <PushSettingsCard
              segment={
                profile.plan === "pro" || profile.plan === "max"
                  ? "business"
                  : "parent"
              }
            />
            {quickFeatureCards}
          </div>
          </div>

          {/* Right Column: Settings + Legal + Logout */}
          <div className="space-y-[18px] md:space-y-[16px] md:col-span-7">
          {/* Telegram / iOS Grouped Settings Card */}
          <div className="bg-white rounded-[28px] overflow-hidden shadow-[0_2px_12px_rgba(0,30,80,0.03)] divide-y divide-[#f0f4fa]">
            <div className="px-[18px] py-[12px] md:px-[22px] md:py-[15px] flex items-center gap-[14px]">
              <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                <UiconUser className="size-[18px]" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[13px] text-[#8a94a6]">Имя</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ваше имя"
                  className="w-full bg-transparent text-[16px] text-[#323232] placeholder:text-[#b0b8c8] focus:outline-none"
                />
              </div>
            </div>

            <div className="px-[18px] py-[12px] md:px-[22px] md:py-[15px] flex items-center gap-[14px]">
              <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                <UiconPhone className="size-[18px]" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[13px] text-[#8a94a6]">
                  Телефон
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+996 (700) 000-000"
                  className="w-full bg-transparent text-[16px] text-[#323232] placeholder:text-[#b0b8c8] focus:outline-none"
                />
              </div>
            </div>

            <div className="px-[18px] py-[12px] md:px-[22px] md:py-[15px] flex items-center gap-[14px]">
              <div className="size-[38px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                <UiconMarker className="size-[18px]" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="block text-[13px] text-[#8a94a6]">
                  Город
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Бишкек"
                  className="w-full bg-transparent text-[16px] text-[#323232] placeholder:text-[#b0b8c8] focus:outline-none"
                />
              </div>
            </div>

            {getPlanConfig(profile.plan).canAddSocialLink && (
              <div className="px-[16px] py-[12px] border-t border-[#f0f4fa]">
                <label className="text-[13px] font-medium text-[#8a94a6] block mb-[2px]">
                  Instagram (для клиентов)
                </label>
                <input
                  type="text"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="@username или ссылка"
                  className="w-full bg-transparent text-[17px] text-[#323232] placeholder:text-[#b0b8c8] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Save & Logout Actions */}
          <div className="space-y-[10px]">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={isSaving}
              onClick={handleSave}
              className="w-full h-[48px] md:h-[52px] rounded-full bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center gap-[6px] shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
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

            <div className="md:hidden space-y-[14px]">
              <ThemeSettingsCard />
              {quickFeatureCards}
              <PushSettingsCard
                segment={
                  profile.plan === "pro" || profile.plan === "max"
                    ? "business"
                    : "parent"
                }
              />
            </div>

            <LegalLinksSection />

            <SeoFooterBlock faqs={HOME_FAQS} className="mt-0" />

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleLogout}
              className="w-full h-[48px] md:h-[52px] rounded-full bg-white text-red-500 text-[16px] font-medium flex items-center justify-center gap-[8px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
            >
              <UiconSignOut className="size-[18px]" />
              Выйти из аккаунта
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowDeleteModal(true)}
              className="w-full h-[48px] md:h-[52px] rounded-full bg-red-50 text-red-600 text-[16px] font-medium flex items-center justify-center gap-[8px] hover:bg-red-100 transition-colors"
            >
              <Trash2 className="size-[18px]" />
              Удалить аккаунт
            </motion.button>
          </div>
          </div>
        </motion.div>
      )}

      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[4px] flex items-center justify-center p-[19px]"
          onClick={() => !isDeletingAccount && setShowDeleteModal(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] bg-white rounded-[28px] p-[24px] space-y-[14px] shadow-[0_20px_50px_rgba(0,30,80,0.2)]"
          >
            <div className="size-[48px] rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="size-[22px]" />
            </div>
            <div className="text-center space-y-[6px]">
              <h3 className="text-[19px] font-semibold text-[#323232]">
                Удалить аккаунт навсегда?
              </h3>
              <p className="text-[14px] text-[#8a94a6] leading-[1.45]">
                Все ваши объявления, услуги, подписки и данные профиля будут удалены без возможности восстановления.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-[10px] pt-[4px]">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setShowDeleteModal(false)}
                className="h-[44px] rounded-full bg-[#f0f4fa] text-[#323232] text-[15px] font-medium"
              >
                Отмена
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleDeleteAccount}
                className="h-[44px] rounded-full bg-red-600 text-white text-[15px] font-medium flex items-center justify-center gap-[6px] disabled:opacity-60"
              >
                {isDeletingAccount && <Loader2 className="size-[15px] animate-spin" />}
                Удалить
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {!isLoading && !profile && (
        <div className="mt-[18px] space-y-[18px] max-w-[440px] mx-auto">
          <ThemeSettingsCard />
          {quickFeatureCards}
          <PushSettingsCard segment="parent" />
          <LegalLinksSection />
          <SeoFooterBlock faqs={HOME_FAQS} className="mt-0" />
        </div>
      )}

      <ChildProfileModal
        isOpen={isChildModalOpen}
        initialProfile={childProfile}
        onClose={() => setIsChildModalOpen(false)}
        onSaved={(next) => setChildProfile(next)}
      />

      <ProductRadarModal
        isOpen={isRadarModalOpen}
        onClose={() => setIsRadarModalOpen(false)}
        defaultAgeGroup={childProfile?.ageGroup ?? null}
        onRadarsChanged={setRadarsCount}
      />
    </div>
  );
}
