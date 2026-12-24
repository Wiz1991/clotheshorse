// Sizes for the wall: read from the door, pressed with a wet finger.

const LARGE_BUTTON =
  'text-base sm:h-20 sm:gap-3 sm:text-2xl sm:pointer-fine:h-20 sm:[&_svg]:size-6.5!';
/** The main buttons, side by side, sharing the width. */
export const MAIN_BUTTON = `h-14 flex-1 ${LARGE_BUTTON}`;
/** As large as those, for one that stands by itself. */
export const SINGLE_BUTTON = `h-14 ${LARGE_BUTTON}`;
export const SMALL_BUTTON =
  'max-sm:px-3 sm:h-14 sm:px-6 sm:text-base sm:pointer-fine:h-14 [&_svg]:size-5!';
export const MUTED = 'text-muted-foreground';
