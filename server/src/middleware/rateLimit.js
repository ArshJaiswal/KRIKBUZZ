const windows = new Map();

/**
 * In-memory sliding window rate limiter.
 * Stores array of timestamps per key.
 */
export function createSlidingWindowLimiter({ maxRequests, windowMs, keyPrefix, message }) {
  return (req, res, next) => {
    const userKey = req.user?._id?.toString() || req.ip || 'anonymous';
    const key = `${keyPrefix}:${userKey}`;
    const now = Date.now();
    const cutoff = now - windowMs;

    let timestamps = windows.get(key) || [];
    timestamps = timestamps.filter((ts) => ts > cutoff);

    if (timestamps.length >= maxRequests) {
      const oldest = timestamps[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: message || `Rate limit exceeded. Try again in ${retryAfterSec}s.`,
        retryAfterSec,
      });
    }

    timestamps.push(now);
    windows.set(key, timestamps);
    next();
  };
}

export function resetRateLimits() {
  windows.clear();
}

// 5 chat messages per 10 seconds per user
export const chatRateLimiter = createSlidingWindowLimiter({
  maxRequests: 5,
  windowMs: 10_000,
  keyPrefix: 'chat',
  message: 'Slow down! Maximum 5 messages per 10 seconds.',
});

// Login rate limiter: 20 attempts per minute per IP
export const authRateLimiter = createSlidingWindowLimiter({
  maxRequests: 20,
  windowMs: 60_000,
  keyPrefix: 'auth',
  message: 'Too many login attempts. Please wait a minute.',
});

// Ask the match rate limiter: 15 requests per minute per IP (protects AI quota)
export const askRateLimiter = createSlidingWindowLimiter({
  maxRequests: 15,
  windowMs: 60_000,
  keyPrefix: 'ask',
  message: 'Too many questions. Please wait a moment before asking again.',
});
