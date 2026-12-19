import { useEffect, useRef, useState } from 'react';
import { HeartHandshake, Send, Sparkles, Trash2 } from 'lucide-react';

type SupportMood = 'support' | 'mad' | 'sad' | 'relationship' | 'general';

interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

const MOOD_OPTIONS: Array<{ id: SupportMood; label: string; hint: string }> = [
  { id: 'support', label: 'Just Talk', hint: 'Calm, supportive chat about whatever is on your mind.' },
  { id: 'mad', label: 'Feeling Mad', hint: 'Vent safely and cool down without judgment.' },
  { id: 'sad', label: 'Feeling Sad', hint: 'Gentle encouragement when things feel heavy.' },
  { id: 'relationship', label: 'BF / GF Advice', hint: 'Talk through fights, mixed signals, or texts calmly.' },
  { id: 'general', label: 'Help w/ Anything', hint: 'Games, homework, ideas, writing, or quick answers.' },
];

const STARTER_PROMPTS: Record<SupportMood, string[]> = {
  support: [
    "I've had a long day and just want someone to listen.",
    'Can you help me organize what is stressing me out?',
    'Tell me something encouraging right now.',
  ],
  mad: [
    "I'm really frustrated and need to vent.",
    'Help me calm down before I text something I regret.',
    'Give me a quick 1-minute reset exercise.',
  ],
  sad: [
    "I'm feeling really down today and don't know why.",
    'Help me feel a little less alone right now.',
    'Give me one small, easy thing I can do to feel better.',
  ],
  relationship: [
    'My bf/gf and I had an argument. How do I talk it out calmly?',
    'Help me write an honest text without sounding mean.',
    'How do I tell someone I need a little space nicely?',
  ],
  general: [
    'Give me tips to get better at Build Duel 1v1.',
    'Help me brainstorm a cool HTML website idea.',
    'Explain a tough homework topic simply.',
  ],
};

export function AiSupportView() {
  const [mood, setMood] = useState<SupportMood>('support');
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;
    setError('');

    const userMsg: AiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood,
          messages: nextHistory.slice(-14).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not reach PixelRush AI right now.');
        return;
      }
      const replyText = typeof data?.reply === 'string' ? data.reply.trim() : '';
      if (!replyText) {
        setError('PixelRush AI returned an empty reply. Please try again.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch {
      setError('Network error while talking to PixelRush AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const activeMood = MOOD_OPTIONS.find((m) => m.id === mood) ?? MOOD_OPTIONS[0];

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-5">
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-secondary)]">
            <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
            Supportive AI Companion
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            PixelRush AI
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Here to listen and help with anything — venting when you&apos;re mad or sad, talking through bf/gf stuff, school, or games.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError('');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-rose-300 cursor-pointer shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Chat
          </button>
        )}
      </div>

      {/* Mood / topic selector */}
      <div className="flex flex-wrap items-center gap-2">
        {MOOD_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMood(opt.id)}
            className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              mood === opt.id
                ? 'pr-glow-btn border-transparent'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Chat card */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div
          ref={feedRef}
          className="h-[420px] overflow-y-auto p-5 space-y-4"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 text-center max-w-lg mx-auto">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--accent-primary)]">
                <Sparkles className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {activeMood.label}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {activeMood.hint}
                </p>
              </div>
              <div className="flex w-full flex-col gap-2">
                {STARTER_PROMPTS[mood].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-left text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent-primary)] text-white rounded-br-sm'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-sm border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs text-[var(--text-muted)]">
                Thinking...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="border-t border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300" role="alert">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Say what's on your mind..."
            aria-label="Message PixelRush AI"
            maxLength={1200}
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="pr-glow-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Send
          </button>
        </form>
      </div>

      <p className="text-center text-xs text-[var(--text-muted)]">
        PixelRush AI is here to support you, not replace real people or professional help. If you ever feel overwhelmed or unsafe, talk to a trusted friend, family member, or call/text 988 (US &amp; Canada).
      </p>
    </section>
  );
}
