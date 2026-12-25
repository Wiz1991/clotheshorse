/** The value that is there most often. Of two as often, the one that comes first. */
export const mostCommon = <T>(values: T[]): T | undefined =>
  [...Map.groupBy(values, value => value)].sort(
    ([, one], [, other]) => other.length - one.length,
  )[0]?.[0];
