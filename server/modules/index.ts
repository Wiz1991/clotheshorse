// Every part of the server. The session comes first and is started by app.ts itself: it finds out whose request it is.
import { ai } from '../ai/ai.routes.ts';
import type { Module } from '../core/context.ts';
import { chat } from './assistant/assistant.routes.ts';
import { memory } from './assistant/memory.routes.ts';
import { voice } from './assistant/voice.routes.ts';
import { capture } from './capture/capture.routes.ts';
import { imports } from './imports/imports.routes.ts';
import { machine } from './laundry/machine.routes.ts';
import { images } from './pictures/pictures.routes.ts';
import { planner } from './planning/planning.routes.ts';
import { share } from './share/share.routes.ts';
import { deals } from './shop/shop.routes.ts';
import { style } from './style/style.routes.ts';
import { system } from './system/system.routes.ts';
import { describe } from './wardrobe/describe.routes.ts';
import { outfits } from './wardrobe/outfits.routes.ts';
import { core } from './wardrobe/wardrobe.routes.ts';
import { wording } from './wardrobe/wording.ts';

export const MODULES = {
  ai,
  capture,
  chat,
  core,
  deals,
  describe,
  images,
  imports,
  machine,
  memory,
  outfits,
  planner,
  share,
  style,
  system,
  voice,
  wording,
} satisfies Record<string, Module>;
export type ModuleName = keyof typeof MODULES;
