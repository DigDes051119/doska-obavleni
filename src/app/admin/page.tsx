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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { UiconEnvelope, UiconUser } from "@/components/ui/Uicons";
import type { UserPlan } from "@/types/database";

interface AdminAnalytics {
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
  created_at: string;
}

export default function AdminPage() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [authState, setAuthState] = useState<"ok" | "unauth" | "forbidden">("ok");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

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
          <h1 className="text-[18px] font-semibold text-[#323232]">
            Kido Admin
          </h1>
          <p className="text-[12px] text-[#8a94a6]">
            Введите логин и пароль администратора
          </p>

          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Логин"
            autoComplete="username"
            className="w-full h-[44px] px-[14px] rounded-[14px] bg-[#f4f7fc] text-[14px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Пароль"
            autoComplete="current-password"
            className="w-full h-[44px] px-[14px] rounded-[14px] bg-[#f4f7fc] text-[14px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
          />

          {loginError && (
            <p className="text-[12px] text-red-500">{loginError}</p>
          )}

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full h-[46px] rounded-full bg-[#007de4] text-white text-[14px] font-medium flex items-center justify-center gap-[8px] disabled:opacity-50"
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
          <h1 className="text-[18px] font-semibold text-[#323232]">
            Доступ запрещён
          </h1>
          <p className="text-[13px] text-[#8a94a6]">
            У этого аккаунта нет прав администратора Kido.
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(6px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pb-[40px]"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 px-[19px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85 backdrop-blur-md flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-semibold text-[#323232] leading-tight">
            Kido Admin
          </h1>
          <p className="text-[12px] text-[#8a94a6]">Аналитика и подписки</p>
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
      </header>

      <main className="px-[19px] space-y-[14px]">
        {/* Analytics 2x2 Grid */}
        {analytics && (
          <>
            <div className="grid grid-cols-2 gap-[8px]">
              <div className="bg-white rounded-[24px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[10px]">
                  <Users className="size-[17px]" />
                </div>
                <p className="text-[22px] font-semibold text-[#323232] leading-none">
                  {analytics.totalUsers}
                </p>
                <p className="text-[12px] text-[#8a94a6] mt-[4px]">
                  Пользователей
                </p>
              </div>

              <div className="bg-white rounded-[24px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[10px]">
                  <Package className="size-[17px]" />
                </div>
                <p className="text-[22px] font-semibold text-[#323232] leading-none">
                  {analytics.adsCount}
                </p>
                <p className="text-[12px] text-[#8a94a6] mt-[4px]">
                  Объявлений
                </p>
              </div>

              <div className="bg-white rounded-[24px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[10px]">
                  <Briefcase className="size-[17px]" />
                </div>
                <p className="text-[22px] font-semibold text-[#323232] leading-none">
                  {analytics.servicesCount}
                </p>
                <p className="text-[12px] text-[#8a94a6] mt-[4px]">Услуг</p>
              </div>

              <div className="bg-white rounded-[24px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
                <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center mb-[10px]">
                  <Eye className="size-[17px]" />
                </div>
                <p className="text-[22px] font-semibold text-[#323232] leading-none">
                  {analytics.totalViews}
                </p>
                <p className="text-[12px] text-[#8a94a6] mt-[4px]">Просмотров</p>
              </div>
            </div>

            {/* Tariffs Distribution */}
            <div className="bg-white rounded-[22px] px-[16px] py-[12px] flex items-center justify-between text-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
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
                <h2 className="text-[14px] font-semibold text-[#323232]">
                  Активность за 7 дней
                </h2>
                <span className="text-[11px] text-[#8a94a6]">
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
                      <span className="text-[9px] text-[#8a94a6]">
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
                <h2 className="text-[14px] font-semibold text-[#323232]">
                  География (города)
                </h2>
                <div className="space-y-[8px]">
                  {analytics.citiesBreakdown.map((city) => {
                    const maxCity = analytics.citiesBreakdown[0]?.count || 1;
                    const pct = Math.round((city.count / maxCity) * 100);
                    return (
                      <div key={city.name} className="space-y-[3px]">
                        <div className="flex items-center justify-between text-[12px]">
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
                <h2 className="text-[14px] font-semibold text-[#323232]">
                  Популярные категории
                </h2>
                <div className="flex flex-wrap gap-[6px]">
                  {analytics.categoriesBreakdown.map((cat) => (
                    <span
                      key={cat.name}
                      className="px-[10px] py-[5px] rounded-full bg-[#f0f4fa] text-[12px] text-[#323232]"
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

        {/* Search Users */}
        <div className="h-[44px] bg-white rounded-full px-[14px] flex items-center gap-[8px] shadow-[0_2px_10px_rgba(0,30,80,0.04)]">
          <Search className="size-[16px] text-[#8a94a6] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по имени, email или телефону..."
            className="w-full bg-transparent text-[13px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
          />
        </div>

        {/* Users List */}
        <div className="space-y-[10px]">
          {filteredUsers.map((u) => (
            <div
              key={u.id}
              className="bg-white rounded-[24px] p-[14px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
            >
              <div className="flex items-center gap-[10px]">
                <div className="size-[44px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center overflow-hidden shrink-0">
                  {u.avatar_url ? (
                    <img
                      src={u.avatar_url}
                      alt={u.full_name ?? "User"}
                      className="size-full object-cover"
                    />
                  ) : (
                    <UiconUser className="size-[20px]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-[5px]">
                    <p className="text-[14px] font-semibold text-[#323232] truncate">
                      {u.full_name || "Без имени"}
                    </p>
                    {(u.plan === "pro" || u.plan === "max") && (
                      <ShieldCheck className="size-[14px] text-[#007de4] shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#8a94a6] truncate">
                    {u.email}
                  </p>
                  {(u.phone || u.city) && (
                    <p className="text-[11px] text-[#8a94a6] truncate">
                      {[u.city, u.phone].filter(Boolean).join(" • ")}
                    </p>
                  )}
                </div>
              </div>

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
                      className={`flex-1 h-full rounded-full text-[12px] font-medium uppercase transition-colors ${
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
            </div>
          ))}
        </div>
      </main>
    </motion.div>
  );
}
