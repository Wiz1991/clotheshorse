// The files and the text of receipts. What was chosen stays here until the server has it.
import { create } from 'zustand';
import { forThisTab, readStored, writeStored } from '../../../lib/stored.ts';

interface Papers {
  files: File[];
  text: string;
}

const STORAGE_KEY = 'dresser.receipt';
const MOST_FILES = 12;

export const PAPER_TYPES =
  'image/jpeg,image/png,image/webp,application/pdf,message/rfc822,.eml,.pdf';

export const usePapers = create<Papers>(() => ({
  files: [],
  text: readStored(STORAGE_KEY, forThisTab) ?? '',
}));

export function changePapers(changes: Partial<Papers>) {
  usePapers.setState(changes);
  writeStored(STORAGE_KEY, usePapers.getState().text, forThisTab);
}

/** A PDF or a saved email. A picture may be one of a receipt too, but nobody can tell from the file. */
export const isPaper = (file: File) =>
  /pdf|rfc822/.test(file.type) || /\.(pdf|eml)$/i.test(file.name);

export const addPapers = (files: File[]) =>
  changePapers({ files: [...usePapers.getState().files, ...files].slice(0, MOST_FILES) });
