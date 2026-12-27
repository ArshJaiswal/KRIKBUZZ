import { Router } from 'express';
import { z } from 'zod';
import { Match } from '../models/Match.js';
import { Message } from '../models/Message.js';
import { requireAuth } from '../middleware/auth.js';
import { chatRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { moderateChatMessage } from '../ai/moderation.js';

const router = Router({ mergeParams: true });

const chatSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(300, 'Message too long (max 300 chars)'),
});

// GET /api/matches/:id/chat
router.get('/chat', async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
    const messages = await Message.find({ matchId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.json({
      messages: messages.reverse().map((m) => ({
        id: m._id.toString(),
        matchId: m.matchId,
        userId: m.userId.toString(),
        userName: m.userName,
        text: m.text,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/matches/:id/chat
router.post('/chat', requireAuth, chatRateLimiter, validateBody(chatSchema), async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const { text } = req.validatedBody;

    const match = await Match.findById(matchId).lean();
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    // Moderation (local EN/HI/PA filter + optional LLM moderator)
    const mod = await moderateChatMessage(text);
    if (!mod.allowed) {
      return res.status(422).json({
        error: mod.reason || 'Message blocked by moderation',
        moderated: true,
      });
    }

    const msgDoc = await Message.create({
      matchId,
      userId: req.user._id,
      userName: req.user.name,
      text,
      flaggedForReview: mod.flaggedForReview,
    });

    const payload = {
      id: msgDoc._id.toString(),
      matchId: msgDoc.matchId,
      userId: msgDoc.userId.toString(),
      userName: msgDoc.userName,
      text: msgDoc.text,
      createdAt: msgDoc.createdAt,
    };

    const hub = req.app.locals.hub;
    if (hub) {
      hub.publish(matchId, {
        type: 'chat',
        matchId,
        message: payload,
      });
    }

    return res.status(201).json({ message: payload });
  } catch (err) {
    next(err);
  }
});

export default router;
