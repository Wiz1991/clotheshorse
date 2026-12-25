// The few sums measuring pictures needs.
const sorted = (values: number[]) => [...values].sort((a, b) => a - b);

/** 0 when there are no values. */
export function median(values: number[]) {
  if (!values.length) {
    return 0;
  }
  const inOrder = sorted(values);
  const middle = inOrder.length >> 1;
  return inOrder.length % 2 ? inOrder[middle] : (inOrder[middle - 1] + inOrder[middle]) / 2;
}

/** The value that this share of the values lies below. */
export function quantile(values: number[], share: number) {
  const inOrder = sorted(values);
  return inOrder[Math.min(inOrder.length - 1, Math.floor(inOrder.length * share))] ?? 0;
}
