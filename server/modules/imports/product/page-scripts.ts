// The data that apps leave in the scripts of a page: __NEXT_DATA__, window.__STATE__ = {…}.
import type { CheerioAPI } from 'cheerio';

const LONGEST_SCRIPT = 6e6;
const SHORTEST_SCRIPT = 80;
const SHORTEST_DATA = 60;
/** Reserved and its sister shops hand it out by a function: window['getData'] = function() { return {…}. */
const ASSIGNMENT =
  /(?:(?:window\.|self\.|var |let |const )[\w.$[\]"']{2,60}\s*=\s*|=\s*function\s*\(\)\s*\{\s*return\s+)(?=[{[])/g;
const QUOTED_JSON = /=\s*'((?:\[\{|\{|\[)"(?:[^'\\]|\\.){60,}[\]}])'/g;

/** Characters that may still be looked at, over all scripts of a page. */
interface Budget {
  left: number;
}

export function* dataInScripts($: CheerioAPI): Generator<any> {
  const budget: Budget = { left: 3e7 };
  for (const script of $('script').toArray()) {
    const type = $(script).attr('type') ?? '';
    const code = $(script).text();
    if (code.length > LONGEST_SCRIPT || /ld\+json/.test(type)) {
      continue;
    }
    if (/json/.test(type)) {
      yield* parsed(code);
    } else if (code.length >= SHORTEST_SCRIPT) {
      yield* assignedData(code, budget);
      yield* quotedData(code);
    }
  }
}

/** The value as a list of one, or nothing when it is code and not data. */
function parsed(json: string): any[] {
  try {
    return [JSON.parse(json)];
  } catch {
    return [];
  }
}

function* assignedData(code: string, budget: Budget) {
  for (const match of code.matchAll(ASSIGNMENT)) {
    const start = match.index + match[0].length;
    const end = endOfValue(code, start, budget);
    if (end - start > SHORTEST_DATA) {
      yield* parsed(code.slice(start, end + 1).replace(/:\s*undefined/g, ':null'));
    }
  }
}

function* quotedData(code: string) {
  for (const [, json] of code.matchAll(QUOTED_JSON)) {
    yield* parsed(json.replace(/\\'/g, "'"));
  }
}

/** Where the bracket that opens at `start` is closed. Brackets inside quotes do not count. */
function endOfValue(code: string, start: number, budget: Budget) {
  let depth = 0;
  let quote = '';
  let at = start;
  for (; at < code.length && budget.left > 0; at++, budget.left--) {
    const char = code[at];
    if (quote) {
      if (char === '\\') {
        at++;
      } else if (char === quote) {
        quote = '';
      }
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '{' || char === '[') {
      depth++;
    } else if (char === '}' || char === ']') {
      depth--;
      if (!depth) {
        break;
      }
    }
  }
  return at;
}
