/** The number in what was typed, with a comma or a point. Undefined when there is none, or it is below zero. */
export function readNumber(text: string) {
  const number = Number.parseFloat(text.replace(/[^\d.,-]/g, '').replace(',', '.'));
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}
