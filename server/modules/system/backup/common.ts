// What making, checking and restoring a backup have in common.
import { Fail } from '../../../core/store.ts';

export const MB = 2 ** 20;
export const LIMITS = {
  zip: 8192 * MB,
  entries: 60_000,
  json: 128 * MB,
  csv: 64 * MB,
  picture: 48 * MB,
};
/** The names of the files in the zip. The pictures lie in a folder of their own. */
export const DATA_FILE = 'dresser.json';
export const CSV_FILE = 'items.csv';
export const README_FILE = 'README.txt';
export const PICTURES_FOLDER = 'pictures/';

/** Like 2026-12-24, by the clock of the server. */
export const dateStamp = (time = Date.now()) => {
  const date = new Date(time);
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
};

export const noSpace = () =>
  new Fail(
    507,
    'no_space',
    'There is not enough free space on the server for this backup. Nothing was changed.',
  );
