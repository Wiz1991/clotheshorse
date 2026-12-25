// The way to an answer when the model may use tools of the app first: the agent loop of the AI SDK.
import { type ModelMessage, ToolChoiceViolationError, ToolLoopAgent } from 'ai';
import type { Request, Turn } from './ask-request.ts';
import { type LastStep, type Step, settingsFor } from './ask-service.ts';

export async function runWithTools(
  request: Request<unknown>,
  turn: Turn,
  onStep: (step: Step) => Promise<void>,
): Promise<LastStep> {
  const { steps, around } = request;
  let asked = turn.messages;

  const agent = new ToolLoopAgent({
    ...settingsFor(request, turn),
    stopWhen: steps.isOut,
    prepareStep: ({ messages }) => {
      asked = messages;
      return {
        maxOutputTokens: turn.maxTokens,
        // on the last one it has to say what it knows by then
        toolChoice: steps.isLast() ? 'none' : turn.toolChoice,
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
      // it still wanted tools when an answer was due
      throw steps.tooMany();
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
