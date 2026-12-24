import { quoted } from '../../../ai/language.ts';
import { CALLED, type Which } from '../machine.ts';

export const READING_RULES = `Read out every programme of the machine for an app that tells its owner exactly what to select. A wrong figure can shrink or ruin clothes: copy figures from the tables, never fill in what is usual for such machines.
For the machine:
- kg: its largest load for washing, or for drying when it only dries. dryKg: for a washer-dryer the largest load it dries, which is less than it washes. null for any other machine. temps: every temperature that can be selected, 0 for cold. spins: every spin speed that can be selected in rpm, 0 for no spin. Empty when the manual does not list them.
- drawerMain, drawerSoftener: the sign on the drawer compartment for the main wash detergent and for softener, such as "II" or "2". null when it is only a picture.
For each programme:
- name: exactly as printed on the machine's panel, in that language. When the manual shows the panel name and a translation, take the panel name.
- about: in your own words, a few words on what it is for.
- washes: false for rinse, spin, drain, drum cleaning, steam or refresh programmes without a wash, and for programmes that only dry.
- dries: true when it dries with heat, by itself or right after washing. A drying level or a drying time that is chosen on its own, such as "Cupboard dry", is a programme too: list each. false when drying can only be added to it.
- dryness: how dry it leaves things. iron: still a little damp, for ironing. cupboard: ready to put away, also when the manual says "dry" or "normal". extra: for thick or many-layered things. time: one chooses how long it runs. null when it does not dry.
- fabrics: only what the manual says it is for. cotton: robust cotton or linen. synthetic: easy-care, synthetics and blends. mixed: cotton and synthetics together. delicate: delicates, viscose, lace, satin. wool and silk only when they are named. hand: it is said to suit things labelled hand wash. dark, denim, shirts, sport, outdoor (waterproof, membrane), down, towels only when named.
- special: when the programme is made for one kind of thing only and not for ordinary laundry, that kind, such as shirts, dark, denim, sport, outdoor, down or towels. Its name usually says so. null for cotton, easy-care, mixed, delicate, quick and other general ones.
- action: verymild for wool, silk or hand-wash programmes; mild for easy-care, delicate, sportswear, outdoor and other gentle ones; normal for cotton and other full-strength programmes, also for quick ones unless they are called gentle. For a programme that dries it is the heat: mild when the manual says low temperature, low heat or gentle drying, verymild for wool, silk or finishing, normal for all others and whenever the manual does not say.
- temps: the temperatures that can be selected for it, 0 for cold. When only a maximum is given, leave it empty and give maxTemp.
- A range such as "cold - 40 - 60 °C" stands for every temperature of the machine from the first to the last: list them all when the manual says which the machine has, else only the printed ones. The same goes for spin speeds.
- maxSpin in rpm, maxKg in kg (without options that shorten the programme; for one that dries, the most it dries), minutes for its usual setting, for drying with that load. quick: a short programme for lightly soiled things.
- softener: false when the manual says not to use softener with it.
- page: the page of the manual its row is on.
- null for anything the manual does not say.
notes: up to 8 warnings of this manual that protect clothes, short and in your own words.`;

/** What the model is given: which machine, and how the pages are counted. */
export const whatIsSent = (src: {
  pdf?: unknown;
  pages?: number[];
  brand: string;
  model: string;
  of?: Which;
}) =>
  `This is ${src.pdf ? 'part of the manual' : 'a set of photos of the manual'} of a ${CALLED[src.of ?? 'machine']}. ${quoted('machine', `${src.brand} ${src.model}`)}\n${src.pages ? `The file holds pages ${src.pages.join(', ')} of the manual in this order. Give pages by these numbers.` : src.pdf ? 'Give pages as counted from the first page of the file.' : 'Give the number of the photo as page.'} If the manual covers several models, use what applies to this one.`;
