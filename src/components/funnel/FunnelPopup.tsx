"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Check, Loader2, Mail, Send, X } from "lucide-react";
import { COOKIE_CONSENT_EVENT, getCookieConsent } from "@/lib/cookie-consent";
import { getPushUiState, subscribeToPush } from "@/lib/push-client";

const POPUP_DISMISS_KEY = "kido_funnel_popup_v1";
const POPUP_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

function wasRecentlyDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(POPUP_DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < POPUP_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function markDismissed() {
  try {
    window.localStorage.setItem(POPUP_DISMISS_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export function FunnelPopup() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [segment, setSegment] = useState<"parent" | "business">("parent");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushAvailable, setPushAvailable] = useState(false);

  const tgBotUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "";

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname?.startsWith("/admin") || pathname?.startsWith("/legal")) {
      setVisible(false);
      return;
    }
    if (window.location.hostname.startsWith("admin.")) {
      setVisible(false);
      return;
    }
    if (wasRecentlyDismissed()) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleIfReady = () => {
      if (getCookieConsent() === null) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        if (wasRecentlyDismissed()) return;
        const pushState = await getPushUiState();
        setPushSubscribed(pushState === "subscribed");
        setPushAvailable(pushState === "unsubscribed" || pushState === "subscribed");
        setVisible(true);
      }, 16000);
    };

    scheduleIfReady();
    window.addEventListener(COOKIE_CONSENT_EVENT, scheduleIfReady);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(COOKIE_CONSENT_EVENT, scheduleIfReady);
    };
  }, [pathname]);

  function handleClose() {
    markDismissed();
    setVisible(false);
  }

  async function handleEnablePush() {
    setPushLoading(true);
    setFeedback(null);
    try {
      const res = await subscribeToPush(segment);
      if (res.ok) {
        setPushSubscribed(true);
        setFeedback("Push-уведомления включены!");
        markDismissed();
        setTimeout(() => setVisible(false), 1800);
      } else {
        setFeedback(res.error || "Не удалось включить уведомления");
      }
    } finally {
      setPushLoading(false);
    }
  }

  async function handleSubmitEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setFeedback(null);
    try {
      const res = await fetch("/api/funnel/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          segment,
          source: "popup",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("error");
        setFeedback(json.error || "Проверьте адрес email");
        return;
      }
      setStatus("done");
      setFeedback("Готово! Вы подписаны на полезные подборки Kido Desk.");
      markDismissed();
      setTimeout(() => setVisible(false), 2000);
    } catch {
      setStatus("error");
      setFeedback("Ошибка сети, попробуйте позже");
    }
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0f172a]/35 backdrop-blur-[2px] px-[16px] pb-[24px] md:pb-0"
          onClick={handleClose}
        >
          <motion.div
            role="dialog"
            aria-label="Подписка на Kido Desk"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[361px] bg-white rounded-[28px] p-[20px] shadow-[0_18px_50px_rgba(0,25,70,0.22)] space-y-[14px]"
          >
            <div className="flex items-start justify-between gap-[10px]">
              <div className="space-y-[3px]">
                <span className="inline-flex items-center px-[9px] py-[2px] rounded-full bg-[#deeaff] text-[#007de4] text-[12.5px] font-semibold">
                  Kido Desk · Бишкек
                </span>
                <h2 className="text-[19px] font-semibold text-[#323232] leading-snug">
                  {segment === "parent"
                    ? "Алерты чистого воздуха и «Отдам даром»"
                    : "Повысьте заявки от родителей Бишкека"}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Закрыть"
                className="size-[30px] rounded-full bg-[#f0f4fa] text-[#64748b] flex items-center justify-center shrink-0"
              >
                <X className="size-[15px]" />
              </button>
            </div>

            {/* Segment Toggle */}
            <div className="h-[38px] rounded-full bg-[#f0f4fa] p-[3px] flex items-center">
              <button
                type="button"
                onClick={() => setSegment("parent")}
                className={`flex-1 h-full rounded-full text-[14px] font-medium transition-colors ${
                  segment === "parent"
                    ? "bg-white text-[#007de4] shadow-sm"
                    : "text-[#64748b]"
                }`}
              >
                Родителям
              </button>
              <button
                type="button"
                onClick={() => setSegment("business")}
                className={`flex-1 h-full rounded-full text-[14px] font-medium transition-colors ${
                  segment === "business"
                    ? "bg-white text-[#007de4] shadow-sm"
                    : "text-[#64748b]"
                }`}
              >
                Магазинам и услугам
              </button>
            </div>

            <p className="text-[14.5px] text-[#64748b] leading-[1.45]">
              {segment === "parent"
                ? "Подпишитесь на уведомления о чистом воздухе для прогулки и свежих детских вещах."
                : "Получайте дайджест спроса в Бишкеке и советы, как получать больше переходов в WhatsApp и Instagram."}
            </p>

            {/* Quick Push Action */}
            {pushAvailable && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                disabled={pushLoading || pushSubscribed}
                onClick={handleEnablePush}
                className="w-full h-[44px] rounded-full bg-[#007de4] text-white text-[15px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_14px_rgba(0,125,228,0.28)] disabled:opacity-75"
              >
                {pushLoading ? (
                  <Loader2 className="size-[15px] animate-spin" />
                ) : pushSubscribed ? (
                  <Check className="size-[15px]" />
                ) : (
                  <Bell className="size-[15px]" />
                )}
                {pushSubscribed ? "Push-уведомления включены" : "Включить Push-уведомления"}
              </motion.button>
            )}

            {/* Telegram CTA if configured */}
            {tgBotUsername && (
              <a
                href={`https://t.me/${tgBotUsername}?start=${segment}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={markDismissed}
                className="w-full h-[42px] rounded-full bg-[#e5f2ff] text-[#007de4] text-[15px] font-medium flex items-center justify-center gap-[7px]"
              >
                <Send className="size-[14px]" />
                Получать в Telegram
              </a>
            )}

            {/* Email Form */}
            <form onSubmit={handleSubmitEmail} className="flex items-center gap-[8px]">
              <div className="flex-1 h-[42px] rounded-full bg-[#f0f4fa] px-[14px] flex items-center gap-[7px]">
                <Mail className="size-[14px] text-[#8a94a6] shrink-0" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Ваш email"
                  className="w-full bg-transparent text-[15px] text-[#323232] placeholder:text-[#94a3b8] focus:outline-none"
                />
              </div>
              <motion.button
                type="submit"
                whileTap={{ scale: 0.96 }}
                disabled={status === "loading" || status === "done"}
                className="h-[42px] px-[16px] rounded-full bg-[#323232] text-white text-[14.5px] font-medium shrink-0 disabled:opacity-70"
              >
                {status === "loading" ? "..." : status === "done" ? "Готово" : "OK"}
              </motion.button>
            </form>

            {feedback && (
              <p
                className={`text-[14px] text-center font-medium ${
                  status === "error" ? "text-red-500" : "text-[#16a34a]"
                }`}
              >
                {feedback}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
