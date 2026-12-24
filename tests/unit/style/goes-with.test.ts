import { describe, expect, it } from 'vitest';
import { clashOf, visibleColours } from '../../../shared/colour-harmony.ts';
import { goesWith } from '../../../shared/goes-with.ts';
import { DAY, pieces, score } from '../../../shared/logic.ts';
import { sample } from '../../../shared/sample.ts';
import type { Item, State, WearLog } from '../../../shared/types.ts';

const NOW = new Date(2026, 11, 22, 11).getTime();
const SETTINGS = { sizes: {}, body: {}, look: {}, dept: 'men', likes: {}, warm: 0 };
const COLOURS = {
  burgundy: '#6d2430',
  olive: '#5b6247',
  brightRed: '#b5382c',
  brightGreen: '#2f8f3c',
  orange: '#e0701a',
  navy: '#26304f',
  white: '#f7f8fa',
};

/** The sample wardrobe on one fixed day. */
const aWardrobe = (log: WearLog[] = [], change: (items: Item[]) => Item[] = items => items) => {
  const { items } = sample(NOW);
  return {
    now: NOW,
    items: change(items),
    plans: [],
    trips: [],
    day: [],
    log,
    settings: SETTINGS,
  } as unknown as State;
};
const find = (state: State, id: string) => state.items.find(item => item.id === id)!;
const aWornDay = (daysAgo: number, ids: string[], more: Partial<WearLog> = {}): WearLog => ({
  id: `log-${daysAgo}`,
  at: NOW - daysAgo * DAY,
  ids,
  occ: 'casual',
  ...more,
});
const JUMPER = 's9';
const RED_BEANIE = 's21';
const BLUE_SCARF = 's22';
const WORN_LOOK = [JUMPER, 's1', 's14', 's18'];

describe('colours that are worn together', () => {
  it('lets neutrals go with everything', () => {
    expect(clashOf(COLOURS.navy, COLOURS.orange)).toBe(0);
    expect(clashOf(COLOURS.white, COLOURS.brightGreen)).toBe(0);
  });

  it('lets muted colours go together and keeps strong ones apart', () => {
    const muted = clashOf(COLOURS.burgundy, COLOURS.olive);
    const strong = clashOf(COLOURS.orange, COLOURS.brightGreen);

    expect(muted).toBeLessThan(0.2);
    expect(strong).toBeGreaterThan(0.8);
  });

  it('gives the same answer in both directions', () => {
    expect(clashOf(COLOURS.brightRed, COLOURS.burgundy)).toBe(
      clashOf(COLOURS.burgundy, COLOURS.brightRed),
    );
  });

  it('sees the second colour of a piece', () => {
    const trainers = find(aWardrobe(), 's18');

    expect(visibleColours(trainers)).toEqual(['#2f6b4f']);
  });

  it('prefers olive trousers to orange ones under a burgundy jumper', () => {
    const state = aWardrobe();
    const trousersIn = (hex: string) => ({
      top: find(state, 's1'),
      mid: find(state, JUMPER),
      bottom: { ...find(state, 's16'), hex, art: undefined },
      shoes: find(state, 's18'),
    });
    const context = { occ: 'casual' as const, temp: 16, rain: false, now: NOW };

    expect(score(trousersIn(COLOURS.olive), context)).toBeGreaterThan(
      score(trousersIn(COLOURS.orange), context),
    );
  });
});

describe('what a piece goes with', () => {
  it('shows what was really worn first, and says how often', () => {
    const state = aWardrobe([1, 4, 9].map(daysAgo => aWornDay(daysAgo, WORN_LOOK)));

    const matches = goesWith(state, find(state, JUMPER));

    expect(matches[0].timesWorn).toBe(3);
    expect(new Set(matches[0].ids)).toEqual(new Set(WORN_LOOK));
    expect(matches.slice(1).every(match => match.timesWorn === 0)).toBe(true);
  });

  it('counts the same clothes under another coat as one outfit', () => {
    const state = aWardrobe([aWornDay(1, WORN_LOOK), aWornDay(3, [...WORN_LOOK, 's12'])]);

    const worn = goesWith(state, find(state, JUMPER)).filter(match => match.timesWorn > 0);

    expect(worn).toHaveLength(1);
    expect(worn[0].timesWorn).toBe(2);
  });

  it('leaves out an outfit that was not liked, or that has lost a piece', () => {
    const disliked = aWornDay(1, WORN_LOOK, { like: -1 });
    const incomplete = aWornDay(2, [JUMPER, 'thrown-away', 's16']);
    const state = aWardrobe([disliked, incomplete]);

    const matches = goesWith(state, find(state, JUMPER));

    expect(matches.every(match => match.timesWorn === 0)).toBe(true);
  });

  it('never shows more than four, nor the same clothes twice', () => {
    const state = aWardrobe([1, 4].map(daysAgo => aWornDay(daysAgo, WORN_LOOK)));

    for (const item of state.items) {
      const matches = goesWith(state, item);
      const looks = matches.map(match => [...match.ids].sort().join());

      expect(matches.length).toBeLessThanOrEqual(4);
      expect(new Set(looks).size).toBe(looks.length);
      expect(matches.every(match => match.ids.includes(item.id))).toBe(true);
    }
  });

  it('chooses other clothes for a red beanie than for a blue scarf', () => {
    const state = aWardrobe();
    const looksWith = (id: string) =>
      goesWith(state, find(state, id)).map(match => match.ids.filter(other => other !== id).join());

    expect(looksWith(RED_BEANIE)).not.toEqual(looksWith(BLUE_SCARF));
  });

  it('keeps the red beanie away from the burgundy jumper', () => {
    const state = aWardrobe();

    const matches = goesWith(state, find(state, RED_BEANIE));

    expect(matches.some(match => match.ids.includes(JUMPER))).toBe(false);
  });

  it('says which pieces are in the laundry', () => {
    const state = aWardrobe([aWornDay(1, WORN_LOOK)], items =>
      items.map(item => (item.id === 's14' ? { ...item, status: 'basket' } : item)),
    );

    const [worn] = goesWith(state, find(state, JUMPER));

    expect(worn.inLaundry).toEqual(['s14']);
  });

  it('leaves out clothes that were given away', () => {
    const state = aWardrobe([], items =>
      items.map(item => (item.id === 's16' ? { ...item, status: 'away' } : item)),
    );

    const matches = goesWith(state, find(state, JUMPER));

    expect(matches.flatMap(match => match.ids)).not.toContain('s16');
  });

  it('has nothing to say about pyjamas and clothes for home', () => {
    const state = aWardrobe();

    expect(goesWith(state, find(state, 's30'))).toEqual([]);
    expect(goesWith(state, find(state, 's35'))).toEqual([]);
  });

  it('only shows pieces that exist', () => {
    const state = aWardrobe();
    const owned = new Set(state.items.map(item => item.id));

    const shown = state.items.flatMap(item => goesWith(state, item));

    expect(shown.flatMap(match => pieces(match.outfit)).every(item => owned.has(item.id))).toBe(
      true,
    );
  });
});
