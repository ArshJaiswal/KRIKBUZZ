import { describe, it, expect } from 'vitest';
import { checkLocalModeration } from '../../src/ai/moderation.js';

describe('Chat moderation filter (EN/HI/PA)', () => {
  it('allows normal cricket banter', () => {
    expect(checkLocalModeration('What a massive six!!').allowed).toBe(true);
    expect(checkLocalModeration('Locked 6-10 for this over, lets go!').allowed).toBe(true);
    expect(checkLocalModeration('Bumrah bowling fire today').allowed).toBe(true);
  });

  it('blocks English, Hindi, and Punjabi abusive words', () => {
    expect(checkLocalModeration('you are a fucking idiot').allowed).toBe(false);
    expect(checkLocalModeration('chutiya player').allowed).toBe(false);
    expect(checkLocalModeration('fuddu bowling').allowed).toBe(false);
    expect(checkLocalModeration('bhenchod umpire').allowed).toBe(false);
  });
});
