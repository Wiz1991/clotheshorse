// What a model answers about a care label. Everything is empty; name only what the test is about.
import type { LabelAnswer } from '../../server/modules/capture/care-label/care-label.schema.ts';

export const aLabelAnswer = (details: Partial<LabelAnswer> = {}): LabelAnswer => ({
  text: null,
  parts: [],
  wash: null,
  temp: null,
  bars: null,
  tumble: null,
  iron: null,
  bleach: null,
  size: null,
  code: null,
  brand: null,
  dots: null,
  rules: null,
  numbers: null,
  maker: null,
  product: null,
  colour: null,
  origin: null,
  ...details,
});
