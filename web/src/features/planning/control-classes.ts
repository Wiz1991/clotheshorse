// Classes for controls that several screens place in the same way.

/** The bar with the buttons at the bottom of a long dialog. It stays in sight. */
export const SHEET_FOOTER =
  'sticky -bottom-5 -mx-5 -mb-5 flex items-center justify-end gap-2 border-t bg-background px-5 py-3 max-sm:shadow-[0_3rem_0_var(--background)]';
/** The three dots, lined up with the edge of the page. */
export const EDGE_MENU_BUTTON = '-mr-3 pointer-fine:-mr-2';
/** Menu rows a finger can hit. */
export const MENU_ROW = 'min-h-11 pointer-fine:min-h-9';
/** Height of a text field: a finger on touch, less with a mouse. */
export const TALL_FIELD = 'h-11! pointer-fine:h-10!';
/** A tick box with a finger-sized area around it. */
export const TICK_BOX = 'relative size-5 after:absolute after:-inset-[13px]';

/** The line under a name: muted, and red when it is urgent. */
export const getNoteClass = (isUrgent: boolean) =>
  `block text-[13px] ${isUrgent ? 'text-destructive' : 'text-muted-foreground'}`;
