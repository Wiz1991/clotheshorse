import { CALLED, type Which } from '../machine.ts';

export const findingRules = (
  of: Which,
) => `Find the instruction manual (user manual, operating instructions) of a ${CALLED[of]}.
- Best is the PDF itself on the maker's own site, then the maker's support page for this model, then a library of manuals. No shops, forums, videos, spare parts, installation leaflets, energy labels or quick guides.
- exact: true only when the result itself names this model number or a version of it that differs only in colour or country.
- Prefer English. Another language is fine when there is no English one.
- Give only addresses that came up in your search, best first. An empty list is a good answer when there is nothing.
- series: true when this is the name of a whole range and not one model number, such as "Serie 6", "W1" or "EcoBubble". Machines of one range have different programmes, so do not choose one of them.
- models: only for a series: the exact model numbers in it that came up in your search, those sold in this country first, eight at most. Otherwise empty.`;
