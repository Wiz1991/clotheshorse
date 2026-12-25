// The question about a care label.
import { CARE_RULES } from '../../../../shared/care-rules.ts';

const rules = Object.entries(CARE_RULES)
  .map(([rule, words]) => `${rule} (${words})`)
  .join(', ');
export const LABEL_PROMPT = `Transcribe this garment label exactly. Copy numbers and words as printed; do not correct or complete them. Several pictures are parts of the same label, or other labels and tags on the same garment: the fibres may be on one, the symbols on another and the brand on a third. Give one answer for all of them together.
- parts: the fibres of each part with the percentages as printed, fibre names in English lower case ("cotton", "elastane", "polyamide", "merino wool"). The main fabric is "shell". Several languages usually repeat the same list: give it once.
- wash, temp, tumble, iron, bleach: from the words or the care symbols. A tub with a number is a machine wash at that temperature, two lines under it or the word wool means "wool", a hand in the tub "hand", only a circle "dryclean". A crossed-out symbol means it is not allowed. Look at each symbol by itself: a cross belongs only to the symbol it lies on. An iron with one dot is low, with two or three dots or none medium or high.
- bars: how many lines are under the tub, 0, 1 or 2. Words such as gentle, mild or delicate cycle count as 1. null when there is no tub or its lower edge cannot be seen clearly: a missed line shrinks clothes.
- dots: how many dots are in the circle of the tumble dryer symbol, 1 or 2. Words such as low heat count as 1, normal heat as 2. null when there are none or they cannot be counted for certain: too much heat shrinks clothes.
- rules: the care instructions given in words beside the symbols, from this list: ${rules}. "Wash separately or with like colours" is both alone and like-colours. Only what the label says.
- size: the size people shop by, such as S or 32/34. Take a national size such as 170-88-75 only when it is the only one printed.
- code: the style or article number. Where numbers stand without a word, it is the one that is printed twice or beside the product name. Never an RN or CA registration number.
- numbers: every number of six digits or more on the label, the style number too, but not RN and CA numbers.
- brand: only when printed on the label.
- maker: the company printed on it, with its website, town and RN or CA number, copied. It helps to find out whose garment it is.
- product and colour: the name of the product and of its colour, only when the label prints them in words.
- origin: the country it was made in, in English.
- null for whatever cannot be read. A wrong percentage is worse than a missing one. Never add a fibre that is not printed.`;
