// One shared way to define an agent: a job for a language model with a checked answer, tools if it needs them, and a limit of its own.
import type { ToolSet } from 'ai';
import type { ZodType } from 'zod';
import type { Dresser } from '../core/context.ts';
import { type Ask, ask } from './ask.ts';
import type { Job } from './jobs.ts';
import type { Limits } from './step-account.ts';

export interface AgentContext<Input> {
  dresser: Dresser;
  input: Input;
}
export interface AgentDefinition<Input, Answer> {
  /** Tag for the spend log. */
  name: string;
  /** What kind of work it is. It decides which model does it, see jobs.ts. */
  job: Job;
  instructions: string | ((input: Input) => string);
  /** The question. Text from outside goes in quoted(). */
  prompt: (input: Input) => Pick<Ask<Answer>, 'text' | 'images' | 'pdfs'>;
  output: ZodType<Answer>;
  /** What it may use before it answers. Each one checks for itself what the person may see and change. */
  tools?: (context: AgentContext<Input>) => ToolSet;
  /** Lets it search the web. */
  web?: Ask<Answer>['web'] | ((input: Input) => Ask<Answer>['web']);
  /** For one run. It ends with Fail(422,'too_much') before a step that would pass them. */
  limits: Limits;
}
export interface Agent<Input, Answer> {
  readonly name: string;
  /** Fails like ask(). When the signal stops it, the reason of the signal is thrown. */
  run(dresser: Dresser, input: Input, options?: { signal?: AbortSignal }): Promise<Answer>;
}

export function defineAgent<Input, Answer>(
  definition: AgentDefinition<Input, Answer>,
): Agent<Input, Answer> {
  const { name, job, instructions, prompt, output, tools, web, limits } = definition;
  return {
    name,
    run: async (dresser, input, { signal } = {}) =>
      ask(
        dresser,
        {
          ...prompt(input),
          what: name,
          job,
          system: typeof instructions === 'function' ? instructions(input) : instructions,
          schema: output,
          web: typeof web === 'function' ? web(input) : web,
        },
        { tools: tools?.({ dresser, input }), limits, signal },
      ),
  };
}
