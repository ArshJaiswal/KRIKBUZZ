import React from 'react';
import { Radio, Target, MessageSquare, Sparkles, Trophy } from 'lucide-react';

const TABS = [
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'predict', label: 'Predict', icon: Target },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'ask', label: 'Ask', icon: Sparkles },
  { id: 'leaders', label: 'Leaders', icon: Trophy },
];

export function MobileNav({ activeTab, onSelectTab }) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-kb-border bg-kb-bg/95 backdrop-blur-md lg:hidden"
      aria-label="Mobile match sections"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2 py-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-bold transition ${
                active
                  ? 'bg-kb-primary text-kb-primaryFg'
                  : 'text-kb-muted hover:text-kb-text'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
