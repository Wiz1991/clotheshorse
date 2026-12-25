// What a picture model is asked for when it makes the studio photo that try-ons start from.
import type { StudioPose } from '../../../../shared/studio.ts';
import type { Body } from '../../../../shared/types.ts';

const POSES: Record<StudioPose, string> = {
  relaxed:
    'standing upright and at ease, facing the camera, weight on one leg so that the hips tilt a little, arms loose and slightly away from the body, both hands in view',
  pocket:
    'standing at ease, facing the camera, weight on one leg, one hand in a trouser pocket with the thumb out, the other arm loose',
  walking:
    'walking slowly towards the camera, caught in the middle of a relaxed step, arms swinging a little, body facing the camera',
  turned:
    'the body turned about thirty degrees to one side, the face towards the camera, one foot in front of the other, arms loose and away from the body',
};

interface StudioPictures {
  pose?: StudioPose;
  /** number of the picture that shows them from the side */
  side?: number;
}

/** Picture 1 is the person head to toe, picture 2 their face from close up. */
export function studioPrompt(body: Body, { side, pose = 'relaxed' }: StudioPictures = {}): string {
  const sideView = side ? ` Picture ${side} shows them turned, only to get their build right.` : '';
  const height = body.height ? ` They are ${Math.round(body.height)} cm tall.` : '';
  return `Make a new full-length fashion photo of the person in picture 1, the way a good clothing brand photographs a model for its shop: a new pose, new light and a new place, not picture 1 touched up. Picture 2 is a close-up of the same person: take the face from it.${sideView}${height}
It must be this very person, so that friends would not notice anything. Keep the shape and proportions of the face, eyes, brows, nose, mouth, jaw and ears, the hairline, hair and beard, the skin tone with its marks, glasses if they wear them, and their age. Keep the build: shoulders, chest, waist, hips, arms and legs as wide and as long as they are. Do not make them slimmer, more muscular, younger or prettier.
Picture 1 was taken with a phone, which bends a face and a body that are far off or near the edge, and its light is poor. Put that right: show them as a portrait lens sees them from five metres away, at chest height.
Pose: ${POSES[pose]}. Shoulders down, back straight, hands empty, nothing in front of the chest or waist, a calm and confident look into the camera.
Clothes: a plain, close-fitting light grey T-shirt, plain straight dark grey trousers, plain white trainers. No print, no logo, no jewellery, no bag.
Light: a professional studio, large soft daylight from the front and slightly to one side, both halves of the face well lit, true colours. Background: a plain, seamless, warm light grey studio wall and floor, with a soft shadow under the feet.
The whole person is in the picture and in the middle, from a little above the hair to a little below the shoes.
One realistic photo with real skin texture, no text, no border.`;
}
