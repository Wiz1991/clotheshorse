// The rules a care label prints in words beside its symbols: wash inside out, with like colours, dry flat. The laundry sorts by them and the garment page shows them.
import type { CareRule, Item } from './types.ts';

/** Every rule, as it is said to the person. */
export const CARE_RULES = {
  'inside-out': 'Wash inside out',
  'like-colours': 'Wash with like colours',
  alone: 'Wash separately',
  'dye-runs': 'Colour may rub off',
  fasten: 'Close fasteners first',
  'wash-bag': 'Wash in a mesh bag',
  'no-softener': 'No fabric softener',
  'dry-flat': 'Dry flat',
  'line-dry': 'Hang to dry',
  'dry-inside-out': 'Dry inside out',
  shade: 'Dry away from sunlight',
  reshape: 'Reshape while damp',
} satisfies Record<string, string>;
export const CARE_RULE_NAMES = Object.keys(CARE_RULES) as [CareRule, ...CareRule[]];

export const hasRule = (item: Pick<Item, 'careRules'>, rule: CareRule) =>
  !!item.careRules?.includes(rule);

/** The label says its colour comes off on other things. "Separately or with like colours" is about dye too. */
export const labelSaysDyeRuns = (item: Pick<Item, 'careRules'>) =>
  hasRule(item, 'dye-runs') || hasRule(item, 'like-colours') || hasRule(item, 'alone');

/** Nothing else may be in the drum. A label that also allows like colours does not ask for that. */
export const mustWashAlone = (item: Pick<Item, 'careRules'>) =>
  hasRule(item, 'alone') && !hasRule(item, 'like-colours');
