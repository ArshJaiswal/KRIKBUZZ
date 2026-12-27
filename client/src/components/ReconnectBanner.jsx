import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

export function ReconnectBanner({ connectionState }) {
  if (connectionState === 'connected' || connectionState === 'connecting') return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-[1400px] px-4 pt-2"
    >
      <div className="flex items-center justify-center gap-2 rounded-xl border border-kb-amber/50 bg-kb-amber/15 px-4 py-2 text-xs font-semibold text-kb-amber">
        {connectionState === 'reconnecting' ? (
          <>
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            Reconnecting, catching up on missed balls...
          </>
        ) : (
          <>
            <WifiOff className="h-3.5 w-3.5" />
            You are offline — showing cached scorecard
          </>
        )}
      </div>
    </div>
  );
}
