// The stylist: does this piece suit this person? Colour, build, age and what they really wear. Pure functions, no I/O.
//
// What the rules rest on, strongest first:
// 1. What the person says ("never", "love") and which colours they preferred next to their own face.
// 2. What they own and wear.
// 3. Eye colour, then skin. People match warmer, darker, stronger colours to dark eyes and blues to light eyes and fair skin
//    (Perrett and Sprengelmeyer 2021; Perrett 2023). "Seasonal colour types" have no such support, so they are not used.
// 4. Proportions, as menswear and womenswear stylists broadly agree on them. Conventions, not laws, so they weigh little.
// Only an index: every rule lives in the file of its subject.

export { registerOf } from './stylist/age-notes.ts';
export { contrastOf, depthOf, EYES, eyesOf, HAIRS, SKINS } from './stylist/colouring.ts';
export { guide } from './stylist/guide.ts';
export { judge, type Note, type Verdict, whyNotes } from './stylist/judge.ts';
export { dressAge, missing, type Person, person } from './stylist/person.ts';
export { cutOf, matches, ruleName } from './stylist/rules.ts';
export { type Shape, shapeOf } from './stylist/shape.ts';
export { suit, together } from './stylist/suit.ts';
export { tailored } from './stylist/tailored.ts';
export { colourDistance, nearest, sameColour, TONES, toneOf } from './stylist/tones.ts';
