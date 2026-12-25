// The only door to a language model, whichever service it runs on: defineAgent() for a job of a module, ask() for one question with checked JSON, talk() for a conversation.
import { chosen } from './models.ts';

export { type Agent, type AgentContext, type AgentDefinition, defineAgent } from './agent.ts';
export { type Ask, ask } from './ask.ts';
export { quoted } from './attachments.ts';
export { budget, costOf, hold, needBudget, needShareOfDay, noMoney } from './budget.ts';
export { only, ownServer } from './connect.ts';
export { AWAY, NOT_HERE, refusal, SPENT } from './failures.ts';
export type { Job } from './jobs.ts';
export { type Talk, talk } from './talk.ts';

/** This deployment has a model that reads. */
export const hasAI = () => !!chosen();
/** It can search the web as well. */
export const hasSearch = () => !!chosen({ web: true })?.can.web;
