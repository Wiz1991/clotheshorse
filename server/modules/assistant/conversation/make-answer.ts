// Makes one answer: with a model when there is one, else by rules. Neither the question nor the answer is logged.
import { pack } from '../../../../shared/logic.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { modelTurn, ruleTurn } from '../assistant.ts';
import { clothesRules } from '../clothes-rules.ts';
import type { Pending } from '../plan-rules.ts';
import { remarks } from '../plans/remarks.ts';
import type { Turn } from '../turn.ts';
import type { AnswerStream } from './answer-stream.ts';
import type { Conversation } from './kept-conversation.ts';
import type { ReplyWriter } from './reply-writer.ts';

export interface Question {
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

/** Gives what the rules still have to know. What goes wrong is said in the stream. */
export async function makeAnswer(making: Making): Promise<Pending | undefined> {
  const { dresser, stream, writer } = making;
  stream.say({ type: 'start', messageId: writer.message.id });
  writer.step('Working');
  let pending: Pending | undefined;
  try {
    pending = await answerQuestion(making);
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
  return pending;
}

async function answerQuestion(making: Making): Promise<Pending | undefined> {
  const { conversation, question, stream, writer } = making;
  const turn = turnFor(making);
  try {
    for await (const { id, text } of modelTurn(turn, conversation.messages, stream.stop.signal)) {
      writer.write(id, text);
    }
    return undefined;
  } catch (error) {
    if (error instanceof Fail && error.code === 'day_limit') {
      // what is worn and washed can still be noted
      const known = clothesRules(turn, question.text);
      if (!known) {
        throw error;
      }
      writer.write('rules', known.text);
      return undefined;
    }
    if (!isWithoutModel(error) || writer.hasText || writer.hasCards) {
      throw error;
    }
  }
  // no model today: the rules still understand the usual things
  const answer = await ruleTurn(turn, question.text, conversation.pending);
  writer.write('rules', answer.text);
  return answer.pending;
}
const isWithoutModel = (error: unknown) =>
  error instanceof Fail && ['no_ai', 'ai_cannot', 'ai_off', 'budget'].includes(error.code);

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
