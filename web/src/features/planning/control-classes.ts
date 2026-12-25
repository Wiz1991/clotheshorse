// Classes for controls that several screens place in the same way.

/** The three dots, lined up with the edge of the page. */
export const EDGE_MENU_BUTTON = '-mr-3 pointer-fine:-mr-2';
/** Height of a text field: a finger on touch, less with a mouse. */
export const TALL_FIELD = 'h-11! pointer-fine:h-10!';
/** A tick box with a finger-sized area around it. */
export const TICK_BOX = 'relative size-5 after:absolute after:-inset-[13px]';

/** The line under a name: muted, and red when it is urgent. */
export const getNoteClass = (isUrgent: boolean) =>
  `block text-[13px] ${isUrgent ? 'text-destructive' : 'text-muted-foreground'}`;
