import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { askRateLimiter } from '../middleware/rateLimit.js';
import { answerMatchQuestion } from '../ai/askMatch.js';

const router = Router({ mergeParams: true });

const askSchema = z.object({
  question: z.string().trim().min(2, 'Please ask a question').max(300),
});

// POST /api/matches/:id/ask
router.post('/ask', askRateLimiter, validateBody(askSchema), async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const { question } = req.validatedBody;
    const result = await answerMatchQuestion(matchId, question);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
