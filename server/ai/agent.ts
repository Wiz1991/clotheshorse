// One shared way to define an agent: a job for a language model with a checked answer, tools if it needs them, and a limit to its steps.
import type { ToolSet } from 'ai';
import type { ZodType } from 'zod';
import type { Dresser } from '../core/context.ts';
import { type Ask, ask } from './ask.ts';
import type { Job } from './jobs.ts';

type Effort = Ask<unknown>['effort'];
export interface AgentContext<Input> {
  dresser: Dresser;
  input: Input;
}
export interface AgentDefinition<Input, Answer> {
  /** Tag for the log. */
  name: string;
  /** What kind of work it is. It decides which model does it, see jobs.ts. */
  job: Job;
  instructions: string | ((input: Input) => string);
  /** The question. Text from outside goes in quoted(). */
  prompt: (input: Input) => Pick<Ask<Answer>, 'text' | 'images' | 'pdfs'>;
  output: ZodType<Answer>;
  /** How long it thinks. Without it the job decides. */
  effort?: Effort | ((input: Input) => Effort);
  /** The longest answer, for one that can get long. */
  maxTokens?: number;
  /** What it may use before it answers. Each one checks for itself what the person may see and change. */
  tools?: (context: AgentContext<Input>) => ToolSet;
  /** Lets it search the web. */
  web?: Ask<Answer>['web'] | ((input: Input) => Ask<Answer>['web']);
  /** Answers of the model in one run, those that only use tools or correct something included. After that it ends with Fail(422,'too_much'). */
  mostSteps: number;
}
export interface Agent<Input, Answer> {
  readonly name: string;
  /** Fails like ask(). When the signal stops it, the reason of the signal is thrown. */
  run(dresser: Dresser, input: Input, options?: { signal?: AbortSignal }): Promise<Answer>;
}

export function defineAgent<Input, Answer>(
  definition: AgentDefinition<Input, Answer>,
): Agent<Input, Answer> {
  const { name, job, instructions, prompt, output, effort, maxTokens, tools, web, mostSteps } =
    definition;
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
          effort: typeof effort === 'function' ? effort(input) : effort,
          maxTokens,
          web: typeof web === 'function' ? web(input) : web,
        },
        { tools: tools?.({ dresser, input }), mostSteps, signal },
      ),
  };
}
