import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { connectDB, disconnectDB } from './db.js';
import { User } from './models/User.js';
import { Match } from './models/Match.js';
import { Ball } from './models/Ball.js';
import { InningsSummary } from './models/InningsSummary.js';
import { getBallLabel } from './engine/scorecard.js';
import { buildTemplateCommentary } from './ai/commentary.js';

export async function seedDatabase() {
  // 1. Admin user (never created via signup; password updated when ADMIN_PASSWORD changes)
  const adminEmail = config.admin.email.toLowerCase();
  const adminPassword = config.admin.password;
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    if (!adminPassword) {
      throw new Error('ADMIN_PASSWORD must be set in environment variables to create the admin user.');
    }
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    admin = await User.create({
      name: config.admin.name,
      email: adminEmail,
      passwordHash,
      role: 'admin',
      totalPoints: 0,
    });
    console.log(`[seed] Created admin user: ${adminEmail}`);
  } else if (adminPassword) {
    const samePassword = await bcrypt.compare(adminPassword, admin.passwordHash);
    if (!samePassword) {
      admin.passwordHash = await bcrypt.hash(adminPassword, 10);
      admin.role = 'admin';
      await admin.save();
      console.log(`[seed] Updated admin password for: ${adminEmail}`);
    } else {
      console.log(`[seed] Admin user exists: ${adminEmail}`);
    }
  } else {
    console.log(`[seed] Admin user exists: ${adminEmail}`);
  }

  // 2. Demo fans for leaderboard flavor (idempotent)
  const sampleFans = [
    { name: 'Simran', email: 'simran@demo.krikbuzz.live', totalPoints: 63 },
    { name: 'Arjun', email: 'arjun@demo.krikbuzz.live', totalPoints: 56 },
    { name: 'Meera', email: 'meera@demo.krikbuzz.live', totalPoints: 49 },
    { name: 'Kabir', email: 'kabir@demo.krikbuzz.live', totalPoints: 43 },
  ];
  for (const fan of sampleFans) {
    const exists = await User.findOne({ email: fan.email });
    if (!exists) {
      const passwordHash = await bcrypt.hash('DemoFan@2026', 10);
      await User.create({
        name: fan.name,
        email: fan.email,
        passwordHash,
        role: 'fan',
        totalPoints: fan.totalPoints,
      });
    }
  }

  // 3. Always-live demo match
  const demoId = config.demoMatchId;
  let match = await Match.findById(demoId);
  if (!match) {
    match = await Match.create({
      _id: demoId,
      title: 'Punjab Panthers vs Mumbai Mavericks',
      venue: 'IS Bindra Stadium, Mohali',
      format: 'T20 Mini (6 ov)',
      oversPerInnings: 6,
      teams: [
        { name: 'Punjab Panthers', shortName: 'PP', color: '#FBBF24' },
        { name: 'Mumbai Mavericks', shortName: 'MM', color: '#38BDF8' },
      ],
      status: 'live',
      cycle: 1,
      innings: 1,
      lastSeq: 0,
      scriptIndex: 0,
      currentOver: 0,
      openOver: 1,
      target: null,
      battingTeam: 'Punjab Panthers',
      bowlingTeam: 'Mumbai Mavericks',
    });
    console.log(`[seed] Created demo match: ${demoId}`);
  } else {
    console.log(`[seed] Demo match exists: ${demoId} (cycle=${match.cycle}, lastSeq=${match.lastSeq})`);
  }

  // 4. Extra sample matches for the Matches Lobby (idempotent)
  const extraMatches = [
    {
      _id: 'chennai-bengaluru',
      title: 'Chennai Kings vs Bengaluru Royals',
      venue: 'MA Chidambaram Stadium, Chennai',
      format: 'T20 Showcase',
      oversPerInnings: 20,
      teams: [
        { name: 'Chennai Kings', shortName: 'CK', color: '#F59E0B' },
        { name: 'Bengaluru Royals', shortName: 'BR', color: '#EF4444' },
      ],
      status: 'live',
      cycle: 1,
      innings: 1,
      lastSeq: 0,
      scriptIndex: 0,
      currentOver: 0,
      openOver: 1,
      target: null,
      battingTeam: 'Chennai Kings',
      bowlingTeam: 'Bengaluru Royals',
    },
    {
      _id: 'delhi-kolkata',
      title: 'Delhi Capitals vs Kolkata Knights',
      venue: 'Arun Jaitley Stadium, Delhi',
      format: 'T20 League',
      oversPerInnings: 20,
      teams: [
        { name: 'Delhi Capitals', shortName: 'DC', color: '#0284C7' },
        { name: 'Kolkata Knights', shortName: 'KK', color: '#7C3AED' },
      ],
      status: 'completed',
      cycle: 1,
      innings: 2,
      lastSeq: 0,
      scriptIndex: 0,
      currentOver: 20,
      openOver: 20,
      target: null,
      battingTeam: 'Delhi Capitals',
      bowlingTeam: 'Kolkata Knights',
    },
    {
      _id: 'hyderabad-rajasthan',
      title: 'Hyderabad Sunrisers vs Rajasthan Warriors',
      venue: 'Rajiv Gandhi Stadium, Hyderabad',
      format: 'T20 League',
      oversPerInnings: 20,
      teams: [
        { name: 'Hyderabad Sunrisers', shortName: 'HS', color: '#EA580C' },
        { name: 'Rajasthan Warriors', shortName: 'RW', color: '#EC4899' },
      ],
      status: 'upcoming',
      cycle: 1,
      innings: 1,
      lastSeq: 0,
      scriptIndex: 0,
      currentOver: 0,
      openOver: 1,
      target: null,
      battingTeam: 'Hyderabad Sunrisers',
      bowlingTeam: 'Rajasthan Warriors',
    },
    {
      _id: 'gujarat-lucknow',
      title: 'Gujarat Titans vs Lucknow Giants',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      format: 'T20 Night Match',
      oversPerInnings: 20,
      teams: [
        { name: 'Gujarat Titans', shortName: 'GT', color: '#0E7490' },
        { name: 'Lucknow Giants', shortName: 'LG', color: '#2563EB' },
      ],
      status: 'upcoming',
      cycle: 1,
      innings: 1,
      lastSeq: 0,
      scriptIndex: 0,
      currentOver: 0,
      openOver: 1,
      target: null,
      battingTeam: 'Gujarat Titans',
      bowlingTeam: 'Lucknow Giants',
    },
  ];

  for (const extra of extraMatches) {
    const exists = await Match.findById(extra._id);
    if (!exists) {
      await Match.create(extra);
      console.log(`[seed] Created sample match: ${extra._id}`);
    }
  }

  // 5. Seed complete ball-by-ball history & summaries for `delhi-kolkata` (completed match)
  const dkBallsCount = await Ball.countDocuments({ matchId: 'delhi-kolkata' });
  if (dkBallsCount === 0) {
    const dkScript = [
      // Innings 1: Delhi Capitals (3 overs mini-match finish: 38/2)
      { innings: 1, over: 1, ball: 1, batter: 'D. Warner', bowler: 'M. Starc', runsBat: 4 },
      { innings: 1, over: 1, ball: 2, batter: 'D. Warner', bowler: 'M. Starc', runsBat: 0 },
      { innings: 1, over: 1, ball: 3, batter: 'D. Warner', bowler: 'M. Starc', runsBat: 6 },
      { innings: 1, over: 1, ball: 4, batter: 'D. Warner', bowler: 'M. Starc', runsBat: 1 },
      { innings: 1, over: 1, ball: 5, batter: 'P. Shaw', bowler: 'M. Starc', runsBat: 2 },
      { innings: 1, over: 1, ball: 6, batter: 'P. Shaw', bowler: 'M. Starc', runsBat: 0, wicket: { kind: 'bowled', playerOut: 'P. Shaw' } },

      { innings: 1, over: 2, ball: 1, batter: 'D. Warner', bowler: 'S. Narine', runsBat: 1 },
      { innings: 1, over: 2, ball: 2, batter: 'R. Pant', bowler: 'S. Narine', runsBat: 4 },
      { innings: 1, over: 2, ball: 3, batter: 'R. Pant', bowler: 'S. Narine', runsBat: 1 },
      { innings: 1, over: 2, ball: 4, batter: 'D. Warner', bowler: 'S. Narine', runsBat: 0 },
      { innings: 1, over: 2, ball: 5, batter: 'D. Warner', bowler: 'S. Narine', runsBat: 4 },
      { innings: 1, over: 2, ball: 6, batter: 'D. Warner', bowler: 'S. Narine', runsBat: 0, wicket: { kind: 'caught', playerOut: 'D. Warner', fielder: 'A. Russell' } },

      { innings: 1, over: 3, ball: 1, batter: 'R. Pant', bowler: 'A. Russell', runsBat: 6 },
      { innings: 1, over: 3, ball: 2, batter: 'R. Pant', bowler: 'A. Russell', runsBat: 2 },
      { innings: 1, over: 3, ball: 3, batter: 'R. Pant', bowler: 'A. Russell', runsBat: 0, extraType: 'wide', extraRuns: 1 },
      { innings: 1, over: 3, ball: 3, batter: 'R. Pant', bowler: 'A. Russell', runsBat: 4 },
      { innings: 1, over: 3, ball: 4, batter: 'R. Pant', bowler: 'A. Russell', runsBat: 1 },
      { innings: 1, over: 3, ball: 5, batter: 'T. Stubbs', bowler: 'A. Russell', runsBat: 0 },
      { innings: 1, over: 3, ball: 6, batter: 'T. Stubbs', bowler: 'A. Russell', runsBat: 1 },

      // Innings 2: Kolkata Knights chase 39 -> 40/1 in 2.4 overs (won by 9 wickets)
      { innings: 2, over: 1, ball: 1, batter: 'S. Narine', bowler: 'K. Yadav', runsBat: 6 },
      { innings: 2, over: 1, ball: 2, batter: 'S. Narine', bowler: 'K. Yadav', runsBat: 4 },
      { innings: 2, over: 1, ball: 3, batter: 'S. Narine', bowler: 'K. Yadav', runsBat: 1 },
      { innings: 2, over: 1, ball: 4, batter: 'P. Salt', bowler: 'K. Yadav', runsBat: 4 },
      { innings: 2, over: 1, ball: 5, batter: 'P. Salt', bowler: 'K. Yadav', runsBat: 0 },
      { innings: 2, over: 1, ball: 6, batter: 'P. Salt', bowler: 'K. Yadav', runsBat: 1 },

      { innings: 2, over: 2, ball: 1, batter: 'P. Salt', bowler: 'A. Patel', runsBat: 2 },
      { innings: 2, over: 2, ball: 2, batter: 'P. Salt', bowler: 'A. Patel', runsBat: 0, wicket: { kind: 'lbw', playerOut: 'P. Salt' } },
      { innings: 2, over: 2, ball: 3, batter: 'S. Iyer', bowler: 'A. Patel', runsBat: 4 },
      { innings: 2, over: 2, ball: 4, batter: 'S. Iyer', bowler: 'A. Patel', runsBat: 1 },
      { innings: 2, over: 2, ball: 5, batter: 'S. Narine', bowler: 'A. Patel', runsBat: 6 },
      { innings: 2, over: 2, ball: 6, batter: 'S. Narine', bowler: 'A. Patel', runsBat: 1 },

      { innings: 2, over: 3, ball: 1, batter: 'S. Narine', bowler: 'I. Sharma', runsBat: 2 },
      { innings: 2, over: 3, ball: 2, batter: 'S. Narine', bowler: 'I. Sharma', runsBat: 1 },
      { innings: 2, over: 3, ball: 3, batter: 'S. Iyer', bowler: 'I. Sharma', runsBat: 1 },
      { innings: 2, over: 3, ball: 4, batter: 'S. Narine', bowler: 'I. Sharma', runsBat: 6 },
    ];

    const docs = dkScript.map((b, i) => {
      const ball = {
        matchId: 'delhi-kolkata',
        cycle: 1,
        seq: i + 1,
        innings: b.innings,
        over: b.over,
        ball: b.ball,
        isLegal: b.extraType !== 'wide' && b.extraType !== 'noball',
        batter: b.batter,
        nonStriker: '',
        bowler: b.bowler,
        runsBat: b.runsBat || 0,
        extraType: b.extraType || null,
        extraRuns: b.extraRuns || 0,
        wicket: b.wicket || null,
      };
      ball.label = getBallLabel(ball);
      ball.commentary = buildTemplateCommentary(ball);
      return ball;
    });

    await Ball.insertMany(docs);

    await Match.updateOne(
      { _id: 'delhi-kolkata' },
      {
        $set: {
          status: 'completed',
          format: 'T20 Final (3 ov)',
          oversPerInnings: 3,
          innings: 2,
          cycle: 1,
          lastSeq: docs.length,
          currentOver: 3,
          openOver: 3,
          target: 39,
          battingTeam: 'Kolkata Knights',
          bowlingTeam: 'Delhi Capitals',
          result: 'Kolkata Knights won by 9 wickets (2 balls remaining)',
        },
      }
    );

    await InningsSummary.deleteMany({ matchId: 'delhi-kolkata' });
    await InningsSummary.insertMany([
      {
        matchId: 'delhi-kolkata',
        cycle: 1,
        innings: 1,
        team: 'Delhi Capitals',
        runs: 38,
        wickets: 2,
        overs: '3.0',
        runRate: 12.67,
        summary: 'Delhi Capitals finished on 38/2 in 3.0 overs (RR 12.67).',
        highlights: [
          'R. Pant stayed unbeaten with 18 off 6 balls (2×4, 1×6).',
          'D. Warner added a quick 16 off 8 deliveries.',
          'M. Starc and S. Narine took 1 wicket each.',
        ],
        source: 'template',
      },
      {
        matchId: 'delhi-kolkata',
        cycle: 1,
        innings: 2,
        team: 'Kolkata Knights',
        runs: 40,
        wickets: 1,
        overs: '2.4',
        runRate: 15.0,
        summary: 'Kolkata Knights chased down 39, winning by 9 wickets with 2 balls to spare.',
        highlights: [
          'S. Narine blasted 27* off 9 balls (1×4, 3×6) to seal the chase.',
          'P. Salt chipped in with 7 before A. Patel trapped him lbw.',
          'Kolkata scored 16 runs in the opening over to control the chase.',
        ],
        source: 'template',
      },
    ]);

    console.log('[seed] Seeded completed match history for delhi-kolkata');
  }

  return { admin, match };
}

// Allow direct execution: node src/seed.js
const isDirect = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirect) {
  connectDB()
    .then(seedDatabase)
    .then(() => disconnectDB())
    .then(() => {
      console.log('[seed] Done.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[seed] Failed:', err);
      process.exit(1);
    });
}
