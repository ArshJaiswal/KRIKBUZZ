import { callLlm, isLlmConfigured } from './llm.js';

/**
 * Local abusive word filter covering English, Hindi, and Punjabi (Roman script).
 * Runs synchronously before optional LLM moderation.
 */
const BLOCKED_TERMS = [
  // English
  'fuck',
  'fucking',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'idiot',
  'moron',
  'loser',
  'kill yourself',
  'kys',
  'die',
  'rape',
  'slut',
  'whore',
  'cunt',
  'dick',
  'retard',
  // Hindi (Roman)
  'bc',
  'mc',
  'bhenchod',
  'behenchod',
  'madarchod',
  'chutiya',
  'chutiye',
  'gandu',
  'harami',
  'kamina',
  'kamine',
  'kutte',
  'kutta',
  'sala',
  'saala',
  'bhosdike',
  'bsdk',
  'randi',
  'lodu',
  'lauda',
  // Punjabi (Roman)
  'penchod',
  'panchod',
  'bhenchoda',
  'fuddu',
  'kutti',
  'khotte',
  'kanjar',
  'kanjra',
  'chawal',
  'salaa',
];

function normalizeForFilter(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[0]/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[5$]/g, 's')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkLocalModeration(text) {
  const normalized = normalizeForFilter(text);
  if (!normalized) {
    return { allowed: false, reason: 'Empty message', flaggedForReview: false };
  }

  const words = normalized.split(' ');
  for (const term of BLOCKED_TERMS) {
    if (term.includes(' ')) {
      if (normalized.includes(term)) {
        return { allowed: false, reason: 'Message blocked for abusive language', flaggedForReview: false };
      }
    } else if (words.includes(term)) {
      return { allowed: false, reason: 'Message blocked for abusive language', flaggedForReview: false };
    }
  }

  return { allowed: true, reason: null, flaggedForReview: false };
}

export async function moderateChatMessage(text) {
  // 1. Fast local filter first
  const local = checkLocalModeration(text);
  if (!local.allowed) {
    return local;
  }

  // 2. Optional LLM moderator (if configured)
  if (!isLlmConfigured()) {
    return { allowed: true, reason: null, flaggedForReview: false };
  }

  const reply = await callLlm({
    system:
      'You are a strict chat moderator for a live cricket match app. Reply ONLY with JSON: {"allow": true} or {"allow": false, "reason": "short reason"}. Block hate speech, slurs, harassment, threats, spam scams, and profanity in English, Hindi, or Punjabi (including Roman script). Allow normal cricket banter and excitement.',
    prompt: `Message: "${text}"`,
    maxTokens: 50,
    temperature: 0,
    jsonMode: true,
  });

  if (!reply) {
    // Model timed out -> rely on local filter and flag for review
    return { allowed: true, reason: null, flaggedForReview: true };
  }

  try {
    const parsed = JSON.parse(reply);
    if (parsed.allow === false) {
      return {
        allowed: false,
        reason: parsed.reason || 'Message flagged by AI moderator',
        flaggedForReview: false,
      };
    }
    return { allowed: true, reason: null, flaggedForReview: false };
  } catch {
    return { allowed: true, reason: null, flaggedForReview: true };
  }
}
