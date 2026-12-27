/**
 * Realistic scripted 2-innings T20 Mini match (6 overs per innings).
 * Punjab Panthers vs Mumbai Mavericks.
 * Includes wides, no-balls, byes, leg-byes, fours, sixes, bowled, caught, lbw, and a run-out.
 * Loops forever with an incrementing cycle number while `seq` strictly increases.
 */

function b(innings, over, ball, batter, bowler, runsBat, opts = {}) {
  return {
    innings,
    over,
    ball,
    batter,
    nonStriker: opts.nonStriker || '',
    bowler,
    runsBat,
    extraType: opts.extraType || null,
    extraRuns: opts.extraRuns || 0,
    wicket: opts.wicket || null,
    isLegal: opts.extraType !== 'wide' && opts.extraType !== 'noball',
  };
}

export const DEMO_SCRIPT = [
  // ================= INNINGS 1: Punjab Panthers =================
  // Over 1 (J. Bumrah) — 11 runs
  b(1, 1, 1, 'R. Sharma', 'J. Bumrah', 1, { nonStriker: 'S. Gill' }),
  b(1, 1, 2, 'S. Gill', 'J. Bumrah', 4, { nonStriker: 'R. Sharma' }),
  b(1, 1, 3, 'S. Gill', 'J. Bumrah', 0, { nonStriker: 'R. Sharma' }),
  b(1, 1, 4, 'S. Gill', 'J. Bumrah', 0, { nonStriker: 'R. Sharma', extraType: 'wide', extraRuns: 1 }),
  b(1, 1, 4, 'S. Gill', 'J. Bumrah', 1, { nonStriker: 'R. Sharma' }),
  b(1, 1, 5, 'R. Sharma', 'J. Bumrah', 4, { nonStriker: 'S. Gill' }),
  b(1, 1, 6, 'R. Sharma', 'J. Bumrah', 0, { nonStriker: 'S. Gill' }),

  // Over 2 (T. Boult) — 8 runs, 1 wicket
  b(1, 2, 1, 'S. Gill', 'T. Boult', 2, { nonStriker: 'R. Sharma' }),
  b(1, 2, 2, 'S. Gill', 'T. Boult', 0, {
    nonStriker: 'R. Sharma',
    wicket: { kind: 'caught', playerOut: 'S. Gill', fielder: 'S. Yadav' },
  }),
  b(1, 2, 3, 'P. Singh', 'T. Boult', 0, { nonStriker: 'R. Sharma' }),
  b(1, 2, 4, 'P. Singh', 'T. Boult', 4, { nonStriker: 'R. Sharma' }),
  b(1, 2, 5, 'P. Singh', 'T. Boult', 1, { nonStriker: 'R. Sharma' }),
  b(1, 2, 6, 'R. Sharma', 'T. Boult', 0, { nonStriker: 'P. Singh', extraType: 'legbye', extraRuns: 1 }),

  // Over 3 (R. Chahar) — 16 runs
  b(1, 3, 1, 'P. Singh', 'R. Chahar', 6, { nonStriker: 'R. Sharma' }),
  b(1, 3, 2, 'P. Singh', 'R. Chahar', 1, { nonStriker: 'R. Sharma' }),
  b(1, 3, 3, 'R. Sharma', 'R. Chahar', 6, { nonStriker: 'P. Singh' }),
  b(1, 3, 4, 'R. Sharma', 'R. Chahar', 1, { nonStriker: 'P. Singh' }),
  b(1, 3, 5, 'P. Singh', 'R. Chahar', 2, { nonStriker: 'R. Sharma' }),
  b(1, 3, 6, 'P. Singh', 'R. Chahar', 0, { nonStriker: 'R. Sharma' }),

  // Over 4 (H. Pandya) — 5 runs, 1 wicket (run out)
  b(1, 4, 1, 'R. Sharma', 'H. Pandya', 1, { nonStriker: 'P. Singh' }),
  b(1, 4, 2, 'P. Singh', 'H. Pandya', 0, { nonStriker: 'R. Sharma' }),
  b(1, 4, 3, 'P. Singh', 'H. Pandya', 0, {
    nonStriker: 'R. Sharma',
    wicket: { kind: 'runout', playerOut: 'P. Singh', fielder: 'I. Kishan' },
  }),
  b(1, 4, 4, 'S. Curran', 'H. Pandya', 1, { nonStriker: 'R. Sharma' }),
  b(1, 4, 5, 'R. Sharma', 'H. Pandya', 2, { nonStriker: 'S. Curran' }),
  b(1, 4, 6, 'R. Sharma', 'H. Pandya', 1, { nonStriker: 'S. Curran' }),

  // Over 5 (J. Bumrah) — 14 runs, 1 wicket
  b(1, 5, 1, 'R. Sharma', 'J. Bumrah', 4, { nonStriker: 'S. Curran' }),
  b(1, 5, 2, 'R. Sharma', 'J. Bumrah', 1, { nonStriker: 'S. Curran', extraType: 'noball', extraRuns: 1 }),
  b(1, 5, 2, 'S. Curran', 'J. Bumrah', 6, { nonStriker: 'R. Sharma' }),
  b(1, 5, 3, 'S. Curran', 'J. Bumrah', 0, {
    nonStriker: 'R. Sharma',
    wicket: { kind: 'bowled', playerOut: 'S. Curran' },
  }),
  b(1, 5, 4, 'J. Sharma', 'J. Bumrah', 1, { nonStriker: 'R. Sharma' }),
  b(1, 5, 5, 'R. Sharma', 'J. Bumrah', 0, { nonStriker: 'J. Sharma' }),
  b(1, 5, 6, 'R. Sharma', 'J. Bumrah', 1, { nonStriker: 'J. Sharma' }),

  // Over 6 (T. Boult) — 15 runs, 1 wicket
  b(1, 6, 1, 'R. Sharma', 'T. Boult', 6, { nonStriker: 'J. Sharma' }),
  b(1, 6, 2, 'R. Sharma', 'T. Boult', 4, { nonStriker: 'J. Sharma' }),
  b(1, 6, 3, 'R. Sharma', 'T. Boult', 0, {
    nonStriker: 'J. Sharma',
    wicket: { kind: 'lbw', playerOut: 'R. Sharma' },
  }),
  b(1, 6, 4, 'H. Brar', 'T. Boult', 0, { nonStriker: 'J. Sharma', extraType: 'bye', extraRuns: 1 }),
  b(1, 6, 5, 'J. Sharma', 'T. Boult', 4, { nonStriker: 'H. Brar' }),
  b(1, 6, 6, 'J. Sharma', 'T. Boult', 0, { nonStriker: 'H. Brar' }),

  // ================= INNINGS 2: Mumbai Mavericks =================
  // Over 1 (A. Singh) — 9 runs
  b(2, 1, 1, 'I. Kishan', 'A. Singh', 4, { nonStriker: 'S. Yadav' }),
  b(2, 1, 2, 'I. Kishan', 'A. Singh', 0, { nonStriker: 'S. Yadav' }),
  b(2, 1, 3, 'I. Kishan', 'A. Singh', 1, { nonStriker: 'S. Yadav' }),
  b(2, 1, 4, 'S. Yadav', 'A. Singh', 2, { nonStriker: 'I. Kishan' }),
  b(2, 1, 5, 'S. Yadav', 'A. Singh', 0, { nonStriker: 'I. Kishan', extraType: 'wide', extraRuns: 1 }),
  b(2, 1, 5, 'S. Yadav', 'A. Singh', 1, { nonStriker: 'I. Kishan' }),
  b(2, 1, 6, 'I. Kishan', 'A. Singh', 0, { nonStriker: 'S. Yadav' }),

  // Over 2 (K. Rabada) — 4 runs, 1 wicket
  b(2, 2, 1, 'S. Yadav', 'K. Rabada', 1, { nonStriker: 'I. Kishan' }),
  b(2, 2, 2, 'I. Kishan', 'K. Rabada', 0, {
    nonStriker: 'S. Yadav',
    wicket: { kind: 'bowled', playerOut: 'I. Kishan' },
  }),
  b(2, 2, 3, 'T. Varma', 'K. Rabada', 0, { nonStriker: 'S. Yadav' }),
  b(2, 2, 4, 'T. Varma', 'K. Rabada', 2, { nonStriker: 'S. Yadav' }),
  b(2, 2, 5, 'T. Varma', 'K. Rabada', 1, { nonStriker: 'S. Yadav' }),
  b(2, 2, 6, 'S. Yadav', 'K. Rabada', 0, { nonStriker: 'T. Varma' }),

  // Over 3 (R. Chahar) — 17 runs
  b(2, 3, 1, 'T. Varma', 'H. Brar', 4, { nonStriker: 'S. Yadav' }),
  b(2, 3, 2, 'T. Varma', 'H. Brar', 1, { nonStriker: 'S. Yadav' }),
  b(2, 3, 3, 'S. Yadav', 'H. Brar', 6, { nonStriker: 'T. Varma' }),
  b(2, 3, 4, 'S. Yadav', 'H. Brar', 4, { nonStriker: 'T. Varma' }),
  b(2, 3, 5, 'S. Yadav', 'H. Brar', 1, { nonStriker: 'T. Varma' }),
  b(2, 3, 6, 'T. Varma', 'H. Brar', 1, { nonStriker: 'S. Yadav' }),

  // Over 4 (S. Curran) — 10 runs, 1 wicket
  b(2, 4, 1, 'S. Yadav', 'S. Curran', 0, { nonStriker: 'T. Varma' }),
  b(2, 4, 2, 'S. Yadav', 'S. Curran', 6, { nonStriker: 'T. Varma' }),
  b(2, 4, 3, 'S. Yadav', 'S. Curran', 0, {
    nonStriker: 'T. Varma',
    wicket: { kind: 'caught', playerOut: 'S. Yadav', fielder: 'S. Gill' },
  }),
  b(2, 4, 4, 'H. Pandya', 'S. Curran', 1, { nonStriker: 'T. Varma' }),
  b(2, 4, 5, 'T. Varma', 'S. Curran', 2, { nonStriker: 'H. Pandya' }),
  b(2, 4, 6, 'T. Varma', 'S. Curran', 1, { nonStriker: 'H. Pandya' }),

  // Over 5 (K. Rabada) — 12 runs, 1 wicket
  b(2, 5, 1, 'H. Pandya', 'K. Rabada', 4, { nonStriker: 'T. Varma' }),
  b(2, 5, 2, 'H. Pandya', 'K. Rabada', 0, { nonStriker: 'T. Varma' }),
  b(2, 5, 3, 'H. Pandya', 'K. Rabada', 6, { nonStriker: 'T. Varma' }),
  b(2, 5, 4, 'H. Pandya', 'K. Rabada', 0, {
    nonStriker: 'T. Varma',
    wicket: { kind: 'caught', playerOut: 'H. Pandya', fielder: 'R. Sharma' },
  }),
  b(2, 5, 5, 'T. David', 'K. Rabada', 1, { nonStriker: 'T. Varma' }),
  b(2, 5, 6, 'T. Varma', 'K. Rabada', 1, { nonStriker: 'T. David' }),

  // Over 6 (A. Singh) — thrilling finish
  b(2, 6, 1, 'T. Varma', 'A. Singh', 2, { nonStriker: 'T. David' }),
  b(2, 6, 2, 'T. Varma', 'A. Singh', 4, { nonStriker: 'T. David' }),
  b(2, 6, 3, 'T. Varma', 'A. Singh', 1, { nonStriker: 'T. David' }),
  b(2, 6, 4, 'T. David', 'A. Singh', 6, { nonStriker: 'T. Varma' }),
  b(2, 6, 5, 'T. David', 'A. Singh', 2, { nonStriker: 'T. Varma' }),
  b(2, 6, 6, 'T. David', 'A. Singh', 4, { nonStriker: 'T. Varma' }),
];

export const OVERS_PER_INNINGS = 6;
