import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import type { AssistantResultCard } from "@/lib/aiService";
import { askStudentAssistant } from "@/lib/api/platform-fn";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  results?: AssistantResultCard[];
  complaintId?: string;
};

const QUICK_PROMPTS = [
  "شقة في الدقي أقل من 10000",
  "مواصلات لجامعة القاهرة",
  "أماكن مذاكرة هادئة",
  "عروض للطلاب",
  "عندي شكوى بخصوص سعر رحلة",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "أهلاً بك في مساعد سهل الذكي! اسألني عن السكن، المواصلات، أماكن المذاكرة، أو عروض الطلاب — ويمكنك أيضاً وصف أي مشكلة وسأسجلها فوراً كشكوى في لوحة الإدارة.",
};

// واجهة الشات العائمة للمساعد الشخصي للطالب (Student AI Assistant Widget).
export function StudentAssistantWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [modeLabel, setModeLabel] = useState("Mock AI");
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || busy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setBusy(true);

    try {
      const res = await askStudentAssistant({
        data: {
          message: text,
          userName: user?.user_metadata?.full_name,
          userEmail: user?.email,
        },
      });
      const payload = res.data;
      if (payload.engine === "gemini") setModeLabel("Gemini AI");
      else setModeLabel("Mock AI");

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: payload.reply,
        results: payload.results,
        complaintId: payload.createdComplaint?.id,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: "عذراً، حدث خطأ مؤقت أثناء البحث. حاول مرة أخرى بعد لحظات.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-5 left-5 z-50" dir="rtl">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-testid="ai-chat-toggle"
          className="inline-flex items-center gap-2 rounded-full bg-[#07998e] px-5 py-3.5 text-sm font-bold text-white shadow-[0_12px_32px_rgba(7,153,142,0.35)] transition-transform hover:-translate-y-0.5 hover:bg-[#087e77] dark:bg-[#0d9d91] dark:hover:bg-[#07998e]"
        >
          <Sparkles className="h-4 w-4 text-[#d7efea]" />
          <span>مساعد سهل الذكي</span>
        </button>
      ) : (
        <div
          data-testid="ai-chat-panel"
          className="flex h-[540px] w-[min(92vw,390px)] flex-col overflow-hidden rounded-[22px] border border-[#dce8e5] bg-white shadow-[0_22px_60px_rgba(13,43,60,0.22)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#12384c] px-4 py-3.5 text-white dark:border-b dark:border-[#244b60] dark:bg-[#091f2c]">
            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 place-items-center rounded-[12px] bg-[#0d9d91]">
                <Bot className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold">مساعد سهل الذكي</p>
                <span className="inline-block rounded-full bg-[#56c9b8]/20 px-2 py-0.5 text-[10px] font-semibold text-[#56c9b8]">
                  SAHL AI · {modeLabel}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMessages([INITIAL_MESSAGE])}
                title="محادثة جديدة"
                aria-label="محادثة جديدة"
                className="rounded-lg p-1.5 text-[#b6c9cd] hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق المساعد"
                className="rounded-lg p-1.5 text-[#b6c9cd] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-[#e4eeeb] bg-[#f7faf9] px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="shrink-0 rounded-full border border-[#dce8e5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#536a75] transition-colors hover:border-[#07998e] hover:text-[#078d83]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#f7faf9] p-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-start" : "items-end"}`}
              >
                <div
                  className={`max-w-[92%] whitespace-pre-line rounded-[14px] px-3.5 py-2.5 text-xs leading-6 ${
                    msg.role === "user"
                      ? "bg-[#12384c] text-white dark:bg-[#0d9d91] dark:text-white"
                      : "border border-[#e4eeeb] bg-white text-[#173246]"
                  }`}
                >
                  {msg.text}
                </div>

                {msg.complaintId && (
                  <div
                    data-testid="ai-complaint-created"
                    className="mt-2 flex w-full items-center gap-2 rounded-[12px] border border-[#07998e]/30 bg-[#e9f7f4] px-3 py-2 text-[11px] font-semibold text-[#078d83]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>تم إنشاء تذكرة شكوى بنجاح (رقم: {msg.complaintId.slice(0, 8)})</span>
                  </div>
                )}

                {msg.results && msg.results.length > 0 && (
                  <div className="mt-2 w-full space-y-2">
                    {msg.results.map((card) => (
                      <Link
                        key={`${card.kind}-${card.id}`}
                        to={card.href}
                        data-testid="ai-result-card"
                        onClick={() => setOpen(false)}
                        className="group flex items-center justify-between gap-2 rounded-[12px] border border-[#e4eeeb] bg-white p-3 transition-all hover:border-[#07998e] hover:shadow-sm"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-[#e6f6f2] px-2 py-0.5 text-[10px] font-bold text-[#078e84]">
                              {card.kindLabel}
                            </span>
                            {card.badge && (
                              <span className="rounded-full bg-[#0d9d91] px-2 py-0.5 text-[10px] font-bold text-white">
                                {card.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs font-bold text-[#17394b] group-hover:text-[#07998e]">
                            {card.title}
                          </p>
                          <p className="truncate text-[11px] text-[#7d929b]">{card.subtitle}</p>
                          <p className="mt-1 text-xs font-bold text-[#07998e]">{card.priceLabel}</p>
                        </div>
                        <ArrowLeft className="h-4 w-4 shrink-0 text-[#07998e] transition-transform group-hover:-translate-x-1" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-[#6b8089]">
                <Loader2 className="h-4 w-4 animate-spin text-[#07998e]" />
                <span>جاري البحث في بيانات سهل...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#e4eeeb] bg-white p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              data-testid="ai-chat-input"
              placeholder="اسأل عن سكن، مواصلات، أو اكتب شكوى..."
              className="flex-1 rounded-[10px] border border-[#dce8e5] bg-[#f7faf9] px-3 py-2 text-xs text-[#173246] placeholder:text-[#7d929b] focus:border-[#07998e] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              data-testid="ai-chat-send"
              aria-label="إرسال"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#07998e] text-white transition-colors hover:bg-[#087e77] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          <div className="flex items-center justify-center gap-1 border-t border-[#e9efed] bg-[#f7faf9] px-3 py-1.5 text-[10px] text-[#7d929b]">
            <AlertCircle className="h-3 w-3 text-[#07998e]" />
            <span>يبحث مباشرة داخل بيانات سهل المحلية بدون مفاتيح API خارجية</span>
          </div>
        </div>
      )}
    </div>
  );
}
