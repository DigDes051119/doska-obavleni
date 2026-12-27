"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  CheckCircle2,
  Loader2,
  Mail,
  Play,
  RefreshCw,
  Send,
  Smartphone,
  Users,
  XCircle,
} from "lucide-react";

interface FunnelLog {
  id: number;
  channel: string;
  event_type: string;
  status: string;
  detail: string | null;
  created_at: string;
}

interface FunnelOverview {
  totalSubscribers: number;
  activeSubscribers: number;
  parentCount: number;
  businessCount: number;
  emailCount: number;
  telegramCount: number;
  dormantCount: number;
  unsubscribedCount: number;
  welcomeSentCount: number;
  pushActiveCount: number;
  pushStandaloneCount: number;
  pushParentCount: number;
  pushBusinessCount: number;
  recentLogs: FunnelLog[];
}

interface ChannelsStatus {
  pushConfigured: boolean;
  emailConfigured: boolean;
  telegramConfigured: boolean;
  telegramBotUsername: string | null;
}

export function AdminFunnelTab() {
  const [funnel, setFunnel] = useState<FunnelOverview | null>(null);
  const [channels, setChannels] = useState<ChannelsStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const [pushTitle, setPushTitle] = useState("Kido Desk · Бишкек");
  const [pushBody, setPushBody] = useState("");
  const [pushUrl, setPushUrl] = useState("/map");
  const [pushSegment, setPushSegment] = useState<"all" | "parent" | "business">("all");

  const loadFunnel = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/funnel", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setFunnel(json.funnel ?? null);
      setChannels(json.channels ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFunnel();
  }, [loadFunnel]);

  async function runMode(mode: "triggers" | "digest" | "push_broadcast") {
    setRunning(mode);
    setResultMsg(null);
    try {
      const payload =
        mode === "push_broadcast"
          ? {
              mode,
              title: pushTitle.trim(),
              body: pushBody.trim(),
              url: pushUrl.trim() || "/",
              segment: pushSegment,
            }
          : { mode };

      const res = await fetch("/api/funnel/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResultMsg(json.error || "Ошибка запуска");
        return;
      }

      if (mode === "push_broadcast") {
        setResultMsg(
          `Push отправлен: ${json.sent ?? 0} из ${json.targeted ?? 0} (ошибок: ${json.failed ?? 0})`
        );
        if ((json.sent ?? 0) > 0) setPushBody("");
      } else {
        setResultMsg(
          `Готово · Email: ${json.emailSent ?? 0}, TG: ${json.telegramSent ?? 0}, Push: ${json.pushSent ?? 0}, Спящих: ${json.dormantMarked ?? 0}`
        );
      }
      await loadFunnel();
    } finally {
      setRunning(null);
    }
  }

  if (loading && !funnel) {
    return (
      <div className="py-[40px] flex justify-center">
        <Loader2 className="size-[24px] animate-spin text-[#007de4]" />
      </div>
    );
  }

  return (
    <div className="space-y-[12px]">
      {/* Channel Status */}
      <div className="bg-white rounded-[24px] p-[16px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[#323232]">Каналы воронки</h2>
          <button
            type="button"
            onClick={() => void loadFunnel()}
            className="text-[#007de4] p-[4px]"
            aria-label="Обновить воронку"
          >
            <RefreshCw className={`size-[15px] ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-[8px]">
          {[
            { label: "Web Push", ok: channels?.pushConfigured, Icon: Bell },
            { label: "Email", ok: channels?.emailConfigured, Icon: Mail },
            { label: "Telegram", ok: channels?.telegramConfigured, Icon: Send },
          ].map(({ label, ok, Icon }) => (
            <div
              key={label}
              className={`rounded-[16px] p-[10px] text-center ${
                ok ? "bg-[#e7f8ee]" : "bg-[#f7faff]"
              }`}
            >
              <Icon
                className={`size-[16px] mx-auto mb-[4px] ${
                  ok ? "text-[#16a34a]" : "text-[#8a94a6]"
                }`}
              />
              <p className="text-[13px] font-semibold text-[#323232]">{label}</p>
              <p className={`text-[12px] ${ok ? "text-[#16a34a]" : "text-[#8a94a6]"}`}>
                {ok ? "Активен" : "Нужен ключ"}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Funnel Stats */}
      {funnel && (
        <div className="grid grid-cols-2 gap-[10px]">
          <div className="bg-white rounded-[22px] p-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <Users className="size-[17px] text-[#007de4] mb-[6px]" />
            <p className="text-[24px] font-semibold text-[#323232] leading-none">
              {funnel.activeSubscribers}
            </p>
            <p className="text-[13px] text-[#8a94a6] mt-[4px]">
              Активных (Род: {funnel.parentCount} · Биз: {funnel.businessCount})
            </p>
          </div>
          <div className="bg-white rounded-[22px] p-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <Smartphone className="size-[17px] text-[#007de4] mb-[6px]" />
            <p className="text-[24px] font-semibold text-[#323232] leading-none">
              {funnel.pushActiveCount}
            </p>
            <p className="text-[13px] text-[#8a94a6] mt-[4px]">
              Push-подписок (PWA: {funnel.pushStandaloneCount})
            </p>
          </div>
          <div className="bg-white rounded-[22px] p-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <Mail className="size-[17px] text-[#007de4] mb-[6px]" />
            <p className="text-[24px] font-semibold text-[#323232] leading-none">
              {funnel.emailCount}
            </p>
            <p className="text-[13px] text-[#8a94a6] mt-[4px]">
              Email · Приветствий: {funnel.welcomeSentCount}
            </p>
          </div>
          <div className="bg-white rounded-[22px] p-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
            <Send className="size-[17px] text-[#007de4] mb-[6px]" />
            <p className="text-[24px] font-semibold text-[#323232] leading-none">
              {funnel.telegramCount}
            </p>
            <p className="text-[13px] text-[#8a94a6] mt-[4px]">
              Telegram · Спящих: {funnel.dormantCount}
            </p>
          </div>
        </div>
      )}

      {/* Automation Controls */}
      <div className="bg-white rounded-[24px] p-[16px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
        <h2 className="text-[16px] font-semibold text-[#323232]">Автоматизация</h2>
        <div className="grid grid-cols-2 gap-[8px]">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={running !== null}
            onClick={() => void runMode("triggers")}
            className="h-[42px] rounded-full bg-[#007de4] text-white text-[14px] font-medium flex items-center justify-center gap-[6px] disabled:opacity-65"
          >
            {running === "triggers" ? (
              <Loader2 className="size-[14px] animate-spin" />
            ) : (
              <Play className="size-[13px]" />
            )}
            Триггеры
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={running !== null}
            onClick={() => void runMode("digest")}
            className="h-[42px] rounded-full bg-[#e5f2ff] text-[#007de4] text-[14px] font-medium flex items-center justify-center gap-[6px] disabled:opacity-65"
          >
            {running === "digest" ? (
              <Loader2 className="size-[14px] animate-spin" />
            ) : (
              <Mail className="size-[13px]" />
            )}
            Дайджест
          </motion.button>
        </div>
        {resultMsg && (
          <p className="text-[14px] text-center font-medium text-[#007de4] bg-[#f7faff] rounded-[14px] py-[8px] px-[10px]">
            {resultMsg}
          </p>
        )}
      </div>

      {/* Push Broadcast Form */}
      <div className="bg-white rounded-[24px] p-[16px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
        <h2 className="text-[16px] font-semibold text-[#323232]">
          Отправить Push в приложение
        </h2>
        <input
          type="text"
          value={pushTitle}
          onChange={(e) => setPushTitle(e.target.value)}
          placeholder="Заголовок уведомления"
          className="w-full h-[40px] rounded-[14px] bg-[#f7faff] px-[12px] text-[15px] text-[#323232] focus:outline-none"
        />
        <textarea
          rows={2}
          value={pushBody}
          onChange={(e) => setPushBody(e.target.value)}
          placeholder="Текст, например: Сегодня в парке Ынтымак чистый воздух — AQI 38!"
          className="w-full rounded-[14px] bg-[#f7faff] px-[12px] py-[9px] text-[15px] text-[#323232] focus:outline-none resize-none"
        />
        <div className="grid grid-cols-2 gap-[8px]">
          <input
            type="text"
            value={pushUrl}
            onChange={(e) => setPushUrl(e.target.value)}
            placeholder="/map"
            className="h-[38px] rounded-[14px] bg-[#f7faff] px-[12px] text-[14px] text-[#323232] focus:outline-none"
          />
          <select
            value={pushSegment}
            onChange={(e) =>
              setPushSegment(e.target.value as "all" | "parent" | "business")
            }
            className="h-[38px] rounded-[14px] bg-[#f7faff] px-[10px] text-[14px] text-[#323232] focus:outline-none"
          >
            <option value="all">Все подписчики</option>
            <option value="parent">Родители</option>
            <option value="business">Бизнес / услуги</option>
          </select>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          disabled={running !== null || !pushBody.trim()}
          onClick={() => void runMode("push_broadcast")}
          className="w-full h-[42px] rounded-full bg-[#007de4] text-white text-[15px] font-medium flex items-center justify-center gap-[6px] disabled:opacity-60"
        >
          {running === "push_broadcast" ? (
            <Loader2 className="size-[14px] animate-spin" />
          ) : (
            <Bell className="size-[14px]" />
          )}
          Отправить Push сейчас
        </motion.button>
      </div>

      {/* Recent Logs */}
      {funnel && funnel.recentLogs.length > 0 && (
        <div className="bg-white rounded-[24px] p-[16px] space-y-[8px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <h2 className="text-[16px] font-semibold text-[#323232]">
            Последние отправки
          </h2>
          <div className="divide-y divide-[#f0f4fa]">
            {funnel.recentLogs.slice(0, 12).map((log) => (
              <div key={log.id} className="py-[7px] flex items-center justify-between gap-[8px]">
                <div className="flex items-center gap-[7px] min-w-0">
                  {log.status === "sent" ? (
                    <CheckCircle2 className="size-[14px] text-[#16a34a] shrink-0" />
                  ) : (
                    <XCircle className="size-[14px] text-red-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#323232] truncate">
                      {log.channel} · {log.event_type}
                    </p>
                    {log.detail && (
                      <p className="text-[12.5px] text-[#8a94a6] truncate">{log.detail}</p>
                    )}
                  </div>
                </div>
                <span className="text-[12px] text-[#8a94a6] shrink-0">
                  {new Date(log.created_at).toLocaleDateString("ru-RU", {
                    day: "2-digit",
                    month: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
