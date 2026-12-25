// Stand-ins for every service that answers questions, on one port: Anthropic's Messages, OpenAI's Responses, Gemini's generateContent, OpenRouter, and a server of one's own that speaks like OpenAI. No key is checked and nothing leaves this machine.
// In a test:  const c = await startFakeAI(); Object.assign(process.env, c.env); … await c.close();      Only Anthropic: process.env.ANTHROPIC_BASE_URL = c.url
// By hand:    node tests/fakes/ai.ts 8899   then start the app with the addresses it prints and any key, e.g. OPENAI_API_KEY=fake
import http from 'node:http';
import type { AddressInfo } from 'node:net';
export type Service = 'anthropic' | 'openai' | 'gemini' | 'openrouter' | 'other';
export interface Call {
  /** in a conversation: what the tools answered since the last message, oldest first */ results: {
    name: string;
    output: any;
  }[];
  from: Service;
  what: string;
  model: string;
  text: string;
  system: string;
  images: number;
  pdfs: number;
  web: any;
  body: any;
  headers: http.IncomingHttpHeaders;
}
type Answer = unknown | ((c: Call) => unknown);
/** One step of a conversation: words, tools to use, or both. Return it from the answer to a `what` tag, by looking at c.results. */
export interface Say {
  say?: string;
  use?: { name: string; input: unknown }[];
}
/** Something other than a normal answer, used once: an HTTP error, a stop reason ('length' and 'refusal' mean the same everywhere), or raw text. */
export interface Odd {
  status?: number;
  type?: string;
  message?: string;
  stop?: string;
  text?: string;
}

