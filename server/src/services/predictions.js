import { Ball } from '../models/Ball.js';
import { Prediction } from '../models/Prediction.js';
import { User } from '../models/User.js';
import { getBallTotalRuns } from '../engine/scorecard.js';

export const BUCKETS = ['0-5', '6-10', '11+'];

export function runsToBucket(totalRuns) {
  if (totalRuns <= 5) return '0-5';
  if (totalRuns <= 10) return '6-10';
  return '11+';
}

export function calculatePredictionPoints(predictedBucket, actualBucket) {
  const pIdx = BUCKETS.indexOf(predictedBucket);
  const aIdx = BUCKETS.indexOf(actualBucket);
  if (pIdx === -1 || aIdx === -1) return 0;
  const dist = Math.abs(pIdx - aIdx);
  if (dist === 0) return 10; // exact match
  if (dist === 1) return 3; // adjacent bucket
  return 0;
}

/**
 * Score all unscored predictions for a completed over.
 * Only updates documents where `points: null`, so retries cannot double-count.
 */
export async function scorePredictionsForOver({ matchId, cycle, innings, over }) {
  const overBalls = await Ball.find({ matchId, cycle, innings, over }).lean();
  const actualRuns = overBalls.reduce((sum, b) => sum + getBallTotalRuns(b), 0);
  const actualBucket = runsToBucket(actualRuns);

  const pending = await Prediction.find({
    matchId,
    cycle,
    innings,
    over,
    points: null,
  });

  let scoredCount = 0;
  for (const pred of pending) {
    const pts = calculatePredictionPoints(pred.bucket, actualBucket);
    const updated = await Prediction.findOneAndUpdate(
      { _id: pred._id, points: null },
      {
        $set: {
          actualRuns,
          actualBucket,
          points: pts,
          scoredAt: new Date(),
        },
      },
      { new: true }
    );
    if (updated) {
      scoredCount += 1;
      if (pts > 0) {
        await User.updateOne({ _id: pred.userId }, { $inc: { totalPoints: pts } });
      }
    }
  }

  return { actualRuns, actualBucket, scoredCount };
}

export async function getLeaderboard(matchId, limit = 20) {
  // Combine seeded/accumulated totalPoints with live scored predictions
  const users = await User.find({ role: 'fan' })
    .select('name totalPoints')
    .sort({ totalPoints: -1, createdAt: 1 })
    .limit(limit)
    .lean();

  // Also fetch match prediction accuracy per user
  const predStats = await Prediction.aggregate([
    { $match: { matchId, points: { $ne: null } } },
    {
      $group: {
        _id: '$userId',
        predictions: { $sum: 1 },
        exact: { $sum: { $cond: [{ $eq: ['$points', 10] }, 1, 0] } },
        matchPoints: { $sum: '$points' },
      },
    },
  ]);

  const statsMap = new Map(predStats.map((s) => [s._id.toString(), s]));

  return users.map((u, idx) => {
    const st = statsMap.get(u._id.toString());
    return {
      rank: idx + 1,
      userId: u._id.toString(),
      name: u.name,
      points: u.totalPoints || 0,
      predictions: st?.predictions || 0,
      exact: st?.exact || 0,
    };
  });
}

export async function getPredictionSplits({ matchId, cycle, innings, over }) {
  const agg = await Prediction.aggregate([
    { $match: { matchId, cycle, innings, over } },
    { $group: { _id: '$bucket', count: { $sum: 1 } } },
  ]);

  const counts = { '0-5': 0, '6-10': 0, '11+': 0 };
  let total = 0;
  for (const row of agg) {
    if (counts[row._id] !== undefined) {
      counts[row._id] = row.count;
      total += row.count;
    }
  }

  const percentages = {
    '0-5': total > 0 ? Math.round((counts['0-5'] / total) * 100) : 0,
    '6-10': total > 0 ? Math.round((counts['6-10'] / total) * 100) : 0,
    '11+': total > 0 ? Math.round((counts['11+'] / total) * 100) : 0,
  };

  return { over, innings, total, counts, percentages };
}
