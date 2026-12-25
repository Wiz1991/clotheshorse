// What this device keeps. Storage can be switched off or full, in a private window for example: then things last as long as the page.

/** Null when nothing is stored or storage is switched off. */
export function readStored(key: string, storage: () => Storage = () => localStorage) {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

/** Without a text it is removed. */
export function writeStored(
  key: string,
  text: string | null,
  storage: () => Storage = () => localStorage,
) {
  try {
    if (text) {
      storage().setItem(key, text);
    } else {
      storage().removeItem(key);
    }
  } catch {
    // it lasts as long as the page
  }
}

export const forThisTab = () => sessionStorage;
