// What a picture model is asked for when it makes the studio photo that try-ons start from.
import type { Body } from '../../../../shared/types.ts';

interface StudioPictures {
  /** number of the picture that shows them from the side */
  side?: number;
}

/** Picture 1 is the person head to toe, picture 2 their face from close up. */
export function studioPrompt(body: Body, { side }: StudioPictures = {}): string {
  const sideView = side ? ` Picture ${side} shows them turned, only to get their build right.` : '';
  const height = body.height ? ` They are ${Math.round(body.height)} cm tall.` : '';
  return `Make a new full-length studio photo of the person in picture 1. Picture 2 is a close-up of the same person: take the face from it.${sideView}${height}
It must be this very person, so that friends would not notice anything. Keep the shape and proportions of the face, eyes, brows, nose, mouth, jaw and ears, the hairline, hair and beard, the skin tone with its marks, glasses if they wear them, and their age. Keep the build: shoulders, chest, waist, hips, arms and legs as wide and as long as they are. Do not make them slimmer, more muscular, younger or prettier.
Picture 1 was taken with a phone, which bends a face and a body that are far off or near the edge, and its light is poor. Put that right: show them as a portrait lens sees them from five metres away, at chest height.
Pose: standing upright and relaxed, facing the camera, shoulders down, weight slightly on one leg, arms loose and a little away from the body, both hands empty and in view, a calm and friendly look into the camera.
Clothes: a plain, close-fitting light grey T-shirt, plain straight dark grey trousers, plain white trainers. No print, no logo, no jewellery, no bag.
Light: large soft daylight from the front and slightly to one side, both halves of the face well lit, true colours. Background: a plain, seamless, warm light grey studio wall and floor, with a soft shadow under the feet.
The whole person is in the picture and in the middle, from a little above the hair to a little below the shoes.
One realistic photo with real skin texture, no text, no border.`;
}
