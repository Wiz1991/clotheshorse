/** The fields that change. Null takes one away. */
export type Patch<T> = { [K in keyof T]?: T[K] | null };

type WithoutEmpty<T> = { [Key in keyof T]: Exclude<T[Key], null | undefined> };
/** Leaves out the fields that are null or undefined. */
export const withoutEmpty = <T extends object>(fields: T) =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== null && value !== undefined),
  ) as WithoutEmpty<T>;

export const withPatch = <T extends object>(thing: T, patch: Patch<T>): T =>
  withoutEmpty({ ...thing, ...patch }) as T;
