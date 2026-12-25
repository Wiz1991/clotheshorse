// What a model for text can do.
import { googleModelCapabilities } from '@ai-sdk/google';
import { openaiModelCapabilities } from '@ai-sdk/openai';
import { BASE, type ProviderId, type TextProvider } from './providers.ts';

const DAY = 864e5;
const FIVE_MINUTES = 3e5;

export interface Can {
  /** Pictures as input. */
  images: boolean;
  pdf: boolean;
  web: boolean;
  /** Keeps to a JSON schema by itself. */
  schema: boolean;
}

/* ---------- what OpenRouter says about its models ---------- */
interface RouterEntry {
  id: string;
  architecture?: { input_modalities?: string[] };
  supported_parameters?: string[];
}
/** Nothing personal, so it is kept for everybody. */
let routerList: { until: number; models: Map<string, Can> } | null = null;

/** OpenRouter says for each of its models what goes in. */
export async function learn(from: ProviderId) {
  if (from !== 'openrouter' || (routerList && routerList.until > Date.now())) {
    return;
  }
  const known = routerList?.models;
  try {
    const response = await fetch(`${BASE.openrouter()}/models`, {
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
    });
    const list = response.ok ? ((await response.json()) as { data?: RouterEntry[] }) : null;
    if (!Array.isArray(list?.data)) {
      throw new Error('no list');
    }
    routerList = {
      until: Date.now() + DAY,
      models: new Map(list.data.map(entry => [entry.id, routerCan(entry)])),
    };
  } catch {
    routerList = { until: Date.now() + FIVE_MINUTES, models: known ?? new Map() };
  }
}

function routerCan(entry: RouterEntry): Can {
  const inputs = entry.architecture?.input_modalities ?? ['text'];
  const parameters = entry.supported_parameters ?? [];
  return {
    images: inputs.includes('image'),
    pdf: inputs.includes('file'),
    web: parameters.includes('tools'),
    schema: parameters.includes('structured_outputs'),
  };
}
/** An ending such as ":free" is a way to run the model, not another model. */
const onRouter = (model: string) => routerList?.models.get(model.replace(/:\w+$/, ''));

/* ---------- what a model can do ---------- */
const ALL: Can = { images: true, pdf: true, web: true, schema: true };
const NOTHING: Can = { images: false, pdf: false, web: false, schema: false };

/** Only what is known to be missing is ruled out, so that a model of tomorrow is tried. */
export function can(from: TextProvider, model: string): Can {
  switch (from) {
    case 'anthropic':
      return ALL;
    case 'openai':
      return openaiCan(model);
    case 'gemini':
      return geminiCan(model);
    case 'openrouter':
      return onRouter(model) ?? { ...ALL, pdf: false };
    case 'other':
      // there is no way to ask a server of one's own, so pictures are tried and a refusal is put into words
      return { images: true, pdf: false, web: false, schema: true };
  }
}
function openaiCan(model: string): Can {
  const known = openaiModelCapabilities(model)?.endpoints.responses?.capabilities;
  if (!known) {
    return /^(gpt-3|o1-mini|o3-mini|gpt-4$|gpt-4-)/.test(model) ? NOTHING : ALL;
  }
  const seesPictures = known.inputs?.image !== false;
  return {
    images: seesPictures,
    pdf: seesPictures,
    web: known.tools?.usage !== false && !/4\.1-nano/.test(model),
    schema: known.objectGeneration !== false,
  };
}
function geminiCan(model: string): Can {
  const known = googleModelCapabilities(model)?.endpoints.generateContent?.capabilities;
  if (!known) {
    return ALL;
  }
  const seesPictures = known.inputs?.image !== false;
  return {
    images: seesPictures,
    pdf: seesPictures,
    web: known.tools?.googleSearch !== false,
    schema: known.objectGeneration !== false,
  };
}
