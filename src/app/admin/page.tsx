"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Package,
  Briefcase,
  Eye,
  Search,
  ShieldCheck,
  Loader2,
  RefreshCw,
  Lock,
  BarChart3,
  Smartphone,
  Tablet,
  Monitor,
  Globe,
  Send,
  Ban,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { AdminFunnelTab } from "@/components/admin/AdminFunnelTab";
import { createClient } from "@/lib/supabase/client";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import { UiconEnvelope, UiconUser } from "@/components/ui/Uicons";
import type { UserPlan } from "@/types/database";

type Bucket = { name: string; count: number };

interface TrafficStats {
  visitorsToday: number;
  visitors7d: number;
  visitors30d: number;
  pageviews30d: number;
  devices: Bucket[];
  os: Bucket[];
  browsers: Bucket[];
  topPages: Bucket[];
  referrers: Bucket[];
  dailyVisits: { label: string; visitors: number; views: number }[];
}

const DEVICE_LABELS: Record<string, string> = {
  mobile: "Телефон",
  tablet: "Планшет",
  desktop: "Компьютер",
};

function BarList({ title, items, labelMap }: { title: string; items: Bucket[]; labelMap?: Record<string, string> }) {
  if (items.length === 0) return null;
  const max = items[0]?.count || 1;
  return (
    <div className="bg-white rounded-[24px] p-[16px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
      <h2 className="text-[16px] font-semibold text-[#323232]">{title}</h2>
      <div className="space-y-[8px]">
        {items.map((it) => (
          <div key={it.name} className="space-y-[3px]">
            <div className="flex items-center justify-between gap-[8px] text-[14px]">
              <span className="text-[#323232] truncate">{labelMap?.[it.name] ?? it.name}</span>
              <span className="font-semibold text-[#007de4] shrink-0">{it.count}</span>
            </div>
            <div className="h-[6px] w-full rounded-full bg-[#f0f4fa] overflow-hidden">
              <div style={{ width: `${Math.round((it.count / max) * 100)}%` }} className="h-full rounded-full bg-[#007de4]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface AdminAnalytics {
  traffic?: TrafficStats;
  totalUsers: number;
  freeUsers: number;
  proUsers: number;
  maxUsers: number;
  totalListings: number;
  activeListings: number;
  draftListings: number;
  archivedListings: number;
  adsCount: number;
  servicesCount: number;
  totalViews: number;
  citiesBreakdown: { name: string; count: number }[];
  categoriesBreakdown: { name: string; count: number }[];
  dailyActivity: { label: string; users: number; listings: number }[];
}

interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  city: string | null;
  plan: UserPlan;
  ads_created_count?: number;
  services_created_count?: number;
  is_banned?: boolean;
  ban_reason?: string | null;
  banned_at?: string | null;
  created_at: string;
}

export default function AdminPage() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [authState, setAuthState] = useState<"ok" | "unauth" | "forbidden">("ok");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [banReasons, setBanReasons] = useState<Record<string, string>>({});
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [tab, setTab] = useState<"analytics" | "funnel" | "users">("analytics");

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        await loadData();
      } else {
        const json = await res.json().catch(() => ({}));
        setLoginError(json.error || "Неверный логин или пароль");
      }
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function loadData() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) {
        setAuthState("unauth");
        return;
      }
      if (res.status === 403) {
        setAuthState("forbidden");
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setAuthState("ok");
        setAnalytics(json.analytics ?? null);
        setUsers(json.users ?? []);
      }
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handlePlanChange(userId: string, newPlan: UserPlan) {
    setUpdatingId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}/plan`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: newPlan }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, plan: newPlan } : u))
        );
        loadData();
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error || `Ошибка обновления тарифа (${res.status})`);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleBanToggle(u: AdminUser) {
    const nextBanned = !u.is_banned;
    const reason = nextBanned ? (banReasons[u.id] ?? u.ban_reason ?? "").trim() : "";
    setUpdatingId(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}/ban`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ banned: nextBanned, reason }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((item) =>
            item.id === u.id
              ? {
                  ...item,
                  is_banned: nextBanned,
                  ban_reason: nextBanned ? reason || null : null,
                  banned_at: nextBanned ? new Date().toISOString() : null,
                }
              : item
          )
        );
        if (!nextBanned) {
          setBanReasons((prev) => {
            const next = { ...prev };
            delete next[u.id];
            return next;
          });
        }
        loadData();
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error || `Ошибка блокировки (${res.status})`);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDeleteUser(u: AdminUser) {
    if (
      !window.confirm(
        `Удалить пользователя ${u.full_name || u.email} навсегда вместе с его объявлениями?`
      )
    ) {
      return;
    }
    setUpdatingId(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setUsers((prev) => prev.filter((item) => item.id !== u.id));
        loadData();
      } else {
        const json = await res.json().catch(() => ({}));
        alert(json.error || `Ошибка удаления (${res.status})`);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        (u.full_name ?? "").toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone ?? "").toLowerCase().includes(q)
    );
  }, [users, search]);

  if (isLoading && !analytics && authState === "ok") {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="size-[26px] animate-spin text-[#007de4]" />
      </div>
    );
  }

  if (authState === "unauth") {
    return (
      <div className="min-h-dvh px-[19px] flex flex-col items-center justify-center text-center">
        <form
          onSubmit={handlePasswordLogin}
          className="bg-white rounded-[28px] p-[24px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.04)] max-w-[340px] w-full"
        >
          <div className="size-[56px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mx-auto">
            <Lock className="size-[24px]" />
          </div>
          <h1 className="text-[20px] font-semibold text-[#323232]">
            Kido Admin
          </h1>
          <p className="text-[14px] text-[#8a94a6]">
            Введите логин и пароль администратора
          </p>

          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Логин"
            autoComplete="username"
            className="w-full h-[44px] px-[14px] rounded-[14px] bg-[#f4f7fc] text-[16px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Пароль"
            autoComplete="current-password"
            className="w-full h-[44px] px-[14px] rounded-[14px] bg-[#f4f7fc] text-[16px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
          />

          {loginError && (
            <p className="text-[14px] text-red-500">{loginError}</p>
          )}

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[16px] font-medium flex items-center justify-center gap-[8px] disabled:opacity-50"
          >
            {isLoggingIn && <Loader2 className="size-[16px] animate-spin" />}
            Войти
          </button>
        </form>
      </div>
    );
  }

  if (authState === "forbidden") {
    return (
      <div className="min-h-dvh px-[19px] flex flex-col items-center justify-center text-center">
        <div className="bg-white rounded-[28px] p-[24px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.04)] max-w-[340px] w-full">
          <h1 className="text-[20px] font-semibold text-[#323232]">
            Доступ запрещён
          </h1>
          <p className="text-[15px] text-[#8a94a6]">
            У этого аккаунта нет прав администратора Kido.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pb-[110px]"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 px-[19px] md:px-[36px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85 backdrop-blur-md">
        <div className="max-w-[1080px] mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-[22px] font-semibold text-[#323232] leading-tight">
              Kido Admin
            </h1>
            <p className="text-[14px] text-[#8a94a6]">
              {tab === "analytics"
              ? "Аналитика и посещаемость"
              : tab === "funnel"
                ? "Воронка и Push-уведомления"
                : `Пользователи • ${users.length}`}
            </p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={loadData}
            aria-label="Обновить"
            className="size-[42px] rounded-full bg-white flex items-center justify-center text-[#007de4] shadow-[0_2px_10px_rgba(0,30,80,0.05)]"
          >
            <RefreshCw className={`size-[18px] ${isLoading ? "animate-spin" : ""}`} />
          </motion.button>
        </div>
      </header>

      <main className="max-w-[1140px] mx-auto px-[19px] md:px-[36px] space-y-[14px] md:space-y-[18px]">
        {/* Funnel Tab */}
        {tab === "funnel" && <AdminFunnelTab />}

        {/* Analytics Tab */}
        {tab === "analytics" && analytics && (
          <>
            {analytics.traffic && (
              <>
                <div className="bg-white rounded-[24px] p-[16px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                  <div className="flex items-center gap-[8px]">
                    <div className="size-[30px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center">
                      <Globe className="size-[15px]" />
                    </div>
                    <h2 className="text-[16px] font-semibold text-[#323232]">Посещаемость сайта</h2>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-[8px] md:gap-[16px]">
                    {[
                      { label: "Сегодня", value: analytics.traffic.visitorsToday },
                      { label: "За 7 дней", value: analytics.traffic.visitors7d },
                      { label: "За 30 дней", value: analytics.traffic.visitors30d },
                      { label: "Просмотров страниц", value: analytics.traffic.pageviews30d },
                    ].map((s) => (
                      <div key={s.label} className="bg-[#f4f7fc] rounded-[18px] p-[12px]">
                        <p className="text-[22px] font-semibold text-[#323232] leading-none">{s.value}</p>
                        <p className="text-[13px] text-[#8a94a6] mt-[4px]">{s.label}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-[12px] text-[#8a94a6]">Уникальные посетители по устройству (просмотры — за 30 дней)</p>
                </div>

                <div className="bg-white rounded-[24px] p-[16px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[16px] font-semibold text-[#323232]">Посетители за 7 дней</h2>
                    <span className="text-[13px] text-[#8a94a6]">уникальные</span>
                  </div>
                  <div className="flex items-end justify-between gap-[6px] h-[90px] pt-[6px]">
                    {analytics.traffic.dailyVisits.map((day) => {
                      const maxVal = Math.max(1, ...analytics.traffic!.dailyVisits.map((d) => d.visitors));
                      const h = Math.max(8, Math.round((day.visitors / maxVal) * 100));
                      return (
                        <div key={day.label} className="flex-1 flex flex-col items-center gap-[4px] h-full justify-end">
                          <span className="text-[11px] font-semibold text-[#007de4]">{day.visitors}</span>
                          <div style={{ height: `${h}%` }} className="w-full max-w-[26px] rounded-t-[8px] bg-[#007de4]/85" />
                          <span className="text-[11px] text-[#8a94a6]">{day.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {analytics.traffic.devices.length > 0 && (
                  <div className="bg-white rounded-[24px] p-[16px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                    <h2 className="text-[16px] font-semibold text-[#323232]">Устройства</h2>
                    <div className="grid grid-cols-3 gap-[8px]">
                      {(["mobile", "tablet", "desktop"] as const).map((d) => {
                        const Icon = d === "mobile" ? Smartphone : d === "tablet" ? Tablet : Monitor;
                        const count = analytics.traffic!.devices.find((x) => x.name === d)?.count ?? 0;
                        const total = analytics.traffic!.devices.reduce((s, x) => s + x.count, 0) || 1;
                        return (
                          <div key={d} className="bg-[#f4f7fc] rounded-[18px] p-[10px] text-center">
                            <Icon className="size-[18px] text-[#007de4] mx-auto" />
                            <p className="text-[18px] font-semibold text-[#323232] mt-[4px]">{Math.round((count / total) * 100)}%</p>
                            <p className="text-[12px] text-[#8a94a6]">{DEVICE_LABELS[d]} • {count}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px] md:gap-[18px]">
                  <BarList title="Операционные системы" items={analytics.traffic.os} />
                  <BarList title="Браузеры и приложения" items={analytics.traffic.browsers} />
                  <BarList title="Источники переходов" items={analytics.traffic.referrers} />
                  <BarList title="Популярные страницы" items={analytics.traffic.topPages} />
                </div>
              </>
            )}

            <h2 className="text-[15px] font-semibold text-[#6b7688] pt-[4px] px-[4px]">Контент и пользователи</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[8px] md:gap-[12px]">
              <div className="bg-white rounded-[24px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[10px]">
                  <Users className="size-[17px]" />
                </div>
                <p className="text-[24px] font-semibold text-[#323232] leading-none">
                  {analytics.totalUsers}
                </p>
                <p className="text-[14px] text-[#8a94a6] mt-[4px]">
                  Пользователей
                </p>
              </div>

              <div className="bg-white rounded-[24px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[10px]">
                  <Package className="size-[17px]" />
                </div>
                <p className="text-[24px] font-semibold text-[#323232] leading-none">
                  {analytics.adsCount}
                </p>
                <p className="text-[14px] text-[#8a94a6] mt-[4px]">
                  Объявлений
                </p>
              </div>

              <div className="bg-white rounded-[24px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[10px]">
                  <Briefcase className="size-[17px]" />
                </div>
                <p className="text-[24px] font-semibold text-[#323232] leading-none">
                  {analytics.servicesCount}
                </p>
                <p className="text-[14px] text-[#8a94a6] mt-[4px]">Услуг</p>
              </div>

              <div className="bg-white rounded-[24px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[10px]">
                  <Eye className="size-[17px]" />
                </div>
                <p className="text-[24px] font-semibold text-[#323232] leading-none">
                  {analytics.totalViews}
                </p>
                <p className="text-[14px] text-[#8a94a6] mt-[4px]">Просмотров</p>
              </div>
            </div>

            {/* Tariffs Distribution */}
            <div className="bg-white rounded-[22px] px-[16px] py-[12px] flex items-center justify-between text-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
              <span className="text-[#8a94a6]">
                Free: <b className="text-[#323232]">{analytics.freeUsers}</b>
              </span>
              <span className="text-[#8a94a6]">
                Pro: <b className="text-[#007de4]">{analytics.proUsers}</b>
              </span>
              <span className="text-[#8a94a6]">
                Max: <b className="text-[#16a34a]">{analytics.maxUsers}</b>
              </span>
            </div>

            {/* 7-Day Activity Bar Chart */}
            <div className="bg-white rounded-[24px] p-[16px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#323232]">
                  Активность за 7 дней
                </h2>
                <span className="text-[13px] text-[#8a94a6]">
                  Юзеры + Объявления
                </span>
              </div>
              <div className="flex items-end justify-between gap-[6px] h-[72px] pt-[6px]">
                {analytics.dailyActivity.map((day) => {
                  const total = day.users + day.listings;
                  const maxVal = Math.max(
                    1,
                    ...analytics.dailyActivity.map((d) => d.users + d.listings)
                  );
                  const heightPct = Math.max(12, Math.round((total / maxVal) * 100));
                  return (
                    <div
                      key={day.label}
                      className="flex-1 flex flex-col items-center gap-[4px] h-full justify-end"
                    >
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full max-w-[26px] rounded-t-[8px] bg-[#007de4]/85 transition-all"
                        title={`${day.label}: ${day.users} юз., ${day.listings} об.`}
                      />
                      <span className="text-[11px] text-[#8a94a6]">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cities & Geography */}
            {analytics.citiesBreakdown.length > 0 && (
              <div className="bg-white rounded-[24px] p-[16px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <h2 className="text-[16px] font-semibold text-[#323232]">
                  География (города)
                </h2>
                <div className="space-y-[8px]">
                  {analytics.citiesBreakdown.map((city) => {
                    const maxCity = analytics.citiesBreakdown[0]?.count || 1;
                    const pct = Math.round((city.count / maxCity) * 100);
                    return (
                      <div key={city.name} className="space-y-[3px]">
                        <div className="flex items-center justify-between text-[14px]">
                          <span className="text-[#323232]">{city.name}</span>
                          <span className="font-semibold text-[#007de4]">
                            {city.count}
                          </span>
                        </div>
                        <div className="h-[6px] w-full rounded-full bg-[#f0f4fa] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-[#007de4]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Top Categories */}
            {analytics.categoriesBreakdown.length > 0 && (
              <div className="bg-white rounded-[24px] p-[16px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <h2 className="text-[16px] font-semibold text-[#323232]">
                  Популярные категории
                </h2>
                <div className="flex flex-wrap gap-[6px]">
                  {analytics.categoriesBreakdown.map((cat) => (
                    <span
                      key={cat.name}
                      className="px-[10px] py-[5px] rounded-full bg-[#f0f4fa] text-[14px] text-[#323232]"
                    >
                      {cat.name}{" "}
                      <b className="text-[#007de4]">{cat.count}</b>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {tab === "users" && (
        <>
        {/* Search Users */}
        <div className="h-[44px] bg-white rounded-full px-[14px] flex items-center gap-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.04)]">
          <Search className="size-[16px] text-[#8a94a6] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по имени, email или телефону..."
            className="w-full bg-transparent text-[15px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
          />
        </div>

        {/* Users List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[10px] md:gap-[12px]">
          {filteredUsers.map((u) => (
            <div
              key={u.id}
              className="bg-white rounded-[24px] p-[14px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
            >
              <div className="flex items-center gap-[10px]">
                <div className="size-[44px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center overflow-hidden shrink-0">
                  {u.avatar_url ? (
                    <img
                      src={toCdnImageUrl(u.avatar_url)}
                      alt={u.full_name ?? "User"}
                      className="size-full object-cover"
                    />
                  ) : (
                    <UiconUser className="size-[20px]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-[5px] flex-wrap">
                    <p className="text-[16px] font-semibold text-[#323232] truncate">
                      {u.full_name || "Без имени"}
                    </p>
                    {(u.plan === "pro" || u.plan === "max") && (
                      <ShieldCheck className="size-[14px] text-[#007de4] shrink-0" />
                    )}
                    {u.is_banned && (
                      <span className="px-[7px] py-[1px] rounded-full bg-red-100 text-red-700 text-[11px] font-semibold">
                        Забанен
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-[#8a94a6] truncate">
                    {u.email}
                  </p>
                  {(u.phone || u.city) && (
                    <p className="text-[13px] text-[#8a94a6] truncate">
                      {[u.city, u.phone].filter(Boolean).join(" • ")}
                    </p>
                  )}
                </div>
              </div>

              {u.is_banned && u.ban_reason && (
                <div className="rounded-[12px] bg-red-50 px-[11px] py-[7px] text-[12.5px] text-red-700">
                  Причина: {u.ban_reason}
                </div>
              )}

              {/* Manual Plan Switcher */}
              <div className="h-[36px] bg-[#f0f4fa] rounded-full p-[3px] flex items-center gap-[2px]">
                {(["free", "pro", "max"] as const).map((p) => {
                  const isActive = (u.plan ?? "free") === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      disabled={updatingId === u.id}
                      onClick={() => handlePlanChange(u.id, p)}
                      className={`flex-1 h-full rounded-full text-[14px] font-medium uppercase transition-colors ${
                        isActive
                          ? "bg-[#007de4] text-white shadow-sm"
                          : "text-[#323232]"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>

              {/* Ban Reason + Ban/Unban + Delete */}
              <div className="flex items-center gap-[6px]">
                {!u.is_banned && (
                  <input
                    type="text"
                    value={banReasons[u.id] ?? ""}
                    onChange={(e) =>
                      setBanReasons((prev) => ({
                        ...prev,
                        [u.id]: e.target.value,
                      }))
                    }
                    placeholder="Причина бана..."
                    className="flex-1 min-w-0 h-[36px] px-[12px] rounded-full bg-[#f4f7fc] text-[13px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-red-200"
                  />
                )}
                <button
                  type="button"
                  disabled={updatingId === u.id}
                  onClick={() => handleBanToggle(u)}
                  className={`h-[36px] px-[12px] rounded-full text-[13px] font-medium flex items-center gap-[5px] shrink-0 transition-colors disabled:opacity-50 ${
                    u.is_banned
                      ? "flex-1 justify-center bg-[#e7f8ee] text-[#16a34a] hover:bg-[#d1f2df]"
                      : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                  }`}
                >
                  {u.is_banned ? (
                    <>
                      <CheckCircle2 className="size-[14px]" />
                      Разбанить
                    </>
                  ) : (
                    <>
                      <Ban className="size-[14px]" />
                      Забанить
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={updatingId === u.id}
                  onClick={() => handleDeleteUser(u)}
                  title="Удалить пользователя"
                  aria-label="Удалить пользователя"
                  className="size-[36px] rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0 hover:bg-red-100 transition-colors disabled:opacity-50"
                >
                  <Trash2 className="size-[15px]" />
                </button>
              </div>
            </div>
          ))}
        </div>
        </>
        )}
      </main>
    </motion.div>

      {/* Admin Bottom Bar (outside motion.div so position:fixed is anchored to viewport) */}
      <nav
        aria-label="Навигация админки"
        className="fixed bottom-[20px] left-1/2 -translate-x-1/2 w-[332px] bg-white rounded-[32px] p-[5px] flex items-center gap-[4px] z-40 shadow-[0px_29px_14.5px_rgba(0,0,0,0.06),0px_7px_8px_rgba(0,0,0,0.07)]"
      >
        {([
          { id: "analytics", label: "Аналитика", Icon: BarChart3 },
          { id: "funnel", label: "Воронка", Icon: Send },
          { id: "users", label: "Люди", Icon: Users },
        ] as const).map(({ id, label, Icon }) => {
          const isActive = tab === id;
          return (
            <motion.button
              key={id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                setTab(id);
                window.scrollTo({ top: 0 });
              }}
              className={`relative flex-1 rounded-[52px] py-[13px] flex items-center justify-center gap-[6px] text-[15px] transition-colors ${
                isActive ? "text-white" : "text-[#323232]"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="admin-nav-pill"
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 bg-[#007de4] rounded-[52px] -z-10"
                />
              )}
              <Icon className="size-[17px] shrink-0" />
              <span className="leading-none">{label}</span>
            </motion.button>
          );
        })}
      </nav>
    </>
  );
}
