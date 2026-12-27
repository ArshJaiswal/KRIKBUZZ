import React from 'react';
import { Sun, Moon, LogIn, Zap, LayoutGrid } from 'lucide-react';

export function Header({
  theme,
  onToggleTheme,
  user,
  onOpenAuth,
  onLogout,
  onAdminSimulate,
  simulating,
  showLobby,
  onOpenLobby,
  matchStatus,
}) {
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  return (
    <header className="sticky top-0 z-30 border-b border-kb-border bg-kb-card/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-3">
        {/* Brand mark (clicking opens Matches Lobby) */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenLobby}
            className="flex items-center gap-2.5 text-left shrink-0"
            title="View all matches"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F1D32] dark:bg-[#10B981] font-score text-lg font-extrabold text-white dark:text-[#022C22] leading-none">
              K
            </span>
            <span className="text-base font-extrabold tracking-tight text-kb-text">
              Krik<span className="text-kb-primary">buzz</span>
            </span>
          </button>

          {!showLobby && (
            <button
              type="button"
              onClick={onOpenLobby}
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-kb-border bg-kb-cardAlt px-2.5 py-1 text-[11px] font-semibold text-kb-muted hover:text-kb-text transition whitespace-nowrap"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              All matches
            </button>
          )}

          {matchStatus === 'completed' ? (
            <span className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-kb-cardAlt border border-kb-border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-kb-muted whitespace-nowrap">
              Completed
            </span>
          ) : matchStatus === 'upcoming' ? (
            <span className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-kb-amber whitespace-nowrap">
              Upcoming
            </span>
          ) : (
            <span className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-red-500/10 border border-red-500/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400 whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500 pulse-dot" aria-hidden="true" />
              Live
            </span>
          )}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2 shrink-0">
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={onAdminSimulate}
              disabled={simulating}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-kb-primary px-3 py-1.5 text-xs font-semibold text-kb-primaryFg whitespace-nowrap hover:opacity-90 disabled:opacity-60 transition"
              title="Admin: bowl next ball immediately"
            >
              <Zap className="h-3.5 w-3.5" />
              {simulating ? 'Bowling...' : 'Next ball'}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-kb-border bg-kb-cardAlt text-kb-muted hover:text-kb-text transition shrink-0"
            aria-label={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-kb-amber" />
            ) : (
              <Moon className="h-4 w-4 text-kb-text" />
            )}
          </button>

          {user ? (
            <button
              type="button"
              onClick={onLogout}
              title={`Signed in as ${user.name}${user.role === 'admin' ? ' (Admin)' : ''} — click to sign out`}
              aria-label="Sign out"
              className="flex h-8 items-center gap-2 rounded-lg border border-kb-border bg-kb-cardAlt px-2.5 text-xs font-semibold text-kb-text hover:border-red-400 hover:text-red-600 transition shrink-0"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F1D32] text-[10px] font-bold text-white">
                {initials || 'U'}
              </span>
              <span className="hidden sm:inline max-w-[90px] truncate">{user.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0F1D32] dark:bg-kb-primary px-3.5 text-xs font-semibold text-white dark:text-[#022C22] whitespace-nowrap hover:opacity-90 transition shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
