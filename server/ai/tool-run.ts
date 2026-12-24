// The way to an answer when the model may use tools of the app first: the agent loop of the AI SDK, with money set aside for each step.
import { type ModelMessage, ToolChoiceViolationError, ToolLoopAgent } from 'ai';
import type { Request, Turn } from './ask-request.ts';
import { type LastStep, type Step, settingsFor } from './ask-service.ts';
import type { Expected } from './step-account.ts';

export async function runWithTools(
  request: Request<unknown>,
  turn: Turn,
  onStep: (step: Step) => Promise<void>,
): Promise<LastStep> {
  const { account, around } = request;
  let asked = turn.messages;

  const agent = new ToolLoopAgent({
    ...settingsFor(request, turn),
    stopWhen: account.isOutOfSteps,
    prepareStep: ({ messages }) => {
      asked = messages;
      const mostTokens = account.begin(expectedNow(request, messages));
      return {
        maxOutputTokens: Math.min(turn.maxTokens, mostTokens),
        // on the last one it has to say what it knows by then
        toolChoice: account.isLastStep() ? 'none' : turn.toolChoice,
      };
    },
    onStepEnd: onStep,
    onError: () => {
      // thrown below, and never written to the log as it is: it can hold the question
    },
  });
  // in pieces, so that a run of many steps never waits long on a silent line
  const answer = await agent.stream({ messages: turn.messages, abortSignal: around.signal });
  for await (const part of answer.stream) {
    if (part.type === 'error' && ToolChoiceViolationError.isInstance(part.error)) {
      // it was paid for, but it still wanted tools when an answer was due
      account.breakOff();
      throw account.tooMuch();
    }
    if (part.type === 'error') {
      throw part.error;
    }
    if (part.type === 'abort') {
      throw new DOMException('late', 'TimeoutError');
    }
  }
  const step = (await answer.steps).at(-1)!;
  return { step, asked, messages: step.response.messages };
}

/** The question goes along with every step, and so does what the tools returned so far. */
function expectedNow({ expected, around }: Request<unknown>, messages: ModelMessage[]): Expected {
  const descriptions = Object.values(around.tools ?? {}).map(tool => tool.description);
  const words = JSON.stringify(descriptions).length + lengthOf(messages.slice(1));
  return { ...expected, input: expected.input + 3000 + words / 3 };
}
/** Letters that count as much as a picture does. */
const PICTURE = 9000;
function lengthOf(messages: ModelMessage[]) {
  let pictures = 0;
  const text = JSON.stringify(messages, (_key, value) => {
    if (isFile(value)) {
      pictures++;
      return '';
    }
    return value;
  });
  return text.length + pictures * PICTURE;
}
const isFile = (value: unknown) =>
  value instanceof Uint8Array ||
  (value as { type?: unknown } | null)?.type === 'Buffer' ||
  (typeof value === 'string' && value.length > 20_000 && !/\s/.test(value));
