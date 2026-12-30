"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  detectInAppBrowser,
  getAndroidChromeIntentUrl,
  type InAppBrowserInfo,
} from "@/lib/in-app-browser";
import {
  UiconCheck,
  UiconCopy,
  UiconEnvelope,
  UiconSpinner,
} from "@/components/ui/Uicons";

interface InAppBrowserAuthProps {
  nextPath?: string;
}

export function InAppBrowserAuth({ nextPath }: InAppBrowserAuthProps) {
  const [browser, setBrowser] = useState<InAppBrowserInfo>({
    isInApp: false,
    appName: null,
    isAndroid: false,
    isIOS: false,
  });
  const [copied, setCopied] = useState(false);
  const [currentUrl, setCurrentUrl] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setBrowser(detectInAppBrowser());
    setCurrentUrl(window.location.href);
  }, []);

  async function handleCopyLink() {
    const target = currentUrl || window.location.href;
    try {
      await navigator.clipboard.writeText(target);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const input = document.createElement("input");
      input.value = target;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      setStatus("error");
      setFeedback("Введите корректный адрес почты");
      return;
    }

    setStatus("loading");
    setFeedback(null);

    try {
      const supabase = createClient();
      const emailRedirectTo = nextPath
        ? `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(nextPath)}`
        : `${window.location.origin}/api/auth/callback`;

      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: { emailRedirectTo },
      });

      if (error) {
        setStatus("error");
        setFeedback("Не удалось отправить письмо. Попробуйте чуть позже.");
        return;
      }

      setStatus("sent");
      setFeedback("Ссылка для входа отправлена на почту — проверьте «Входящие» и «Спам».");
    } catch {
      setStatus("error");
      setFeedback("Ошибка сети. Попробуйте ещё раз.");
    }
  }

  return (
    <div className="space-y-[12px] text-left">
      {/* In-App Browser Warning for Instagram / Threads / Facebook / TikTok */}
      {browser.isInApp && (
        <div className="rounded-[20px] bg-[#fff4e5] border border-[#f59e0b]/25 p-[13px] space-y-[9px]">
          <p className="text-[13.5px] text-[#323232] leading-[1.4]">
            <b>Google блокирует вход внутри {browser.appName}.</b> Нажмите{" "}
            <b>⋯</b> справа сверху → <b>«Открыть в браузере»</b> ({browser.isIOS ? "Safari" : "Chrome"})
            или войдите по почте ниже.
          </p>
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex-1 h-[36px] rounded-full bg-white text-[#323232] text-[13px] font-semibold flex items-center justify-center gap-[6px] shadow-[0_2px_6px_rgba(0,0,0,0.06)] active:scale-[0.98] transition-transform"
            >
              {copied ? (
                <>
                  <UiconCheck className="size-[14px] text-[#16a34a]" />
                  <span>Скопировано</span>
                </>
              ) : (
                <>
                  <UiconCopy className="size-[14px]" />
                  <span>Скопировать ссылку</span>
                </>
              )}
            </button>
            {browser.isAndroid && currentUrl && (
              <a
                href={getAndroidChromeIntentUrl(currentUrl)}
                className="flex-1 h-[36px] rounded-full bg-[#007de4] text-white text-[13px] font-semibold flex items-center justify-center whitespace-nowrap active:scale-[0.98] transition-transform"
              >
                Открыть в Chrome
              </a>
            )}
          </div>
        </div>
      )}

      {/* Email Magic Link Divider & Form */}
      <div className="flex items-center gap-[10px]">
        <span className="flex-1 h-px bg-[#f0f4fa]" />
        <span className="text-[12.5px] font-medium text-[#8a94a6] shrink-0">
          или по почте
        </span>
        <span className="flex-1 h-px bg-[#f0f4fa]" />
      </div>

      <form onSubmit={handleEmailLogin} className="space-y-[8px]">
        <div className="h-[46px] rounded-full bg-[#f0f4fa] px-[14px] flex items-center gap-[8px]">
          <UiconEnvelope className="size-[16px] text-[#8a94a6] shrink-0" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Ваш email (например, anna@mail.ru)"
            className="w-full min-w-0 bg-transparent text-[15px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={status === "loading" || status === "sent"}
          className="w-full h-[44px] rounded-full bg-[#deeaff] hover:bg-[#cfe2ff] text-[#007de4] text-[14.5px] font-semibold flex items-center justify-center gap-[7px] transition-colors disabled:opacity-70"
        >
          {status === "loading" ? (
            <>
              <UiconSpinner className="size-[15px] animate-spin" />
              <span>Отправляем...</span>
            </>
          ) : status === "sent" ? (
            <>
              <UiconCheck className="size-[15px]" />
              <span>Письмо отправлено</span>
            </>
          ) : (
            <span>Получить ссылку на почту</span>
          )}
        </button>
        {feedback && (
          <p
            className={`text-[13px] text-center leading-[1.35] font-medium ${
              status === "error" ? "text-red-500" : "text-[#16a34a]"
            }`}
          >
            {feedback}
          </p>
        )}
      </form>
    </div>
  );
}
