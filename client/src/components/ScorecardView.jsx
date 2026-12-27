import React, { useState } from 'react';

export function ScorecardView({ scorecard }) {
  const [selectedInnings, setSelectedInnings] = useState(scorecard?.innings || 1);

  if (!scorecard) {
    return (
      <div className="rounded-2xl border border-kb-border bg-kb-card p-6 text-center text-sm text-kb-muted">
        Scorecard will appear as soon as the first ball is bowled.
      </div>
    );
  }

  const inn = selectedInnings === 2 ? scorecard.innings2 : scorecard.innings1;
  const batters = inn?.batters || [];
  const bowlers = inn?.bowlers || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {[1, 2].map((num) => {
          const data = num === 1 ? scorecard.innings1 : scorecard.innings2;
          return (
            <button
              key={num}
              type="button"
              onClick={() => setSelectedInnings(num)}
              className={`rounded-xl border px-4 py-2 text-xs font-bold transition tabular-nums ${
                selectedInnings === num
                  ? 'border-kb-amber bg-kb-amber text-kb-amberFg'
                  : 'border-kb-border bg-kb-card text-kb-muted hover:text-kb-text'
              }`}
            >
              {data?.team || `Innings ${num}`} · {data?.runs ?? 0}/{data?.wickets ?? 0} ({data?.overs ?? '0.0'})
            </button>
          );
        })}
      </div>

      {/* Batting Table */}
      <div className="rounded-2xl border border-kb-border bg-kb-card overflow-hidden">
        <div className="border-b border-kb-border px-4 py-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-kb-text">{inn?.team} Batting</h3>
          <span className="text-xs text-kb-muted tabular-nums">
            Extras: {inn?.extras?.total ?? 0} (w {inn?.extras?.wide ?? 0}, nb {inn?.extras?.noball ?? 0}, b {inn?.extras?.bye ?? 0}, lb {inn?.extras?.legbye ?? 0})
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-kb-cardAlt/60 text-kb-muted uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Batter</th>
                <th className="px-3 py-2.5 text-right">R</th>
                <th className="px-3 py-2.5 text-right">B</th>
                <th className="px-3 py-2.5 text-right">4s</th>
                <th className="px-3 py-2.5 text-right">6s</th>
                <th className="px-4 py-2.5 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kb-border/60 tabular-nums">
              {batters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-kb-muted">
                    No batters yet in this innings.
                  </td>
                </tr>
              ) : (
                batters.map((bat) => (
                  <tr key={bat.name} className="hover:bg-kb-cardAlt/30">
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-kb-text">
                        {bat.name}
                        {!bat.out && <span className="text-kb-primary ml-1">*</span>}
                      </div>
                      <div className="text-[11px] text-kb-muted">{bat.dismissal}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-kb-text">{bat.runs}</td>
                    <td className="px-3 py-2.5 text-right text-kb-muted">{bat.balls}</td>
                    <td className="px-3 py-2.5 text-right text-kb-four">{bat.fours}</td>
                    <td className="px-3 py-2.5 text-right text-kb-six">{bat.sixes}</td>
                    <td className="px-4 py-2.5 text-right text-kb-muted">{bat.strikeRate}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bowling Table */}
      <div className="rounded-2xl border border-kb-border bg-kb-card overflow-hidden">
        <div className="border-b border-kb-border px-4 py-3">
          <h3 className="text-sm font-bold text-kb-text">Bowling</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-kb-cardAlt/60 text-kb-muted uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Bowler</th>
                <th className="px-3 py-2.5 text-right">O</th>
                <th className="px-3 py-2.5 text-right">R</th>
                <th className="px-3 py-2.5 text-right">W</th>
                <th className="px-4 py-2.5 text-right">Eco</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kb-border/60 tabular-nums">
              {bowlers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-kb-muted">
                    No bowlers yet in this innings.
                  </td>
                </tr>
              ) : (
                bowlers.map((bowl) => (
                  <tr key={bowl.name} className="hover:bg-kb-cardAlt/30">
                    <td className="px-4 py-2.5 font-semibold text-kb-text">{bowl.name}</td>
                    <td className="px-3 py-2.5 text-right text-kb-muted">{bowl.overs}</td>
                    <td className="px-3 py-2.5 text-right text-kb-text">{bowl.runs}</td>
                    <td className="px-3 py-2.5 text-right font-bold text-kb-wicket">{bowl.wickets}</td>
                    <td className="px-4 py-2.5 text-right text-kb-muted">{bowl.economy.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
