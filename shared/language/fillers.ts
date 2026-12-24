// Words that say nothing about where, when or what.
const FILLERS = new Set(
  "i im i'm ive id we us me my our you it its it's he she they a an the this that these those on in at to for of from until till with and or then also but so please plan make add create need want would like love lets let's let go going gonna get be is am are was will ll i'll we'll shall can could might may have having has do doing there here some one two three only just really maybe probably trip trips travel travelling traveling holiday holidays vacation weekend weekends away visit visiting fly flying flight drive driving day days night nights evening week weeks morning wear pack packing clothes outfit outfits something hi hey hello thanks thank ok okay yes no not next coming day's about around what should".split(
    ' ',
  ),
);
export const isFiller = (word: string) => FILLERS.has(word);
