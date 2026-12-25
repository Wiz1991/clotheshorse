/** The fields that change. Null takes one away. */
export type Patch<T> = { [K in keyof T]?: T[K] | null };

export const withPatch = <T extends object>(thing: T, patch: Patch<T>): T =>
  Object.fromEntries(
    Object.entries({ ...thing, ...patch }).filter(
      ([, value]) => value !== null && value !== undefined,
    ),
  ) as T;
