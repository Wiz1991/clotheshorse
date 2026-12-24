// Which model does which work: reading a label or searching the web needs no large one.
import { beforeEach, describe, expect, it } from 'vitest';
import { chosenFor, jobOf } from '../../../server/ai/jobs.ts';
import { chosen } from '../../../server/ai/models.ts';
import { withEnv } from '../../fixtures/environment.ts';

const KEYS = ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'OPENROUTER_API_KEY'];
const only = (key: string, more: Record<string, string> = {}) =>
  withEnv({
    ...Object.fromEntries(KEYS.map(name => [name, undefined])),
    AI_PROVIDER: undefined,
    AI_MODEL: undefined,
    [key]: 'fake',
    ...more,
  });

describe('the model for a kind of work', () => {
  beforeEach(() => only('OPENROUTER_API_KEY'));

  it('is a small one for labels, for searching and for descriptions', () => {
    const models = ['label', 'find', 'look'].map(what => chosenFor(jobOf(what))?.model);
    expect(models).toEqual([
      'anthropic/claude-haiku-5.5',
      'google/gemini-3.5-flash-lite',
      'google/gemini-3.5-flash-lite',
    ]);
  });
  it.each(['finds:style', 'finds:search', 'finds:compare'])('is small for %s', what => {
    expect(chosenFor(jobOf(what))?.model).toBe('google/gemini-3.5-flash-lite');
  });
  it('is the usual one for everything else', () => {
    expect(chosenFor(jobOf('chat'))).toEqual(chosen());
  });
  it('is the one the owner set, for all work', () => {
    only('OPENROUTER_API_KEY', { AI_PROVIDER: 'openrouter', AI_MODEL: 'z-ai/glm-5.3' });
    expect(chosenFor(jobOf('label'))?.model).toBe('z-ai/glm-5.3');
  });
});
