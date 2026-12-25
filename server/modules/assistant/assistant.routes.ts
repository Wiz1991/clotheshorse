// The conversation with the assistant. One for each person, kept on the server; an answer goes on being made when the page is closed, and can be picked up again.

import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { cap, type Packing, pack, shortName } from '../../../shared/logic.ts';
import type { ChatMessage } from '../../../shared/types.ts';
import { listOf } from '../../../shared/words.ts';
import type { Module } from '../../core/context.ts';
import { type Dresser } from '../../core/context.ts';
import { Fail, id, type Store } from '../../core/store.ts';
import { Each } from '../../core/user.ts';
import { modelTurn } from './assistant.ts';
import { PAGE } from './context.ts';
import { AnswerStream, STREAM_HEADERS } from './conversation/answer-stream.ts';
import {
  type Conversation,
  clearConversation,
  findCard,
  lastTopic,
  loadConversation,
  saveConversation,
} from './conversation/kept-conversation.ts';
import { ReplyWriter } from './conversation/reply-writer.ts';
import { fulfil } from './deeds.ts';
import { short, type Turn, wd, wordsOf } from './turn.ts';

/** The facts about a trip that nobody sees at once: what is not fresh, what has to be washed first, what is missing. */
function remarks(packing: Packing): string[] {
  return [notFresh(packing), toWash(packing), daysWithoutOutfit(packing)].filter(Boolean);
}

function notFresh({ stale }: Packing): string {
  const names = [...new Set(stale.map(({ item }) => item))].map(shortName);
  if (!names.length) {
    return '';
  }
  const verb = names.length > 1 || names[0].endsWith('s') ? 'are' : 'is';
  return `${cap(listOf(names))} ${verb} worn again unwashed, nothing else is left.`;
}
function toWash({ wash, by }: Packing): string {
  const names = wash.slice(0, 4).map(({ i: item }) => shortName(item));
  return names.length ? `To wash first: ${listOf(names)}, by ${short(by!)}.` : '';
}
function daysWithoutOutfit({ days }: Packing): string {
  const without = days.filter(day => !day.outfit);
  if (!without.length) {
    return '';
  }
  return without.length === days.length
    ? 'Nothing suitable in the wardrobe.'
    : `Nothing suitable for ${listOf(without.map(day => wd(day.at)))}.`;
}

// Makes one answer. Neither the question nor the answer is logged.

interface Question {
  text: string;
  about?: string;
  page?: string;
}
interface Making {
  dresser: Dresser;
  conversation: Conversation;
  question: Question;
  stream: AnswerStream;
  writer: ReplyWriter;
}

/** What goes wrong is said in the stream. */
async function makeAnswer(making: Making): Promise<void> {
  const { dresser, conversation, stream, writer } = making;
  stream.say({ type: 'start', messageId: writer.message.id });
  writer.step('Working');
  try {
    const words = modelTurn(turnFor(making), conversation.messages, stream.stop.signal);
    for await (const { id, text } of words) {
      writer.write(id, text);
    }
    if (!writer.hasText && !stream.isStopped) {
      writer.write('rest', sayWhatWasMade(dresser, writer));
    }
    writer.closeText();
    stream.say(stream.isStopped ? { type: 'abort' } : { type: 'finish' });
  } catch (error) {
    writer.closeText();
    if (stream.isStopped) {
      stream.say({ type: 'abort' });
    } else {
      if (!(error instanceof Fail)) {
        dresser.log.error({ err: (error as Error).name }, 'chat');
      }
      stream.say({ type: 'error', errorText: sayError(error) });
    }
  }
}

function turnFor({ dresser, conversation, question, writer }: Making): Turn {
  return {
    r: dresser,
    step: text => writer.step(text),
    card: data => writer.put({ type: 'data-card', data }),
    done: data => writer.put({ type: 'data-done', data: { ...data, at: Date.now() } }),
    ask: (data, deed) => {
      conversation.asks = { ...conversation.asks, [data.id]: deed };
      writer.put({ type: 'data-ask', data });
    },
    about: question.about,
    page: question.page,
    message: question.text,
    found: new Map(),
    deleted: 0,
  };
}

/** For a model that made something and then said nothing about it. */
function sayWhatWasMade({ store }: Dresser, { message }: ReplyWriter): string {
  const card = message.parts.findLast(part => part.type === 'data-card')?.data;
  const now = store.state('owner');
  const trip = card && now.trips.find(one => one.id === card.id);
  return ['Done.', ...(trip ? remarks(pack(now, trip)) : [])].join(' ');
}

/** A button to try again stands next to it. */
const DOWN = 'Not available right now.';
function sayError(error: unknown): string {
  if (!(error instanceof Fail) || error.code === 'ai_down') {
    return DOWN;
  }
  return error.code === 'unreadable' ? 'No answer to that. Try other words.' : error.message;
}

const NewMessage = z.object({
  text: z.string().trim().max(2000, 'That is too long for one message.').optional(),
  id: z
    .string()
    .regex(/^[\w-]{1,60}$/)
    .optional(),
  about: z.string().max(80).optional(),
  /** The page that is open. */
  page: z.string().regex(PAGE).optional().catch(undefined),
  /** Answer the last message once more. */
  again: z.boolean().optional(),
});
type NewMessage = z.output<typeof NewMessage>;
/** More than anybody has to say about clothes in an hour, also where a message costs nothing. Counted for the person, wherever they are. */
const HOURLY = {
  max: 120,
  timeWindow: '1 hour',
  keyGenerator: (request: FastifyRequest) => `chat ${request.me ?? request.ip}`,
};
const Pick = z.object({
  ask: z.string().max(40),
  group: z.number().int().min(0).max(20),
  /** Left out: none of them. */
  item: z.string().max(80).optional(),
});
const Undo = z.object({ done: z.string().max(80) });

