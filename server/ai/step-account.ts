// The money of one run, step by step: some is set aside before each answer, the real cost is booked after it, and a run can have a limit of its own.
import type { Dresser } from '../core/context.ts';
import { Fail } from '../core/store.ts';
import { estimate, holdForAnswer, outputFor } from './budget.ts';
import type { Chosen } from './models.ts';

export interface Limits {
  /** USD that one run may cost. */
  usd: number;
  /** Answers of the model in one run, those that only use tools or correct something included. */
  steps: number;
}
/** What the next answer will probably take. */
export interface Expected {
  /** Tokens. */
  input: number;
  /** Tokens. */
  output: number;
  /** USD for web searches. */
  searches?: number;
}
export type StepAccount = ReturnType<typeof openAccount>;

export function openAccount(r: Dresser, what: string, model: Chosen, limits?: Limits) {
  let expected = 0;
  let letGo = () => {};
  const settle = () => {
    letGo();
    letGo = () => {};
    expected = 0;
  };
  const tooMuch = () => {
    r.log.warn(
      { what, model: model.model, steps: account.finished, usd: +account.usd.toFixed(5), limits },
      'this run reached its own limit',
    );
    return new Fail(
      422,
      'too_much',
      'This is too much to work out in one go. Try it with less, or do it by hand.',
    );
  };

  const account = {
    /** Steps begun so far. */
    count: 0,
    /** Steps that were answered. */
    finished: 0,
    /** What the finished ones cost. */
    usd: 0,
    isOutOfSteps: () => !!limits && account.finished >= limits.steps,
    isLastStep: () => !!limits && account.finished === limits.steps - 1,
    tooMuch,
    /** Sets money aside, or refuses when a limit would be passed. Gives the most tokens the answer may have within the limit of the run. */
    begin: (step: Expected) => {
      settle();
      account.count++;
      const searches = step.searches ?? 0;
      const cost = estimate(model, step) + searches;
      const left = limits ? limits.usd - account.usd : Number.POSITIVE_INFINITY;
      if (account.isOutOfSteps() || cost > left) {
        throw tooMuch();
      }
      letGo = holdForAnswer(r, model, cost);
      expected = cost;
      return outputFor(model, step.input, left - searches);
    },
    /** Books what the step cost, or what was expected when the service did not say. */
    end: (usd = expected) => {
      account.finished++;
      account.usd += usd;
      settle();
      r.store.spend(what, usd);
    },
    /** Books the step that was broken off, if there is one: nobody listened any more, but it may still be charged. */
    breakOff: () => {
      if (expected) {
        r.store.spend(what, expected);
      }
      settle();
    },
    /** Lets go of what was set aside for a step that was refused. */
    settle,
  };
  return account;
}
