// The files and the text of receipts. What was chosen stays here until the server has it.
import { useSyncExternalStore } from 'react';

interface Papers {
  files: File[];
  text: string;
}

const STORAGE_KEY = 'dresser.receipt';
const MOST_FILES = 12;

export const PAPER_TYPES =
  'image/jpeg,image/png,image/webp,application/pdf,message/rfc822,.eml,.pdf';

let papers: Papers = { files: [], text: loadText() };
const subscribers = new Set<() => void>();

function loadText() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveText() {
  try {
    if (papers.text) {
      sessionStorage.setItem(STORAGE_KEY, papers.text);
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // memory is enough
  }
}

export function changePapers(changes: Partial<Papers>) {
  papers = { ...papers, ...changes };
  saveText();
  subscribers.forEach(onChange => onChange());
}

const subscribe = (onChange: () => void) => {
  subscribers.add(onChange);
  return () => subscribers.delete(onChange);
};

export const usePapers = () => useSyncExternalStore(subscribe, () => papers);

/** A PDF or a saved email. A picture may be one of a receipt too, but nobody can tell from the file. */
export const isPaper = (file: File) =>
  /pdf|rfc822/.test(file.type) || /\.(pdf|eml)$/i.test(file.name);

export const addPapers = (files: File[]) =>
  changePapers({ files: [...papers.files, ...files].slice(0, MOST_FILES) });
