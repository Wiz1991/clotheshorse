/** What is stored has no fields that are not set. */
export const withoutUnset = <T extends object>(thing: T): T =>
  Object.fromEntries(Object.entries(thing).filter(([, value]) => value !== undefined)) as T;
