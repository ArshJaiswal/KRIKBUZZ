import React, { useEffect, useState } from 'react';
import {
  Radio,
  ListChecks,
  Target,
  MessageSquare,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { apiFetch } from './lib/api.js';
import { useAuthStore } from './store/useAuthStore.js';
import { useMatchStore } from './store/useMatchStore.js';
import { useMatchSocket } from './hooks/useMatchSocket.js';
import { Header } from './components/Header.jsx';
import { ReconnectBanner } from './components/ReconnectBanner.jsx';
import { BroadcastScorecard } from './components/BroadcastScorecard.jsx';
import { LeftPitchAnimation, RightWagonWheel } from './components/SidePitchAnimation.jsx';
import { HeroEventBanner } from './components/HeroEventBanner.jsx';
import { MatchPulseChart } from './components/MatchPulseChart.jsx';
import { BallFeed } from './components/BallFeed.jsx';
import { PredictionSplitBar } from './components/PredictionSplitBar.jsx';
import { PredictionCard } from './components/PredictionCard.jsx';
import { LeaderboardCard } from './components/LeaderboardCard.jsx';
import { ChatPanel } from './components/ChatPanel.jsx';
import { AskMatchCard } from './components/AskMatchCard.jsx';
import { ScorecardView } from './components/ScorecardView.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { InningsSummaryModal } from './components/InningsSummaryModal.jsx';
import { MatchSkeleton } from './components/Skeleton.jsx';
import { MatchesLobby } from './components/MatchesLobby.jsx';

const TABS = [
  { id: 'live', label: 'Commentary', icon: Radio },
  { id: 'scorecard', label: 'Scorecard', icon: ListChecks },
  { id: 'predict', label: 'Predict', icon: Target },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'ask', label: 'Ask AI', icon: Sparkles },
  { id: 'leaders', label: 'Leaders', icon: Trophy },
];

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('krikbuzz_theme_v2') || 'light';
    } catch {
      return 'light';
    }
  });
  const [selectedMatchId, setSelectedMatchId] = useState(null); // null -> Matches Lobby
  const [matchesList, setMatchesList] = useState([]);
  const [lobbyLoading, setLobbyLoading] = useState(true);
  const [lobbyError, setLobbyError] = useState('');
  const [activeTab, setActiveTab] = useState('live');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [simulating, setSimulating] = useState(false);

  const { user, token, logout, openAuthModal } = useAuthStore();
  const {
    match,
    scorecard,
    balls,
    openOver,
    innings,
    splits,
    leaderboard,
    userEntry,
    summaries,
    latestSummary,
    connectionState,
    flashEvent,
    announcement,
    setMatchId,
    hydrateSnapshot,
    setLeaderboard,
    setChatMessages,
    setMyPredictions,
    clearLatestSummary,
  } = useMatchStore();

  const activeMatchId = selectedMatchId || 'demo';

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('krikbuzz_theme_v2', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  async function loadMatchesLobby() {
    setLobbyLoading(true);
    setLobbyError('');
    try {
      const res = await apiFetch('/api/matches');
      setMatchesList(res.matches || []);
    } catch (err) {
      setLobbyError(err.message || 'Could not load matches');
    } finally {
      setLobbyLoading(false);
    }
  }

  useEffect(() => {
    loadMatchesLobby();
  }, []);

  useEffect(() => {
    if (!selectedMatchId) return;
    let cancelled = false;
    setMatchId(selectedMatchId);
    async function loadInitial() {
      setLoading(true);
      setLoadError('');
      try {
        const [matchData, lbData, chatData] = await Promise.all([
          apiFetch(`/api/matches/${selectedMatchId}`),
          apiFetch(`/api/matches/${selectedMatchId}/leaderboard`, { token }),
          apiFetch(`/api/matches/${selectedMatchId}/chat?limit=50`),
        ]);
        if (cancelled) return;
        hydrateSnapshot(matchData);
        setLeaderboard(lbData.leaderboard || [], lbData.userEntry || null);
        setChatMessages(chatData.messages || []);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || 'Failed to load live match data.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [selectedMatchId, setMatchId, hydrateSnapshot, setLeaderboard, setChatMessages, token]);

  useEffect(() => {
    if (!token || !selectedMatchId) {
      setMyPredictions([]);
      return;
    }
    apiFetch(`/api/matches/${selectedMatchId}/predictions/me`, { token })
      .then((res) => setMyPredictions(res.predictions || []))
      .catch(() => {});
  }, [token, selectedMatchId, setMyPredictions]);

  useMatchSocket(selectedMatchId);

  async function handleAdminSimulate() {
    if (!token || user?.role !== 'admin') return;
    setSimulating(true);
    try {
      await apiFetch(`/api/matches/${activeMatchId}/simulate`, {
        method: 'POST',
        token,
      });
    } catch (err) {
      console.error('Simulate failed:', err.message);
    } finally {
      setSimulating(false);
    }
  }

  const latestBall = balls[0] || null;

  return (
    <div className="min-h-screen bg-kb-bg text-kb-text pb-12 transition-colors">
      {/* Screen-reader live score announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        user={user}
        onOpenAuth={openAuthModal}
        onLogout={logout}
        onAdminSimulate={handleAdminSimulate}
        simulating={simulating}
        showLobby={!selectedMatchId}
        matchStatus={selectedMatchId ? match?.status : 'live'}
        onOpenLobby={() => {
          setSelectedMatchId(null);
          loadMatchesLobby();
        }}
      />

      <ReconnectBanner connectionState={connectionState} />

      {!selectedMatchId ? (
        <MatchesLobby
          matches={matchesList}
          loading={lobbyLoading}
          error={lobbyError}
          onSelectMatch={(id) => {
            setSelectedMatchId(id);
            setActiveTab('live');
          }}
          onRetry={loadMatchesLobby}
        />
      ) : loading ? (
        <MatchSkeleton />
      ) : loadError ? (
        <main className="mx-auto max-w-lg px-4 py-16 text-center">
          <div className="rounded-2xl border border-red-200 bg-kb-card p-6 shadow-sm">
            <h1 className="text-lg font-bold text-red-600 mb-2">Unable to reach match server</h1>
            <p className="text-sm text-kb-muted mb-4">{loadError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#0F1D32] px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        </main>
      ) : (
        <main className="mx-auto max-w-[1440px] px-5 pt-5 grid grid-cols-1 xl:grid-cols-[232px_minmax(0,1fr)_232px] gap-5 items-start">
          {/* Left Widescreen Margin: Live Delivery & Different Shot Animation */}
          <div className="hidden xl:block sticky top-[76px]">
            <LeftPitchAnimation ball={latestBall} />
          </div>

          {/* Center Single-Focus Match Workspace */}
          <div className="w-full max-w-[880px] xl:max-w-none mx-auto min-w-0 space-y-4">
          {/* Compact Broadcast Scoreboard Header */}
          <BroadcastScorecard
            match={match}
            scorecard={scorecard}
            flashEvent={flashEvent}
          />

          {/* Non-blocking Innings Summary Banner (never covers live match) */}
          <InningsSummaryModal summary={latestSummary} onClose={clearLatestSummary} />

          {/* Clean Underline Tab Switcher */}
          <div className="border-b border-kb-border overflow-x-auto">
            <nav className="flex items-center gap-1 min-w-max" aria-label="Match sections">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'text-kb-primary'
                        : 'text-kb-muted hover:text-kb-text'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {tab.label}
                    {active && (
                      <span
                        className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-t-full bg-kb-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Active Tab Content — Clean Single-Focus View */}
          <div className="space-y-4">
            {activeTab === 'live' && (
              <>
                <HeroEventBanner ball={latestBall} flashEvent={flashEvent} />
                <BallFeed balls={balls} maxItems={25} />
                <MatchPulseChart overPulse={scorecard?.overPulse || []} />
                {summaries.length > 0 && (
                  <section className="rounded-2xl border border-kb-border bg-kb-card p-5">
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-kb-muted mb-2">
                      Innings Summary
                    </h2>
                    <p className="text-sm font-semibold text-kb-text mb-2">
                      {summaries[summaries.length - 1].summary}
                    </p>
                    <ul className="space-y-1 text-xs text-kb-muted list-disc pl-4">
                      {(summaries[summaries.length - 1].highlights || []).map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}

            {activeTab === 'scorecard' && <ScorecardView scorecard={scorecard} />}

            {activeTab === 'predict' && (
              <>
                <PredictionSplitBar
                  splits={splits}
                  openOver={openOver}
                  matchId={activeMatchId}
                  innings={innings}
                  cycle={scorecard?.cycle || 1}
                />
                <PredictionCard
                  matchId={activeMatchId}
                  innings={innings}
                  openOver={openOver}
                  scorecard={scorecard}
                />
              </>
            )}

            {activeTab === 'chat' && <ChatPanel matchId={activeMatchId} />}

            {activeTab === 'ask' && <AskMatchCard matchId={activeMatchId} />}

            {activeTab === 'leaders' && (
              <LeaderboardCard leaderboard={leaderboard} userEntry={userEntry} expanded />
            )}
          </div>
          </div>

          {/* Right Widescreen Margin: Live Wagon Wheel Shot Radar */}
          <div className="hidden xl:block sticky top-[76px]">
            <RightWagonWheel balls={balls} scorecard={scorecard} />
          </div>
        </main>
      )}

      <AuthModal />
    </div>
  );
}
