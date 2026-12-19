import React, { useEffect, useRef, useState } from 'react';
import { Check, MessageCircleHeart, Send, Shield, Sparkles } from 'lucide-react';
import { askYoyoAssistant } from '../services/assistantService';
import { AppState, ChatActionProposal, ChatMessage, PrivateDataState } from '../types/yoyo';

interface AssistantViewProps {
  state: AppState;
  privateData: PrivateDataState;
  onAddMessages: (messages: ChatMessage[]) => void;
  onExecuteAction: (messageId: string, action: ChatActionProposal) => void;
  onToggleAIContextSharing: (allow: boolean) => void;
}

const QUICK_PROMPTS = [
  'عندي طاقة قليلة النهارده',
  'مش هقدر أذاكر دلوقتي',
  'عندي واجب أحياء',
  'عايزة أخرج ساعتين',
  'اتأخرت عن درس',
  'عايزة أراجع الفيزياء',
  'عندي امتحان قريب',
  'مش عارفة أبدأ منين',
  'لخصيلي إنجاز النهارده',
];

export const AssistantView: React.FC<AssistantViewProps> = ({
  state,
  privateData,
  onAddMessages,
  onExecuteAction,
  onToggleAIContextSharing,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiServerAvailable, setAiServerAvailable] = useState<boolean | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { aiAvailable?: boolean }) => setAiServerAvailable(Boolean(d.aiAvailable)))
      .catch(() => setAiServerAvailable(false));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [state.chatMessages.length, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    setInput('');
    setLoading(true);
    onAddMessages([userMsg]);

    const reply = await askYoyoAssistant(trimmed, state, privateData);
    const botMsg: ChatMessage = {
      id: `bot-${Date.now() + 1}`,
      role: 'assistant',
      text: reply.text,
      timestamp: new Date().toISOString(),
      source: reply.source,
      actions: reply.actions,
    };
    onAddMessages([botMsg]);
    setLoading(false);
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Assistant Header & Honest Mode Disclosure */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#F3E9F7] dark:bg-[#2E223D] flex items-center justify-center text-[#9D5C8A] dark:text-[#E5B2D6]">
            <MessageCircleHeart className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
              مساعدة يويو الشخصية ♡
            </h2>
            <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
              {aiServerAvailable === true
                ? 'متصلة بنموذج Gemini الذكي للمساعدة الفورية'
                : aiServerAvailable === false
                ? 'تعمل الآن بالنظام الذكي المحلي (قواعد ذكية مدمجة بدون الحاجة لاتصال خارجي)'
                : 'جاري التحقق من وضع المساعدة...'}
            </p>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#5A4D66] dark:text-[#CFC4DC] cursor-pointer">
          <input
            type="checkbox"
            checked={state.preferences.allowAIContextSharing}
            onChange={(e) => onToggleAIContextSharing(e.target.checked)}
            className="accent-[#9D5C8A]"
          />
          <Shield className="w-3.5 h-3.5 text-[#9D5C8A]" />
          <span>مشاركة جدول اليوم والواجبات لتحسين الاقتراحات (بدون البيانات الخاصة)</span>
        </label>
      </section>

      {/* Quick Prompt Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="px-3.5 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] hover:bg-[#F7F1FA] dark:hover:bg-[#272034] text-xs font-medium whitespace-nowrap shrink-0 min-h-[38px]"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Messages Area */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] flex flex-col h-[520px]">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {state.chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-start' : 'items-end'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2.5 ${
                  msg.role === 'user'
                    ? 'bg-[#9D5C8A] text-white'
                    : 'bg-[#FAF7FB] dark:bg-[#251F31] text-[#2A2133] dark:text-[#F4EFF8] border border-[#EAE2F0] dark:border-[#342B44]'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {msg.role === 'assistant' && msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.actions.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        disabled={act.applied}
                        onClick={() => onExecuteAction(msg.id, act)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 min-h-[34px] transition-colors ${
                          act.applied
                            ? 'bg-[#EBF5F0] text-[#457253] dark:bg-[#1F3528] dark:text-[#96CEAA]'
                            : 'bg-[#9D5C8A] text-white hover:bg-[#8A4D78]'
                        }`}
                      >
                        {act.applied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>تم التنفيذ</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{act.label}</span>
                          </>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {msg.role === 'assistant' && msg.source && (
                  <p className="text-[10px] text-[#8A7999] dark:text-[#9E8FB0]">
                    {msg.source === 'gemini' ? 'بواسطة Gemini AI' : 'النظام الذكي المحلي'}
                  </p>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-end">
              <div className="rounded-2xl px-4 py-3 bg-[#FAF7FB] dark:bg-[#251F31] text-xs text-[#736480] dark:text-[#B4A6C2]">
                بفكر لكِ في أنسب اقتراح بهدوء...
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3.5 border-t border-[#EAE2F0] dark:border-[#342B44] flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="احكيلي حاسة بإيه أو تحبي نرتب إيه..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm focus:outline-none focus:ring-2 focus:ring-[#9D5C8A]/40"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#9D5C8A] disabled:opacity-50 text-white text-sm font-medium min-h-[44px] flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span>إرسال</span>
          </button>
        </form>
      </section>
    </div>
  );
};
