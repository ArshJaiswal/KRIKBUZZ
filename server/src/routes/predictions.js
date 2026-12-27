import { Router } from 'express';
import { z } from 'zod';
import { Match } from '../models/Match.js';
import { Prediction } from '../models/Prediction.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { getLeaderboard, getPredictionSplits } from '../services/predictions.js';

const router = Router({ mergeParams: true });

const predictionSchema = z.object({
  innings: z.number().int().min(1).max(2),
  over: z.number().int().min(1).max(50),
  bucket: z.enum(['0-5', '6-10', '11+']),
});

// POST /api/matches/:id/predictions
router.post('/predictions', requireAuth, validateBody(predictionSchema), async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const { innings, over, bucket } = req.validatedBody;

    const match = await Match.findById(matchId).lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    // Server decides which over is open — never trust browser clock
    if (innings !== match.innings || over !== match.openOver) {
      return res.status(409).json({
        error: `Predictions are only open for innings ${match.innings}, over ${match.openOver}.`,
        openInnings: match.innings,
        openOver: match.openOver,
      });
    }

    const prediction = await Prediction.create({
      userId: req.user._id,
      userName: req.user.name,
      matchId,
      cycle: match.cycle,
      innings,
      over,
      bucket,
      points: null,
    });

    const splits = await getPredictionSplits({
      matchId,
      cycle: match.cycle,
      innings,
      over,
    });

    const hub = req.app.locals.hub;
    if (hub) {
      hub.publish(matchId, {
        type: 'prediction_splits',
        matchId,
        splits,
      });
    }

    return res.status(201).json({
      prediction: {
        id: prediction._id.toString(),
        matchId,
        cycle: prediction.cycle,
        innings: prediction.innings,
        over: prediction.over,
        bucket: prediction.bucket,
        points: prediction.points,
      },
      splits,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: 'You have already locked a prediction for this over.',
      });
    }
    next(err);
  }
});

// GET /api/matches/:id/predictions/me
router.get('/predictions/me', requireAuth, async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const match = await Match.findById(matchId).lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const predictions = await Prediction.find({
      userId: req.user._id,
      matchId,
      cycle: match.cycle,
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ predictions });
  } catch (err) {
    next(err);
  }
});

// GET /api/matches/:id/leaderboard
router.get('/leaderboard', optionalAuth, async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const match = await Match.findById(matchId).lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const leaderboard = await getLeaderboard(matchId);
    let userEntry = null;
    if (req.user) {
      userEntry = leaderboard.find((e) => e.userId === req.user._id.toString()) || {
        rank: leaderboard.length + 1,
        userId: req.user._id.toString(),
        name: req.user.name,
        points: req.user.totalPoints || 0,
        predictions: 0,
        exact: 0,
      };
    }

    res.json({ leaderboard, userEntry });
  } catch (err) {
    next(err);
  }
});

export default router;
