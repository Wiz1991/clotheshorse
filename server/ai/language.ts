// The only door to a language model, whichever service it runs on: ask() for one question with checked JSON, talk() for a conversation.
import { choices } from './models.ts';

export { type Ask, ask } from './ask.ts';
export { quoted } from './attachments.ts';
export { NOT_HERE } from './failures.ts';
export { talk } from './talk.ts';

/** This deployment has a model that reads. */
export const hasAI = () => choices().length > 0;
/** It can search the web as well. */
export const hasSearch = () => !!choices({ web: true })[0]?.can.web;
