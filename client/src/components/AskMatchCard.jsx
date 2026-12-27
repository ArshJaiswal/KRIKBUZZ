import React, { useState } from 'react';
import { Sparkles, Mic, MicOff, Send } from 'lucide-react';
import { apiFetch } from '../lib/api.js';

const QUICK_QUESTIONS = [
  'Who is the top scorer?',
  'What is the run rate?',
  'Last wicket?',
  'How many boundaries?',
];

export function AskMatchCard({ matchId }) {
  const [question, setQuestion] = useState('');
  const [lastQ, setLastQ] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');

  async function submitQuestion(qText) {
    const trimmed = String(qText || '').trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    setLastQ(trimmed);
    try {
      const res = await apiFetch(`/api/matches/${matchId}/ask`, {
        method: 'POST',
        body: { question: trimmed },
      });
      setAnswer(res.answer || 'No answer available.');
      setQuestion('');
    } catch (err) {
      setError(err.message || 'Could not answer right now');
    } finally {
      setLoading(false);
    }
  }

  function handleVoiceAsk() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Voice input is not supported in this browser — type your question below.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    setError('');
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuestion(transcript);
        submitQuestion(transcript);
      }
    };
    recognition.onerror = () => {
      setError('Could not capture voice. Please try typing.');
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognition.start();
  }

  return (
    <section
      className="rounded-2xl border border-kb-border bg-kb-card p-5 h-full flex flex-col justify-between"
      aria-label="Ask the match AI"
    >
      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-kb-muted whitespace-nowrap">
            <Sparkles className="h-3.5 w-3.5 text-kb-amber" />
            Ask the match
          </h2>
          <span className="text-[10px] font-medium text-kb-muted whitespace-nowrap">Grounded AI</span>
        </div>

        {/* Answer box */}
        {loading ? (
          <div className="mb-3 text-xs text-kb-muted animate-pulse">Querying match stats...</div>
        ) : answer ? (
          <div className="mb-3 text-xs">
            {lastQ && <div className="font-semibold text-kb-text mb-0.5">{lastQ}</div>}
            <div className="text-kb-muted leading-relaxed">{answer}</div>
          </div>
        ) : (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitQuestion(q)}
                disabled={loading}
                className="rounded-full border border-kb-border bg-kb-bg px-2.5 py-1 text-[11px] font-medium text-kb-muted hover:border-kb-amber hover:text-kb-text transition"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mb-2 text-[11px] text-kb-wicket" role="alert">
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="flex items-center gap-2 pt-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Who is the top scorer?"
          maxLength={300}
          aria-label="Ask a question about the match"
          className="flex-1 min-w-0 h-9 rounded-xl border border-kb-border bg-kb-bg px-3 text-xs text-kb-text placeholder:text-kb-muted focus:border-kb-amber focus:outline-none"
        />
        <button
          type="button"
          onClick={handleVoiceAsk}
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
            listening
              ? 'border-kb-wicket bg-kb-wicket text-white'
              : 'border-kb-border bg-kb-cardAlt text-kb-muted hover:text-kb-text'
          }`}
          aria-label="Ask with voice"
          title="Ask with voice"
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-kb-amber hover:bg-amber-500/25 disabled:opacity-60 transition"
          aria-label="Submit question"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
