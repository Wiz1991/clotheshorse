// Finds the tables in a page or in copied text.
import { load } from 'cheerio';
import { looksLikeSize } from './chart-sizes.ts';

export interface Table {
  rows: string[][];
  /** the words before and beside it, which say what kind of chart it is */
  around: string;
}

export const tablesIn = (source: string, isHtml: boolean): Table[] =>
  isHtml ? tablesInHtml(source) : tablesInText(source);

const onOneLine = (text: string) => text.replace(/\s+/g, ' ');

function tablesInHtml(html: string): Table[] {
  const $ = load(html);
  type Element = ReturnType<typeof tableElements>[number];
  const tableElements = () => $('table').toArray().slice(0, 30);

  const rowsOf = (table: Element) =>
    $(table)
      .find('tr')
      .toArray()
      .map(row =>
        $(row)
          .find('th,td')
          .toArray()
          .map(cell => onOneLine($(cell).text()).trim()),
      )
      .filter(cells => cells.length > 1);
  const wordsAround = (table: Element) => {
    const caption = $(table).find('caption').text();
    const inParents = $(table)
      .parents()
      .slice(0, 3)
      .toArray()
      .map(parent => $(parent).clone().children('table,div:has(table)').remove().end().text())
      .join(' ')
      .slice(0, 700);
    const before = $(table).prevAll().slice(0, 3).text();
    return onOneLine(`${caption} ${inParents} ${before}`);
  };

  return tableElements()
    .map(table => ({ rows: rowsOf(table), around: wordsAround(table) }))
    .filter(table => table.rows.length > 1);
}

function tablesInText(text: string): Table[] {
  const found: Table[] = [];
  let rows: string[][] = [];
  let before = '';
  const endTable = () => {
    if (rows.length > 1) {
      found.push({ rows, around: before.slice(-500) });
    }
    rows = [];
  };
  for (const line of text.split('\n')) {
    const cells = line
      .trim()
      .split(/\s*\|\s*|\t+|\s{2,}|\s*;\s*/)
      .map(cell => cell.trim())
      .filter(Boolean);
    if (cells.length > 1) {
      rows.push(cells);
      continue;
    }
    const words = /\d/.test(line) ? line.trim().split(/\s+/) : cells;
    if (rows.length && words.length > 2 && words.length >= rows[0].length) {
      rows.push(labelAndValues(words, rows[0].length - 1));
      continue;
    }
    endTable();
    before += ' ' + line;
  }
  endTable();
  return found.length ? found : tableOfWords(text);
}

/** "Body length back 67 70 73" with three values: the last three words, and the label before them. */
const labelAndValues = (words: string[], count: number) => [
  words.slice(0, -count).join(' '),
  ...words.slice(-count),
];

/** A plain copy of a table often keeps only single spaces. The row with the sizes says how many values there are. */
function tableOfWords(text: string): Table[] {
  const lines = text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => line.split(/\s+/));
  const headAt = lines.findIndex(words => words.filter(looksLikeSize).length > 1);
  if (headAt < 0) {
    return [];
  }
  const sizes = lines[headAt].filter(looksLikeSize);
  const body = lines
    .slice(headAt + 1)
    .filter(
      words =>
        words.length > sizes.length && words.slice(-sizes.length).every(word => /\d/.test(word)),
    )
    .map(words => labelAndValues(words, sizes.length));
  if (!body.length) {
    return [];
  }
  const around = lines.slice(0, headAt).flat().join(' ').slice(-500);
  return [{ rows: [['', ...sizes], ...body], around }];
}
