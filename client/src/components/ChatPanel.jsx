import React, { useState, useRef, useEffect } from 'react';
import { Send, ShieldAlert } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useMatchStore } from '../store/useMatchStore.js';

export function ChatPanel({ matchId }) {
  const { token, user, openAuthModal } = useAuthStore();
  const { chatMessages, addChatMessage } = useMatchStore();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [chatMessages.length]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const trimmed = text.trim();
    if (!trimmed) return;
    if (!token) {
      openAuthModal();
      return;
    }
    setSending(true);
    try {
      const res = await apiFetch(`/api/matches/${matchId}/chat`, {
        method: 'POST',
        token,
        body: { text: trimmed },
      });
      if (res.message) addChatMessage(res.message);
      setText('');
    } catch (err) {
      if (err.status === 422) {
        setError(`Blocked by moderation: ${err.message}`);
      } else if (err.status === 429) {
        setError(`Rate limited: ${err.message}`);
      } else {
        setError(err.message || 'Could not send message');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      className="rounded-2xl border border-kb-border bg-kb-card p-5 h-full flex flex-col justify-between"
      aria-label="Fan chat"
    >
      <div className="flex flex-col min-h-0 flex-1">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-kb-muted whitespace-nowrap">
            Fan chat
          </h2>
          <span className="text-[10px] font-medium text-kb-muted whitespace-nowrap">AI moderated</span>
        </div>

        <div
          ref={listRef}
          className="mb-3 space-y-2 max-h-[380px] min-h-[240px] overflow-y-auto pr-1 flex-1"
        >
          {chatMessages.length === 0 ? (
            <p className="py-4 text-xs text-kb-muted">
              No messages yet — say hello to fellow fans!
            </p>
          ) : (
            chatMessages.map((msg) => {
              const isMine = user && msg.userId === user.id;
              return (
                <div key={msg.id} className="text-xs leading-relaxed">
                  <span
                    className={`font-bold mr-1.5 ${
                      isMine ? 'text-kb-primary' : 'text-kb-four'
                    }`}
                  >
                    {isMine ? 'You' : msg.userName}
                  </span>
                  <span className="text-kb-text break-words">{msg.text}</span>
                </div>
              );
            })
          )}
        </div>

        {error && (
          <div
            className="mb-2 flex items-start gap-1.5 rounded-lg bg-kb-wicket/15 px-2.5 py-1.5 text-[11px] text-kb-wicket"
            role="alert"
          >
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={token ? 'Say something…' : 'Sign in to chat…'}
          maxLength={300}
          aria-label="Chat message"
          className="flex-1 min-w-0 h-9 rounded-xl border border-kb-border bg-kb-bg px-3 text-xs text-kb-text placeholder:text-kb-muted focus:border-kb-amber focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-kb-amber hover:bg-amber-500/25 disabled:opacity-60 transition"
          aria-label="Send chat message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
