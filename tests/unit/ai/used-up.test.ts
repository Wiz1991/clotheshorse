// What the services say when an account is empty or a key reached its own limit, as their documentation has it on 25 December 2026.
import { expect, it } from 'vitest';
import { isOutOfCredit } from '../../../server/ai/failures.ts';

it.each([
  ['Anthropic, own limit', 400, 'You have reached your specified API usage limits.'],
  ['Anthropic, workspace', 400, 'You have reached your specified workspace API usage limits.'],
  ['Anthropic, limit of the tier', 429, '{"error_code":"enforced_spend_limit_reached"}'],
  ['Anthropic, no credit', 400, 'Your credit balance is too low to access the Anthropic API.'],
  ['OpenRouter, no credit', 402, 'Insufficient credits'],
  ['OpenRouter, limit of the key', 403, '{"metadata":{"limit_source":"openrouter_key_limit"}}'],
  ['OpenRouter, workspace', 403, '{"metadata":{"limit_source":"openrouter_workspace_budget"}}'],
  ['OpenAI', 429, 'insufficient_quota'],
  ['Google, limit', 429, 'Your project has exceeded its monthly spending cap.'],
  ['Google, no credit', 429, 'Your prepayment credits are depleted.'],
])('is recognised: %s', (_which, status, text) => {
  expect(isOutOfCredit({ status, text })).toBe(true);
});

it.each([
  ['a busy service', 429, 'This request would exceed your rate limit.'],
  ['OpenRouter, others first', 402, '{"metadata":{"reason":"in_flight_budget_exhausted"}}'],
  ['a wrong key', 401, 'invalid x-api-key'],
  ['a question turned down', 403, 'Your input was flagged by moderation'],
])('is not mixed up with %s', (_what, status, text) => {
  expect(isOutOfCredit({ status, text })).toBe(false);
});
