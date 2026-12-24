// The clothes as a spreadsheet.
import { TYPES } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { dateStamp } from './common.ts';

const BYTE_ORDER_MARK = '\ufeff';

const COLUMNS: [title: string, value: (item: Item) => unknown][] = [
  ['Name', item => item.name],
  ['Type', item => TYPES[item.type]?.label ?? item.type],
  ['Brand', item => item.brand],
  ['Colour', item => item.colour],
  ['Size', item => item.size],
  ['Material', item => item.comp.map(({ pct, fibre }) => `${pct}% ${fibre}`).join(', ')],
  ['Price', item => item.price],
  ['Currency', item => (item.price === undefined ? '' : item.currency)],
  ['Shop', item => item.store],
  ['Bought', item => item.bought && dateStamp(item.bought)],
  ['Times worn', item => item.total],
  ['Last worn', item => item.last && dateStamp(item.last)],
  ['Status', item => item.status],
  ['Tags', item => item.tags.join(', ')],
  ['Product code', item => item.code],
  ['Link', item => item.url],
  ['Notes', item => item.notes],
];

function cell(value: unknown): string {
  const text = asPlainText(value === undefined || value === null ? '' : String(value));
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** A leading = + - @ would run as a formula in a spreadsheet; a quote in front keeps it text. */
function asPlainText(text: string): string {
  const isFormula = /^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text);
  return isFormula ? "'" + text : text;
}

export function csv(items: Item[]): string {
  const titles = COLUMNS.map(([title]) => title);
  const rows = items.map(item => COLUMNS.map(([, value]) => value(item)));
  const lines = [titles, ...rows].map(row => row.map(cell).join(','));
  return BYTE_ORDER_MARK + lines.join('\r\n') + '\r\n';
}
