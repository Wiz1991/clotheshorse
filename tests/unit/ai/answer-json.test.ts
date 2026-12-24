import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { type JsonSchema, withoutNulls } from '../../../server/ai/answer-json.ts';

const cleaned = (schema: z.ZodType, value: unknown) =>
  withoutNulls(z.toJSONSchema(schema, { io: 'input', reused: 'inline' }) as JsonSchema, value);

const Size = z.object({ chest: z.number().nullable(), note: z.string().optional() });

describe('the nulls of an answer', () => {
  it('stay where null is an answer, and go where a field may be missing', () => {
    expect(cleaned(Size, { chest: null, note: null })).toEqual({ chest: null });
  });

  it('are told apart inside an object that may be null itself', () => {
    const schema = z.object({ size: Size.nullable() });

    const answer = cleaned(schema, { size: { chest: null, note: null } });

    expect(answer).toEqual({ size: { chest: null } });
  });

  it('are told apart inside a list that may be null itself', () => {
    const schema = z.object({ sizes: z.array(Size).nullable() });

    const answer = cleaned(schema, { sizes: [{ chest: null, note: null }] });

    expect(answer).toEqual({ sizes: [{ chest: null }] });
  });

  it('are told apart inside entries that may be null', () => {
    const answer = cleaned(z.array(Size.nullable()), [null, { chest: null, note: null }]);

    expect(answer).toEqual([null, { chest: null }]);
  });

  it('follow the shape that fits when there are several', () => {
    const schema = z
      .discriminatedUnion('kind', [
        z.object({ kind: z.literal('trip'), place: z.string().nullable() }),
        z.object({ kind: z.literal('event'), place: z.string().optional() }),
      ])
      .nullable();

    expect(cleaned(schema, { kind: 'trip', place: null })).toEqual({ kind: 'trip', place: null });
    expect(cleaned(schema, { kind: 'event', place: null })).toEqual({ kind: 'event' });
  });

  it('stay when the whole answer is null', () => {
    expect(cleaned(Size.nullable(), null)).toBeNull();
  });
});
