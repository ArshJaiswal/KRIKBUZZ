import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router({ mergeParams: true });

// POST /api/matches/:id/simulate — Admin only!
router.post('/simulate', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const engine = req.app.locals.engine;
    if (!engine) {
      return res.status(503).json({ error: 'Match engine is not available' });
    }

    const result = await engine.bowlNextBall(matchId);
    if (!result) {
      return res.status(409).json({ error: 'Simulator is currently bowling a delivery, try again.' });
    }

    return res.json({
      ok: true,
      seq: result.ball.seq,
      ball: result.ball,
      scorecard: result.scorecard,
    });
  } catch (err) {
    if (err.message?.includes('not found')) {
      return res.status(404).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
