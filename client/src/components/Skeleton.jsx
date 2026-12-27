import React from 'react';

export function MatchSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 animate-pulse">
      <div className="lg:col-span-4 space-y-4">
        <div className="h-72 rounded-2xl bg-kb-card border border-kb-border" />
        <div className="h-44 rounded-2xl bg-kb-card border border-kb-border" />
      </div>
      <div className="lg:col-span-4 space-y-4">
        <div className="h-24 rounded-2xl bg-kb-card border border-kb-border" />
        <div className="h-72 rounded-2xl bg-kb-card border border-kb-border" />
        <div className="h-36 rounded-2xl bg-kb-card border border-kb-border" />
      </div>
      <div className="lg:col-span-4 space-y-4">
        <div className="h-40 rounded-2xl bg-kb-card border border-kb-border" />
        <div className="h-44 rounded-2xl bg-kb-card border border-kb-border" />
        <div className="h-56 rounded-2xl bg-kb-card border border-kb-border" />
      </div>
    </div>
  );
}
