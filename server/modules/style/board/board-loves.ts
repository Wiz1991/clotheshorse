// The likes that a board stands for, counted from what is worn in its pictures. Rules only, no AI.
import { randomUUID } from 'node:crypto';
import { ruleName, sameColour, TONES, toneOf } from '../../../../shared/stylist.ts';
import type {
  Cut,
  GarmentType,
  LookPiece,
  SavedLook,
  StyleRule,
} from '../../../../shared/types.ts';

type Taste = Pick<StyleRule, 'type' | 'tone' | 'cut' | 'pattern'>;

const MOST_LOVES = 5;
const MOST_REFUSED = 60;
/** In fewer pictures than this it can be chance. */
const LEAST_LOOKS = 3;
const LEAST_SHARE = 0.25;
/** Of the looks with such a garment, how many have it in the same cut. */
const CUT_SHARE = 0.6;
/** In nearly every picture there is, so they say nothing about taste unless their cut repeats. */
const EVERYDAY: GarmentType[] = ['tee', 'sneaker'];
const isWhite = (hex: string) => sameColour(hex, TONES.white.hex);

const isFromBoard = (rule: StyleRule) => rule.from === 'board';
export const withoutBoard = (rules: StyleRule[] = []) => rules.filter(rule => !isFromBoard(rule));

/** The cut most of these have. */
function usualCut(pieces: LookPiece[]): Cut | undefined {
  return (['slim', 'straight', 'wide'] as const).find(
    cut => pieces.filter(piece => piece.cut === cut).length >= CUT_SHARE * pieces.length,
  );
}

/** What repeats, the most frequent first. */
function whatRepeats(looks: SavedLook[]): Taste[] {
  const least = Math.max(LEAST_LOOKS, LEAST_SHARE * looks.length);
  const seen = new Map<string, { taste: Taste; pieces: LookPiece[]; looks: Set<string> }>();
  const note = (taste: Taste, piece: LookPiece, look: string) => {
    const key = JSON.stringify(taste);
    const entry = seen.get(key) ?? { taste, pieces: [], looks: new Set() };
    entry.pieces.push(piece);
    entry.looks.add(look);
    seen.set(key, entry);
  };
  for (const { id, pieces } of looks) {
    for (const piece of pieces) {
      note({ type: piece.type }, piece, id);
      if (!isWhite(piece.hex)) {
        note({ tone: toneOf(piece.hex) }, piece, id);
      }
      if (piece.pattern !== 'plain') {
        note({ pattern: piece.pattern }, piece, id);
      }
    }
  }
  return [...seen.values()]
    .filter(entry => entry.looks.size >= least)
    .sort((one, other) => other.looks.size - one.looks.size)
    .flatMap(({ taste, pieces }) => {
      const cut = taste.type && usualCut(pieces);
      const isEveryday = !!taste.type && EVERYDAY.includes(taste.type) && !cut;
      return isEveryday ? [] : [{ ...taste, ...(cut && { cut }) }];
    });
}

/** What was said about a wider group holds for this too: no jeans means no wide jeans. */
const isRuledOut = (taste: Taste, own: StyleRule[]) =>
  own.some(
    rule =>
      rule.say === 'never' &&
      !rule.slot &&
      (['type', 'tone', 'cut', 'pattern'] as const).every(
        part => !rule[part] || rule[part] === taste[part],
      ),
  );

interface Before {
  /** Names of the likes the board gave last time. */
  loves: string[];
  refused: string[];
}
/** All rules with those of the board brought up to date. What the person said themselves is never doubled or contradicted, and what they took away stays away. */
export function withBoardLoves(rules: StyleRule[], looks: SavedLook[], before: Before) {
  const others = withoutBoard(rules);
  const earlier = new Map(rules.filter(isFromBoard).map(rule => [ruleName(rule), rule]));
  const takenAway = before.loves.filter(name => !earlier.has(name));
  const refused = [...new Set([...before.refused, ...takenAway])].slice(-MOST_REFUSED);
  const known = new Set([...others.map(ruleName), ...refused]);
  const loves = whatRepeats(looks)
    .filter(taste => !known.has(ruleName(taste)) && !isRuledOut(taste, others))
    .slice(0, MOST_LOVES)
    .map(
      (taste): StyleRule =>
        earlier.get(ruleName(taste)) ?? {
          id: randomUUID().slice(0, 12),
          say: 'love',
          at: Date.now(),
          from: 'board',
          ...taste,
        },
    );
  return { rules: [...others, ...loves], loves: loves.map(ruleName), refused };
}