/** Sensible fixed answers by `what` tag. A tag that is not here gets an answer invented from the schema it sent. */
const ANSWERS: Record<string, Answer> = {
  // plans like a real one: looks first, saves, then says something. It knows Lisbon, "no boots", a dinner and "delete it"
  chat: (c: Call): Say => {
    const said = c.text.split('\n').at(-1) ?? '';
    const id = /they mean the (?:trip|event) ([\w-]+):/.exec(
      c.text.slice(c.text.lastIndexOf('<context>')),
    )?.[1];
    const n = c.results.length;
    const day = (d: number) => new Date(Date.now() + d * 864e5).toLocaleDateString('sv');
    if (/lisbon/i.test(said)) {
      return n === 0
        ? {
            use: [
              { name: 'weather', input: { place: 'Lisbon', from: day(12), days: 5 } },
              { name: 'wardrobe', input: { date: day(12), temperature: 14 } },
            ],
          }
        : n === 2
          ? {
              use: [
                {
                  name: 'save_trip',
                  input: {
                    place: 'Lisbon',
                    from: day(12),
                    to: day(16),
                    hand_luggage: true,
                    days: [
                      { day: 2, what: 'Hiking', style: 'sporty', sweat: 'some' },
                      { day: 3, what: 'Hiking', style: 'sporty', sweat: 'a lot' },
                      { day: 4, what: 'Dinner', style: 'smartcasual' },
                    ],
                  },
                },
              ],
            }
          : { say: 'Trousers and jumper are worn on several days to save room.' };
    }
    if (/dinner/i.test(said)) {
      return n
        ? { say: 'Planned.' }
        : {
            use: [
              {
                name: 'save_event',
                input: {
                  title: 'Dinner with Anna',
                  date: day(3),
                  time: '20:00',
                  style: 'smartcasual',
                },
              },
            ],
          };
    }
    if (id && /boots|wash|sweat/i.test(said)) {
      return n
        ? { say: 'Changed.' }
        : {
            use: [
              {
                name: 'save_trip',
                input: {
                  id,
                  ...(/boots/i.test(said) && { leave_at_home: ['boot'] }),
                  ...(/wash/i.test(said) && { wash_days: [3] }),
                  ...(/sweat/i.test(said) && { days: [{ day: 2, sweat: 'a lot' }] }),
                },
              },
            ],
          };
    }
    if (id && /delete/i.test(said)) {
      return n ? { say: 'Deleted.' } : { use: [{ name: 'delete_trip_or_event', input: { id } }] };
    }
    return { say: 'Which dates?' };
  },
  'style:build': { build: 'athletic' },
  // where the drawn face of the browser tests has them
  'style:spots': {
    skin: { x: 0.36, y: 0.58 },
    hair: { x: 0.5, y: 0.2 },
    eye: { x: 0.415, y: 0.475 },
    white: { x: 0.08, y: 0.1 },
    bald: false,
  },
  'style:liked': {
    words: 'Loose shapes in heavy cotton and wool, in olive and brown, worn in layers.',
    onYou: ['Keep the trousers straight', 'Leave the top layer open'],
    loves: [{ type: 'overshirt', tone: null, cut: null, pattern: null }],
  },
  'style:board-taste': {
    words: 'Loose jeans and one heavy layer on top, in olive, navy, brown and cream.',
    onYou: ['Keep the jacket short', 'Cream and navy near your face'],
  },
  // nothing to translate: the names stay
  words: { garments: [] },
  identify: {
    type: 'shirt',
    name: 'Oxford shirt',
    colour: 'Light blue',
    hex: '#a9c0dc',
    pattern: 'plain',
    texture: 'oxford',
    brand: null,
    dressiness: 3.4,
    warmth: null,
    rain: false,
    home: false,
    sport: false,
    unsure: ['name'],
  },
};
/** Invent a value that fits a JSON Schema, using the field name for a likely one. */
export function invent(s: any, key = '', defs: any = s?.$defs): any {
  if (!s || typeof s !== 'object') {
    return null;
  }
  if (s.$ref) {
    return invent(defs?.[String(s.$ref).split('/').pop()!], key, defs);
  }
  if (s.const !== undefined) {
    return s.const;
  }
  if (s.enum) {
    return s.enum.find((x: unknown) => x !== null);
  }
  const any = s.anyOf ?? s.oneOf;
  if (any) {
    return invent(any.find((x: any) => x.type !== 'null') ?? any[0], key, defs);
  }
  if (s.allOf) {
    return invent(s.allOf[0], key, defs);
  }
  const t = Array.isArray(s.type) ? s.type.find((x: string) => x !== 'null') : s.type;
  if (t === 'object') {
    return Object.fromEntries(
      Object.entries(s.properties ?? {}).map(([k, p]) => [k, invent(p, k, defs)]),
    );
  }
  if (t === 'array') {
    return [invent(s.items, key.replace(/s$/, ''), defs)];
  }
  if (t === 'boolean') {
    return !/block|bad|fail|sponsor|return/i.test(key);
  }
  if (t === 'number' || t === 'integer') {
    const n = /price|total|cost/i.test(key)
      ? 39.9
      : /pct|percent/i.test(key)
        ? 100
        : /temp/i.test(key)
          ? 30
          : /score|confiden/i.test(key)
            ? 0.9
            : /chest/i.test(key)
              ? 54
              : 1;
    return t === 'integer' ? Math.round(n) : n;
  }
  if (s.format === 'date') {
    return '2026-12-01';
  }
  if (s.format === 'date-time') {
    return '2026-12-01T10:00:00Z';
  }
  if (s.format === 'uri' || /url|link/i.test(key)) {
    return 'https://shop.example/p/123456';
  }
  if (/image/i.test(key)) {
    return 'https://shop.example/p/123456.jpg';
  }
  return (
    (
      {
        name: 'Oxford shirt',
        title: 'Oxford shirt',
        brand: 'Uniqlo',
        shop: 'Uniqlo',
        store: 'Uniqlo',
        colour: 'Light blue',
        color: 'Light blue',
        hex: '#a9c0dc',
        size: 'M',
        currency: 'GBP',
        fibre: 'Cotton',
        code: '441234',
        why: 'Goes with four things you own.',
        reason: 'Goes with four things you own.',
      } as Record<string, string>
    )[key] ?? 'text'
  );
}
// The real API answers 400 to these, so the fake does too.
const BANNED = [
  'oneOf',
  'not',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
  'maxItems',
  'uniqueItems',
  'nullable',
  '$schema',
];
function badSchema(s: any, at = 'schema'): string | null {
  if (!s || typeof s !== 'object') {
    return null;
  }
  for (const k of BANNED) {
    if (k in s) {
      return `output_config.format.${at}: For '${s.type}' type, property '${k}' is not supported`;
    }
  }
  if (s.type === 'object' && s.additionalProperties !== false) {
    return `output_config.format.${at}: 'additionalProperties' must be false`;
  }
  if (s.minItems > 1) {
    return `output_config.format.${at}: minItems`;
  }
  for (const [k, p] of Object.entries(s.properties ?? {})) {
    const b = badSchema(p, `${at}.${k}`);
    if (b) {
      return b;
    }
  }
  for (const x of [s.items, ...(s.anyOf ?? []), ...Object.values(s.$defs ?? {})]) {
    const b = badSchema(x, at);
    if (b) {
      return b;
    }
  }
  return null;
}
function invalid(b: any): string | null {
  if (!b.model || !b.max_tokens || !b.messages?.length) {
    return 'model, max_tokens and messages are required';
  }
  if (b.messages[0].role !== 'user') {
    return 'messages: first message must use the "user" role';
  }
  if (
    b.messages.at(-1).role === 'assistant' &&
    !JSON.stringify(b.messages.at(-1)).includes('server_tool_use')
  ) {
    return 'This model does not support assistant message prefill.';
  }
  if ('temperature' in b || 'top_p' in b || 'top_k' in b) {
    return 'temperature, top_p and top_k are not supported';
  }
  if (['any', 'tool'].includes(b.tool_choice?.type)) {
    return 'tool_choice: type "tool" and "any" are not supported for this model.';
  }
  if (b.thinking && b.thinking.type !== 'adaptive') {
    return 'thinking.type is not supported';
  }
  for (const t of b.tools ?? []) {
    if (t.allowed_domains && t.blocked_domains) {
      return 'use allowed_domains or blocked_domains, not both';
    }
  }
  if (b.output_format) {
    return 'output_format is deprecated';
  }
  return b.output_config?.format ? badSchema(b.output_config.format.schema) : null;
}
/** OpenAI's strict mode, which OpenRouter passes on: every field is required, nothing else is allowed, and some words are not known. */
function looseSchema(s: any, at = 'schema'): string | null {
  if (!s || typeof s !== 'object') {
    return null;
  }
  for (const k of ['oneOf', 'allOf', 'default', '$schema']) {
    if (k in s) {
      return `Invalid schema for response_format at ${at}: '${k}' is not permitted.`;
    }
  }
  if (
    s.type === 'object' &&
    (s.additionalProperties !== false ||
      Object.keys(s.properties ?? {}).some(k => !(s.required ?? []).includes(k)))
  ) {
    return `Invalid schema for response_format at ${at}: 'required' must name every key and 'additionalProperties' must be false.`;
  }
  for (const [k, p] of Object.entries(s.properties ?? {})) {
    const b = looseSchema(p, `${at}.${k}`);
    if (b) {
      return b;
    }
  }
  for (const x of [s.items, ...(s.anyOf ?? [])]) {
    const b = looseSchema(x, at);
    if (b) {
      return b;
    }
  }
  return null;
}
/* ---------- conversations with tools, streamed ---------- */
// Event names and shapes: platform.claude.com/docs/en/build-with-claude/streaming, developers.openai.com/api/docs/guides/function-calling (Responses) and the chunks of Chat Completions, ai.google.dev streamGenerateContent. Looked up on 22 Dec 2026.
/** What the tools answered since the last message of the person, and what a real service would refuse about the way the conversation was sent. */
function talked(from: Service, b: any): { results: Call['results']; bad: string } {
  const results: Call['results'] = [];
  const names = new Map<string, string>();
  const open = new Set<string>();
  let bad = '';
  const no = (t: string) => {
    bad ||= t;
  };
  const json = (x: any) => {
    try {
      return typeof x === 'string' ? JSON.parse(x) : x;
    } catch {
      return x;
    }
  };
  const use = (id: string, name: string) => {
    if (open.size && from === 'anthropic') {
      no(
        `messages: tool_use ids were found without tool_result blocks immediately after: ${[...open]}`,
      );
    }
    names.set(id, name);
    open.add(id);
  };
  const got = (id: string, out: unknown) => {
    if (!open.delete(id)) {
      no(`No tool call found for function call output with call_id ${id}.`);
    }
    results.push({ name: names.get(id)!, output: json(out) });
  };
  const fresh = () => {
    if (open.size) {
      no(`No tool output found for function call ${[...open]}.`);
    }
    results.length = 0;
  };
  for (const t of b.tools ?? []) {
    for (const f of from === 'gemini'
      ? (t.functionDeclarations ?? [])
      : [
          from === 'anthropic'
            ? { name: t.name, schema: t.input_schema }
            : from === 'openai'
              ? { name: t.name, schema: t.parameters, strict: t.strict }
              : { name: t.function?.name, schema: t.function?.parameters },
        ]) {
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(f.name ?? '')) {
        no('Invalid tool name');
      }
      if (from !== 'gemini' && f.schema?.type !== 'object') {
        no(`Invalid schema for function '${f.name}': schema must be of type "object"`);
      }
      if (f.strict) {
        const x = looseSchema(f.schema);
        if (x) {
          no(x);
        }
      }
    }
  }
  if (from === 'anthropic') {
    for (const m of b.messages) {
      const parts = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content;
      if (m.role === 'assistant') {
        const uses = parts.filter((p: any) => p.type === 'tool_use');
        if (
          uses.length &&
          b.thinking &&
          !parts.some((p: any) => p.type === 'thinking' && p.signature)
        ) {
          no('messages: Expected `thinking` or `redacted_thinking`, but found `tool_use`.');
        }
        const had = new Set(open);
        if (had.size) {
          no('messages: tool_use ids were found without tool_result blocks');
        }
        for (const p of uses) {
          names.set(p.id, p.name);
          open.add(p.id);
        }
      } else {
        for (const p of parts) {
          if (p.type === 'tool_result') {
            got(p.tool_use_id, Array.isArray(p.content) ? text(p.content) : p.content);
          }
        }
        if (parts.some((p: any) => p.type === 'text')) {
          fresh();
        }
      }
    }
  }
  if (from === 'openai') {
    for (const i of b.input) {
      if (i.type === 'item_reference' || (i.type === 'reasoning' && !i.encrypted_content)) {
        no(
          `Item with id '${i.id}' not found. Items are not persisted when \`store\` is set to false.`,
        );
      }
      if (i.type === 'function_call') {
        use(i.call_id, i.name);
      } else if (i.type === 'function_call_output') {
        got(i.call_id, i.output);
      } else if (i.role === 'user') {
        fresh();
      }
    }
  }
  if (from === 'gemini') {
    let calls: string[] = [];
    for (const c of b.contents) {
      const uses = c.parts.filter((p: any) => p.functionCall);
      const outs = c.parts.filter((p: any) => p.functionResponse);
      if (uses.length) {
        if (!uses[0].thoughtSignature) {
          no(
            `Function call is missing a thought_signature in functionCall parts. Function call \`${uses[0].functionCall.name}\``,
          );
        }
        calls = uses.map((p: any) => p.functionCall.name);
      } else if (outs.length) {
        if (outs.length !== calls.length) {
          no(
            'Please ensure that the number of function response parts is equal to the number of function call parts of the function call turn.',
          );
        }
        for (const p of outs) {
          results.push({
            name: p.functionResponse.name,
            output: json(
              p.functionResponse.response?.content ??
                p.functionResponse.response?.output ??
                p.functionResponse.response,
            ),
          });
        }
        calls = [];
      } else if (c.role === 'user') {
        results.length = 0;
      }
    }
  }
  if (from === 'openrouter' || from === 'other') {
    for (const m of b.messages) {
      if (m.role === 'assistant') {
        for (const t of m.tool_calls ?? []) {
          JSON.parse(t.function.arguments);
          use(t.id, t.function.name);
        }
      } else if (m.role === 'tool') {
        got(m.tool_call_id, typeof m.content === 'string' ? m.content : text(m.content));
      } else if (m.role === 'user') {
        fresh();
      }
    }
  }
  return { results, bad };
}
let calls = 0;
/** One step, in small pieces and in the words of each service. */
async function stream(
  from: Service,
  res: http.ServerResponse,
  model: string,
  say: Say,
  stop: string,
  input: number,
  self: { slow: number },
) {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
  const wait = () => (self.slow ? new Promise(ok => setTimeout(ok, self.slow)) : null);
  const bits = (t: string) => t.match(/[\s\S]{1,12}/g) ?? [];
  const uses = (say.use ?? []).map(u => ({
    id: `call_${++calls}`,
    name: u.name,
    args: JSON.stringify(u.input),
  }));
  const send = async (data: any, event?: string) => {
    if (res.destroyed) {
      return;
    }
    res.write(
      `${event ? `event: ${event}\n` : ''}data: ${typeof data === 'string' ? data : JSON.stringify(data)}\n\n`,
    );
    await wait();
  };
  if (from === 'anthropic') {
    const e = (d: any) => send(d, d.type);
    let i = 0;
    await e({
      type: 'message_start',
      message: {
        id: 'msg_fake',
        type: 'message',
        role: 'assistant',
        model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: {
          input_tokens: input,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          output_tokens: 1,
        },
      },
    });
    await e({
      type: 'content_block_start',
      index: i,
      content_block: { type: 'thinking', thinking: '', signature: '' },
    });
    await e({ type: 'ping' });
    await e({
      type: 'content_block_delta',
      index: i,
      delta: { type: 'signature_delta', signature: 'fakesignature' },
    });
    await e({ type: 'content_block_stop', index: i++ });
    if (say.say) {
      await e({ type: 'content_block_start', index: i, content_block: { type: 'text', text: '' } });
      for (const t of bits(say.say)) {
        await e({ type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: t } });
      }
      await e({ type: 'content_block_stop', index: i++ });
    }
    for (const u of uses) {
      await e({
        type: 'content_block_start',
        index: i,
        content_block: { type: 'tool_use', id: 'toolu_' + u.id, name: u.name, input: {} },
      });
      for (const t of ['', ...bits(u.args)]) {
        await e({
          type: 'content_block_delta',
          index: i,
          delta: { type: 'input_json_delta', partial_json: t },
        });
      }
      await e({ type: 'content_block_stop', index: i++ });
    }
    await e({
      type: 'message_delta',
      delta: {
        stop_reason:
          stop === 'length' ? 'max_tokens' : stop || (uses.length ? 'tool_use' : 'end_turn'),
        stop_sequence: null,
      },
      usage: { output_tokens: 200 },
    });
    await e({ type: 'message_stop' });
  } else if (from === 'openai') {
    let n = 0;
    let i = 0;
    const e = (type: string, d: any) => send({ type, sequence_number: n++, ...d }, type);
    const head = {
      id: 'resp_fake',
      object: 'response',
      created_at: 1,
      model,
      error: null,
      incomplete_details: null,
      output: [] as any[],
      parallel_tool_calls: true,
    };
    const out: any[] = [];
    await e('response.created', { response: { ...head, status: 'in_progress' } });
    await e('response.in_progress', { response: { ...head, status: 'in_progress' } });
    const think = {
      type: 'reasoning',
      id: `rs_${++calls}`,
      summary: [],
      encrypted_content: 'sealed',
    };
    await e('response.output_item.added', {
      output_index: i,
      item: { ...think, encrypted_content: '' },
    });
    await e('response.output_item.done', { output_index: i++, item: think });
    out.push(think);
    if (say.say) {
      const id = `msg_${++calls}`;
      const item = {
        type: 'message',
        id,
        role: 'assistant',
        status: 'completed',
        content: [{ type: 'output_text', text: say.say, annotations: [], logprobs: [] }],
      };
      await e('response.output_item.added', {
        output_index: i,
        item: { ...item, status: 'in_progress', content: [] },
      });
      await e('response.content_part.added', {
        item_id: id,
        output_index: i,
        content_index: 0,
        part: { type: 'output_text', text: '', annotations: [] },
      });
      for (const t of bits(say.say)) {
        await e('response.output_text.delta', {
          item_id: id,
          output_index: i,
          content_index: 0,
          delta: t,
          logprobs: [],
        });
      }
      await e('response.output_text.done', {
        item_id: id,
        output_index: i,
        content_index: 0,
        text: say.say,
        logprobs: [],
      });
      await e('response.content_part.done', {
        item_id: id,
        output_index: i,
        content_index: 0,
        part: item.content[0],
      });
      await e('response.output_item.done', { output_index: i++, item });
      out.push(item);
    }
    for (const u of uses) {
      const item = {
        type: 'function_call',
        id: 'fc_' + u.id,
        call_id: u.id,
        name: u.name,
        arguments: u.args,
        status: 'completed',
      };
      await e('response.output_item.added', {
        output_index: i,
        item: { ...item, arguments: '', status: 'in_progress' },
      });
      for (const t of bits(u.args)) {
        await e('response.function_call_arguments.delta', {
          item_id: item.id,
          output_index: i,
          delta: t,
        });
      }
      await e('response.function_call_arguments.done', {
        item_id: item.id,
        output_index: i,
        name: u.name,
        arguments: u.args,
      });
      await e('response.output_item.done', { output_index: i++, item });
      out.push(item);
    }
    const end = stop === 'length' ? 'incomplete' : 'completed';
    await e('response.' + end, {
      response: {
        ...head,
        status: end,
        ...(stop === 'length' && { incomplete_details: { reason: 'max_output_tokens' } }),
        output: out,
        usage: {
          input_tokens: input,
          input_tokens_details: { cached_tokens: 0 },
          output_tokens: 200,
          output_tokens_details: { reasoning_tokens: 0 },
          total_tokens: input + 200,
        },
      },
    });
  } else if (from === 'gemini') {
    const e = (parts: any[], more: any = {}) =>
      send({
        candidates: [{ content: { role: 'model', parts }, index: 0, ...more }],
        usageMetadata: {
          promptTokenCount: input,
          candidatesTokenCount: 200,
          totalTokenCount: input + 200,
        },
        modelVersion: model,
        responseId: 'fake',
      });
    for (const t of bits(say.say ?? '')) {
      await e([{ text: t }]);
    }
    if (uses.length) {
      await e(
        uses.map((u, j) => ({
          functionCall: { id: u.id, name: u.name, args: JSON.parse(u.args) },
          ...(!j && { thoughtSignature: 'c2VhbGVk' }),
        })),
      );
    }
    await e([{ text: '' }], {
      finishReason: stop === 'length' ? 'MAX_TOKENS' : stop === 'refusal' ? 'SAFETY' : 'STOP',
    });
  } else {
    const e = (delta: any, finish: string | null = null, more: any = {}) =>
      send({
        id: 'gen_fake',
        object: 'chat.completion.chunk',
        created: 1,
        model,
        choices: [{ index: 0, delta, finish_reason: finish }],
        ...more,
      });
    await e({ role: 'assistant', content: '' });
    for (const t of bits(say.say ?? '')) {
      await e({ content: t });
    }
    for (const [j, u] of uses.entries()) {
      await e({
        tool_calls: [
          { index: j, id: u.id, type: 'function', function: { name: u.name, arguments: '' } },
        ],
      });
      for (const t of bits(u.args)) {
        await e({ tool_calls: [{ index: j, function: { arguments: t } }] });
      }
    }
    await e(
      {},
      stop === 'length'
        ? 'length'
        : stop === 'refusal'
          ? 'content_filter'
          : uses.length
            ? 'tool_calls'
            : 'stop',
    );
    await send({
      id: 'gen_fake',
      object: 'chat.completion.chunk',
      created: 1,
      model,
      choices: [],
      usage: {
        prompt_tokens: input,
        completion_tokens: 200,
        total_tokens: input + 200,
        ...(from === 'openrouter' && { cost: 0.0123 }),
      },
    });
    await send('[DONE]');
  }
  res.end();
}
const MODELS: Record<Service, string[]> = {
  anthropic: ['claude-sonnet-5-6', 'claude-haiku-5-5', 'claude-opus-5-6'],
  openai: ['gpt-6.2-sol', 'gpt-6-luna', 'gpt-6.3-astra', 'gpt-image-2.5-sunburst'],
  gemini: ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-4-neon'],
  openrouter: [
    'anthropic/claude-sonnet-5.6',
    'openai/gpt-6.2-sol',
    'openai/gpt-6-luna',
    'small/blind',
  ],
  other: ['llama-4'],
};
/** What one service sends and gets, turned into the same few things. */
const text = (c: any) =>
  typeof c === 'string'
    ? c
    : (c ?? [])
        .filter(
          (p: any) =>
            ['text', 'input_text', 'output_text'].includes(p.type) ||
            (typeof p.text === 'string' && !p.type),
        )
        .map((p: any) => p.text)
        .join('\n');