export const chat: Module = dresser => {
  const { app, store, log } = dresser;
  /** The answer that is being made for each person. */
  const streams = new Each<AnswerStream | null>(() => null);
  const running = new Set<AnswerStream>();
  /** While an answer is being made the conversation is in other hands. */
  const refuseWhileAnswering = () => {
    if (streams.v?.isOpen) {
      throw new Fail(409, 'busy', 'Still answering the last message.');
    }
  };

  app.get('/api/chat', async () => ({
    data: { messages: loadConversation(store).messages, busy: !!streams.v?.isOpen },
  }));
  app.delete('/api/chat', async () => {
    streams.v?.stop.abort();
    streams.v = null;
    clearConversation(store);
    return { ok: true as const, rev: store.rev() };
  });
  app.post('/api/chat/stop', async () => {
    streams.v?.stop.abort();
    return { ok: true as const, rev: store.rev() };
  });
  /** The answer that is being made, for a page that was reloaded or lost its connection. */
  app.get('/api/chat/stream', async (_request, reply) => {
    const stream = streams.v;
    return stream?.isOpen
      ? reply.headers(STREAM_HEADERS).send(stream.listen())
      : reply.code(204).send();
  });

  app.post('/api/chat', { config: { rateLimit: HOURLY } }, async (request, reply) => {
    const sent = NewMessage.parse(request.body);
    refuseWhileAnswering();
    const conversation = loadConversation(store);
    const message = addMessage(store, conversation, sent);
    saveConversation(store, conversation);
    const question: Question = {
      text: wordsOf(message),
      about: message.metadata?.about ?? lastTopic(store, conversation.messages),
      page: sent.page,
    };
    const stream = new AnswerStream();
    streams.v = stream;
    answer(stream, conversation, question).catch(error =>
      log.error({ err: (error as Error).name }, 'chat'),
    );
    return reply.headers(STREAM_HEADERS).send(stream.listen());
  });
  /** Makes the answer and keeps it, whoever is still listening. */
  async function answer(stream: AnswerStream, conversation: Conversation, question: Question) {
    const writer = new ReplyWriter(stream);
    running.add(stream);
    try {
      await makeAnswer({ dresser, conversation, question, stream, writer });
      const message = writer.finished();
      // cleared in the meantime: nothing of it is kept
      if (streams.v === stream) {
        if (message.parts.length) {
          conversation.messages.push(message);
        }
        saveConversation(store, conversation);
        streams.v = null;
      }
    } finally {
      stream.end();
      running.delete(stream);
    }
  }

  /** A tap on one of the pictures. No model is asked again: what is to be done is known since the question. */
  app.post('/api/chat/pick', async request => {
    const picked = Pick.parse(request.body);
    refuseWhileAnswering();
    const conversation = loadConversation(store);
    const { message, card } = findCard(conversation, 'data-ask', picked.ask);
    const deed = conversation.asks?.[card.id];
    if (card.state !== 'open' || !deed) {
      throw new Fail(409, 'done', 'That is dealt with already.');
    }
    if (!picked.item) {
      card.state = 'none';
    } else {
      const group = card.groups[picked.group];
      if (!group?.ids.includes(picked.item)) {
        throw new Fail(400, 'invalid', 'That was not one of them.');
      }
      store.need('item', picked.item);
      group.chosen = picked.item;
      const chosen = card.groups.flatMap(one => one.chosen || []);
      if (chosen.length === card.groups.length) {
        card.state = 'done';
        message.parts.push(fulfil(dresser, deed, [...new Set(chosen)]));
      }
    }
    saveConversation(store, conversation);
    return { data: message };
  });
  app.post('/api/chat/undo', async request => {
    const { done } = Undo.parse(request.body);
    refuseWhileAnswering();
    const conversation = loadConversation(store);
    const { message, card } = findCard(conversation, 'data-done', done);
    if (!card.undo || card.undone) {
      throw new Fail(409, 'done', 'That is dealt with already.');
    }
    store.undo(card.undo);
    card.undone = true;
    saveConversation(store, conversation);
    return { data: message };
  });

  app.addHook('preClose', async () => {
    for (const stream of running) {
      stream.stop.abort();
    }
  });
};

/** Adds what was said, or goes back to the last thing said when that is to be answered again. Gives the message to answer. */
function addMessage(store: Store, { messages }: Conversation, sent: NewMessage): ChatMessage {
  const { text, id: sentId, about, again } = sent;
  if (about && !(['trip', 'plan', 'item'] as const).some(kind => store.get(kind, about))) {
    throw new Fail(404, 'not_found', 'That is not here any more.');
  }
  if (again) {
    while (messages.at(-1)?.role === 'assistant') {
      messages.pop();
    }
    if (!messages.length && !text) {
      throw new Fail(409, 'empty', 'There is nothing to answer.');
    }
  }
  const last = messages.at(-1);
  const neverArrived = !!text && (!last || (!!sentId && last.id !== sentId));
  if (!again || neverArrived) {
    if (!text) {
      throw new Fail(400, 'invalid', 'Write something first.');
    }
    const isNewId = sentId && !messages.some(message => message.id === sentId);
    messages.push({
      id: isNewId ? sentId : id('c'),
      role: 'user',
      parts: [{ type: 'text', text }],
      ...(about && { metadata: { about } }),
    });
  }
  return messages.at(-1)!;
}
