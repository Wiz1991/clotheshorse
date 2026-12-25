// The number of an article as labels print it, without what is only added there.
import { type Code, codeOf } from '../product-code.ts';

/** Labels of Zara and its sister brands print article, model and colour: 5755/403/717. */
const WITH_COLOUR = /^(\d{4}\/\d{3})(?:\/(\d{3}))?$/;

/** "341-450531" is 450531, "5755/403/717" is 5755/403. Undefined for a number of no known shape. */
export function articleOf(number: string): string | undefined {
  const code = codeOf(number);
  return code?.kind === 'zara' ? WITH_COLOUR.exec(code.code)?.[1] : code?.code;
}

/** The three digits of the colour at the end of such a number. */
export const colourCodeOf = ({ code }: Code): string | undefined => WITH_COLOUR.exec(code)?.[2];