export async function startFakeAI(answers: Record<string, Answer> = {}, port = 0) {
  const calls: Call[] = [];
  const odd: Odd[] = [];
  const unnamed: string[] = [];
  const seen: string[] = [];
  const own: Record<string, Answer> = { ...ANSWERS, ...answers };
  const self = {
    /** where questions for pictures go on to, see pictures.ts */ pictures: '',
    /** ms between the pieces of a streamed answer */ slow: 0,
    /** what is said in the next recordings */ speech: 'I am wearing the grey sweatpants',
    /** every recording that was sent here */ heard: [] as {
      from: Service;
      model: string;
      hints: string;
      bytes: number;
      type: string;
    }[],
  };
  const server = http.createServer(async (req, res) => {
    const parts: Buffer[] = [];
    for await (const p of req) {
      parts.push(p as Buffer);
    }
    const raw = Buffer.concat(parts);
    const at = /^\/(openai|gemini|openrouter|other)(\/.*)$/.exec(req.url ?? '');
    const from = (at?.[1] ?? 'anthropic') as Service;
    const path = (at?.[2] ?? req.url ?? '/').split('?')[0];
    seen.push(`${req.method} ${from} ${path}`);
    const send = (status: number, body: unknown, h: Record<string, string> = {}) => {
      res.writeHead(status, {
        'content-type': 'application/json',
        'request-id': 'req_fake',
        ...([429, 500, 503, 529].includes(status) && { 'retry-after-ms': '20' }),
        ...h,
      });
      res.end(JSON.stringify(body));
    };
    const err = (status: number, type: string, message: string) =>
      send(
        status,
        from === 'anthropic'
          ? { type: 'error', error: { type, message }, request_id: 'req_fake' }
          : from === 'gemini'
            ? { error: { code: status, message, status: type.toUpperCase() } }
            : { error: { message, type, code: type, param: null } },
      );
    // speech: OpenAI's /audio/transcriptions takes a form, Gemini's interactions the sound as text
    const sound =
      from === 'gemini' && path.endsWith('/interactions') && raw.includes('"type":"audio"')
        ? JSON.parse(raw.toString())
        : null;
    if (from === 'openrouter' && path.endsWith('/audio/transcriptions/models')) {
      return send(200, {
        data: [
          {
            id: 'nvidia/nemotron-3.5-transcribe',
            endpoints: [
              {
                provider_slug: 'morph/nvfp4',
                output_modalities: [
                  {
                    type: 'transcription',
                    supported_parameters: { keyterms: { type: 'array', max_items: 1000 } },
                  },
                ],
              },
              {
                provider_slug: 'deepinfra/bf16',
                output_modalities: [{ type: 'transcription', supported_parameters: {} }],
              },
            ],
          },
          {
            id: 'openai/whisper-large-v3-turbo',
            endpoints: [
              {
                provider_slug: 'groq',
                output_modalities: [{ type: 'transcription', supported_parameters: {} }],
              },
            ],
          },
        ],
      });
    }
    // OpenRouter takes the recording as JSON, refuses names where a model cannot use them, and says what it cost
    if (from === 'openrouter' && path.endsWith('/audio/transcriptions')) {
      const o = odd.shift();
      if (o?.status) {
        return err(o.status, o.type ?? 'api_error', o.message ?? 'made to fail');
      }
      if (!req.headers.authorization) {
        return err(401, 'authentication_error', 'a key is required');
      }
      const b = JSON.parse(raw.toString());
      const bytes = Buffer.from(b.input_audio?.data ?? '', 'base64').length;
      if (!bytes || !['webm', 'm4a', 'ogg', 'wav', 'mp3'].includes(b.input_audio.format)) {
        return err(400, 'invalid_request_error', 'input_audio');
      }
      if (b.keyterms && b.model !== 'nvidia/nemotron-3.5-transcribe') {
        return err(400, 'invalid_request_error', 'keyterms are not supported');
      }
      self.heard.push({
        from,
        model: b.model,
        hints: JSON.stringify([b.keyterms ?? [], b.provider ?? null]),
        bytes,
        type: b.input_audio.format,
      });
      return send(200, { text: self.speech, usage: { seconds: 4, cost: 0.00006665 } });
    }
    if (sound || path.endsWith('/audio/transcriptions')) {
      const o = odd.shift();
      if (o?.status) {
        return err(o.status, o.type ?? 'api_error', o.message ?? 'made to fail');
      }
      if (!sound && from !== 'other' && !req.headers.authorization) {
        return err(401, 'authentication_error', 'a key is required');
      }
      const form = sound
        ? null
        : await new Response(new Uint8Array(raw), {
            headers: { 'content-type': req.headers['content-type']! },
          }).formData();
      const file = form?.get('file') as File | null;
      if (form && (!file?.size || !/\.(webm|m4a|mp4|ogg|wav|mp3)$/.test(file.name))) {
        return err(400, 'invalid_request_error', `Invalid file format: ${file?.name}`);
      }
      self.heard.push({
        from,
        model: String(sound?.model ?? form?.get('model')),
        hints: sound
          ? JSON.stringify(sound.generation_config)
          : JSON.stringify([...form!.getAll('keywords[]'), form!.get('prompt')]),
        bytes: sound ? Buffer.from(sound.input[0].data, 'base64').length : file!.size,
        type: sound ? sound.input[0].mime_type : file!.type,
      });
      return send(
        200,
        sound
          ? {
              id: 'int_fake',
              status: 'completed',
              steps: [{ type: 'model_output', content: [{ type: 'text', text: self.speech }] }],
              usage: { total_input_tokens: 100, total_output_tokens: 20 },
            }
          : { text: self.speech, usage: { type: 'duration', seconds: 4 } },
      );
    }
    if (/\/(images|interactions)\b/.test(path)) {
      const to = await fetch(self.pictures + (from === 'gemini' ? path : req.url), {
        method: req.method,
        headers: Object.fromEntries(
          Object.entries(req.headers).filter(([k]) =>
            ['content-type', 'authorization', 'x-goog-api-key', 'api-revision'].includes(k),
          ),
        ) as Record<string, string>,
        body: raw.length ? raw : undefined,
      });
      res.writeHead(to.status, {
        'content-type': to.headers.get('content-type') ?? 'application/json',
      });
      return void res.end(Buffer.from(await to.arrayBuffer()));
    }
    if (path.startsWith('/grounding-api-redirect/')) {
      res.writeHead(302, { location: Buffer.from(path.split('/')[2], 'base64url').toString() });
      return void res.end();
    }
    const key = String(
      req.headers['x-api-key'] ??
        req.headers['x-goog-api-key'] ??
        req.headers.authorization?.replace(/^Bearer /, '') ??
        '',
    );
    const open = (from === 'other' && !key) || (from === 'openrouter' && path.endsWith('/models'));
    if (!key && !open) {
      return err(from === 'gemini' ? 403 : 401, 'authentication_error', 'a key is required');
    }
    if (key.startsWith('wrong') && !open) {
      return err(
        from === 'gemini' ? 400 : 401,
        from === 'gemini' ? 'invalid_argument' : 'authentication_error',
        `API key not valid: ${key}`,
      );
    }
    if (req.method === 'GET' && path.endsWith('/key')) {
      return send(200, { data: { label: 'fake', limit_remaining: 5 } });
    }
    if (req.method === 'GET' && path.endsWith('/models')) {
      return send(
        200,
        from === 'gemini'
          ? { models: MODELS.gemini.map(id => ({ name: 'models/' + id })) }
          : {
              data: MODELS[from].map(id => ({
                id,
                name: from === 'openrouter' ? `Maker: ${id.split('/')[1]}` : id,
                ...(from === 'openrouter' && {
                  architecture: {
                    input_modalities: id === 'small/blind' ? ['text'] : ['text', 'image', 'file'],
                  },
                  supported_parameters: [
                    'tools',
                    ...(id === 'small/blind' ? [] : ['structured_outputs']),
                  ],
                  pricing: { prompt: '0.000002', completion: '0.00001' },
                }),
              })),
              has_more: false,
            },
      );
    }
    const kind =
      from === 'anthropic'
        ? /^\/v1\/messages/
        : from === 'openai'
          ? /\/responses$/
          : from === 'gemini'
            ? /\/models\/([^:]+):(?:generateContent|streamGenerateContent)$/
            : /\/chat\/completions$/;
    const route = kind.exec(path);
    if (req.method !== 'POST' || !route) {
      return err(404, 'not_found_error', 'Not found');
    }
    let b: any;
    try {
      b = JSON.parse(raw.toString());
    } catch {
      return err(400, 'invalid_request_error', 'not JSON');
    }
    // the question, whichever way it was put
    const turns: { role: string; content: any }[] =
      from === 'openai'
        ? b.input
        : from === 'gemini'
          ? (b.contents ?? []).map((c: any) => ({ role: c.role, content: c.parts }))
          : (b.messages ?? []);
    const users = turns
      .filter(m => m.role === 'user')
      .flatMap(m =>
        typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : (m.content ?? []),
      );
    const said = text(users);
    const system =
      from === 'anthropic'
        ? text(b.system)
        : from === 'gemini'
          ? text(b.systemInstruction?.parts)
          : text(turns.find(m => m.role === 'system' || m.role === 'developer')?.content);
    const file = (p: any) => p.inlineData ?? p.inline_data;
    const mime = (p: any) => file(p)?.mimeType ?? file(p)?.mime_type ?? '';
    const web =
      b.tools?.find(
        (x: any) => x.name === 'web_search' || /web_search/.test(x.type ?? '') || x.googleSearch,
      ) ?? null;
    const format =
      from === 'anthropic'
        ? b.output_config?.format?.schema
        : from === 'openai'
          ? b.text?.format?.schema
          : from === 'gemini'
            ? b.generationConfig?.responseJsonSchema
            : b.response_format?.json_schema?.schema;
    const streams = b.stream === true || path.endsWith(':streamGenerateContent');
    const { results, bad } = streams ? talked(from, b) : { results: [], bad: '' };
    if (bad) {
      seen.push('refused: ' + bad);
      return err(400, 'invalid_request_error', bad);
    }
    const c: Call = {
      results,
      from,
      what: String(req.headers['x-dresser-what'] ?? ''),
      model: route[1] ?? b.model,
      text: said,
      system,
      images: users.filter(
        p => ['image', 'input_image', 'image_url'].includes(p.type) || /^image/.test(mime(p)),
      ).length,
      pdfs: users.filter(
        p => ['document', 'input_file', 'file'].includes(p.type) || /pdf/.test(mime(p)),
      ).length,
      web,
      body: b,
      headers: req.headers,
    };
    calls.push(c);
    const o = odd.shift();
    if (o?.status) {
      return err(
        o.status,
        o.type ??
          (o.status === 429
            ? 'rate_limit_error'
            : o.status === 529
              ? 'overloaded_error'
              : 'api_error'),
        o.message ?? 'made to fail',
      );
    }
    const no =
      from === 'anthropic'
        ? invalid(b)
        : from === 'gemini'
          ? null
          : format
            ? looseSchema(format)
            : null;
    if (no) {
      return err(400, 'invalid_request_error', no);
    }
    if (from === 'openai' && b.store !== false) {
      return err(400, 'invalid_request_error', 'this app must send store: false');
    }
    if (streams) {
      const a =
        o?.text ??
        (typeof own[c.what] === 'function'
          ? await (own[c.what] as Function)(c)
          : (own[c.what] ?? 'Fine.'));
      const say: Say = typeof a === 'string' ? { say: a } : a;
      return void (await stream(
        from,
        res,
        b.model ?? c.model,
        say,
        o?.stop ?? '',
        1000 + Math.round(JSON.stringify(b).length / 4),
        self,
      ));
    }
    let schema = format;
    if (!schema) {
      try {
        schema = JSON.parse(
          /JSON Schema: (\{[\s\S]*\})\s*$/.exec(
            users.map(p => p.text).find((x?: string) => x?.includes('JSON Schema: ')) ?? '',
          )?.[1] ?? 'null',
        );
      } catch {
        schema = null;
      }
    }
    const mine = own[c.what];
    const out =
      o?.text ??
      JSON.stringify(
        typeof mine === 'function' ? await (mine as Function)(c) : (mine ?? invent(schema)),
      );
    const stop = o?.stop ?? 'end';
    const tokens = 1000 + c.images * 1500 + Math.round(said.length / 4);
    const found =
      c.web && !turns.some(m => m.role === 'assistant' || m.role === 'model')
        ? [
            'https://shop.example/p/123456',
            ...[...out.matchAll(/https?:\/\/[^"\\\s]+/g)]
              .map(x => x[0])
              .filter(u => !unnamed.some(x => u.includes(x))),
          ]
        : [];
    if (from === 'openai') {
      return send(200, {
        id: 'resp_fake',
        object: 'response',
        created_at: 1,
        model: b.model,
        status: stop === 'length' ? 'incomplete' : 'completed',
        error: null,
        incomplete_details: stop === 'length' ? { reason: 'max_output_tokens' } : null,
        output: [
          { type: 'reasoning', id: 'rs_1', summary: [] },
          ...(found.length
            ? [
                {
                  type: 'web_search_call',
                  id: 'ws_1',
                  status: 'completed',
                  action: {
                    type: 'search',
                    query: 'fake',
                    sources: found.map(url => ({
                      type: 'url',
                      url: url + (url.includes('?') ? '&' : '?') + 'utm_source=openai',
                    })),
                  },
                },
              ]
            : []),
          ...(stop === 'length'
            ? []
            : [
                {
                  type: 'message',
                  id: 'msg_1',
                  role: 'assistant',
                  status: 'completed',
                  content: [
                    stop === 'refusal'
                      ? { type: 'refusal', refusal: 'I cannot help with that.' }
                      : {
                          type: 'output_text',
                          text: found.length
                            ? out.replace(
                                /(https?:\/\/[^"\\\s?]+)(?=["\\])/g,
                                '$1?utm_source=openai',
                              )
                            : out,
                          annotations: [],
                        },
                  ],
                },
              ]),
        ],
        usage: {
          input_tokens: tokens,
          input_tokens_details: { cached_tokens: 0 },
          output_tokens: 200,
          output_tokens_details: { reasoning_tokens: 0 },
          total_tokens: tokens + 200,
        },
      });
    }
    if (from === 'gemini') {
      const hop = (u: string) =>
        `http://${req.headers.host}/grounding-api-redirect/${Buffer.from(u).toString('base64url')}`;
      return send(200, {
        candidates: [
          {
            content: { role: 'model', parts: stop === 'end' ? [{ text: out }] : [] },
            finishReason: stop === 'length' ? 'MAX_TOKENS' : stop === 'refusal' ? 'SAFETY' : 'STOP',
            index: 0,
            ...(found.length && {
              groundingMetadata: {
                webSearchQueries: ['fake', 'fake again'],
                groundingChunks: found.map(u => ({ web: { uri: hop(u), title: 'Fake' } })),
              },
            }),
          },
        ],
        usageMetadata: {
          promptTokenCount: tokens,
          candidatesTokenCount: 200,
          totalTokenCount: tokens + 200,
        },
        modelVersion: c.model,
      });
    }
    if (from !== 'anthropic') {
      return send(200, {
        id: 'gen_fake',
        object: 'chat.completion',
        created: 1,
        model: b.model,
        provider: 'Fake',
        choices: [
          {
            index: 0,
            finish_reason:
              stop === 'length' ? 'length' : stop === 'refusal' ? 'content_filter' : 'stop',
            message: {
              role: 'assistant',
              content: stop === 'end' ? out : '',
              ...(found.length && {
                annotations: found.map(url => ({
                  type: 'url_citation',
                  url_citation: { url, title: 'Fake', content: 'x', start_index: 0, end_index: 1 },
                })),
              }),
            },
          },
        ],
        usage: {
          prompt_tokens: tokens,
          completion_tokens: 200,
          total_tokens: tokens + 200,
          ...(from === 'openrouter' && { cost: 0.0123 }),
        },
      });
    }
    const end = stop === 'end' ? 'end_turn' : stop === 'length' ? 'max_tokens' : stop;
    const search = found.length
      ? [
          {
            type: 'server_tool_use',
            id: 'srvtoolu_1',
            name: 'web_search',
            input: { query: 'fake' },
            caller: { type: 'direct' },
          },
          {
            type: 'web_search_tool_result',
            tool_use_id: 'srvtoolu_1',
            caller: { type: 'direct' },
            content: found.map(url => ({
              type: 'web_search_result',
              url,
              title: 'Fake',
              encrypted_content: 'x',
              page_age: null,
            })),
          },
        ]
      : [];
    send(200, {
      id: 'msg_fake',
      type: 'message',
      role: 'assistant',
      model: b.model,
      content: [
        { type: 'thinking', thinking: '', signature: 'fake' },
        ...search,
        ...(end === 'end_turn' ? [{ type: 'text', text: out, citations: null }] : []),
      ],
      stop_reason: end,
      stop_sequence: null,
      stop_details: null,
      container: null,
      usage: {
        input_tokens: tokens,
        output_tokens: 200,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0,
        cache_creation: null,
        server_tool_use: search.length ? { web_search_requests: 1, web_fetch_requests: 0 } : null,
        service_tier: 'standard',
        iterations: null,
      },
    });
  });
  await new Promise<void>(ok => server.listen(port, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return Object.assign(self, {
    url,
    calls,
    /** every request, as "GET openai /v1/models" */ seen,
    /** change or add answers at any time */ answers: own,
    /** queue one-off odd replies: errors, stop reasons, raw text */ odd,
    /** parts of addresses the search did not name, so the model made them up */ unnamed,
    /** where each service is found here; no keys */ env: {
      ANTHROPIC_BASE_URL: url,
      OPENAI_BASE_URL: url + '/openai/v1',
      GEMINI_BASE_URL: url + '/gemini',
      OPENROUTER_BASE_URL: url + '/openrouter/v1',
      DRESSER_FAKES: '1',
    },
    /** a server of one's own, to be typed under "Other" */ home: url + '/other/v1',
    close: () =>
      new Promise<void>(ok => {
        server.closeAllConnections();
        server.close(() => ok());
      }),
  });
}
export type FakeAI = Awaited<ReturnType<typeof startFakeAI>>;
if (import.meta.main) {
  const c = await startFakeAI({}, +(process.argv[2] ?? 8899));
  console.log(
    `${Object.entries(c.env)
      .map(([k, v]) => `${k}=${v}`)
      .join(' ')}\nOther: ${c.home}`,
  );
}
