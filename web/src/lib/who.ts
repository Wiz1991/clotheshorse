// Several people can use one browser, one after the other. Whoever comes next must find nothing of the one before: no last known state, no pictures, no half-typed forms, no photos that were still waiting to be sent, no alerts.
import { setWho } from './api.ts';
import { forget } from './pwa.tsx';

const WHO_KEY = 'dresser.who';
const LEFT_KEY = 'dresser.left';
const NOBODY = '-';
const FIRST_PERSON = 'owner';
/** About this device, not about a person. */
const DEVICE_KEYS = ['dresser.theme', 'dresser.unit', 'dresser.install'];
const UPLOAD_QUEUE = 'dresser-queue';

/** Does nothing where storage is switched off. */
function tryStorage(change: () => void) {
  try {
    change();
  } catch {
    // nothing was kept either
  }
}

function clearStores(database: IDBDatabase, onDone: () => void) {
  const finish = () => {
    database.close();
    onDone();
  };
  const names = [...database.objectStoreNames];
  if (!names.length) {
    finish();
    return;
  }
  const transaction = database.transaction(names, 'readwrite');
  for (const name of names) {
    transaction.objectStore(name).clear();
  }
  transaction.oncomplete = finish;
  transaction.onerror = finish;
  transaction.onabort = finish;
}

/** Empties a store of the browser without making one that was not there. */
const emptyDatabase = (name: string) =>
  new Promise<void>(resolve => {
    try {
      const request = indexedDB.open(name);
      request.onupgradeneeded = () => request.transaction!.abort();
      request.onerror = () => resolve();
      request.onblocked = () => resolve();
      request.onsuccess = () => clearStores(request.result, resolve);
    } catch {
      resolve();
    }
  });

async function listDatabases() {
  try {
    // older versions of Firefox cannot list them
    const databases = await indexedDB.databases?.();
    return databases?.map(database => database.name ?? '') ?? [];
  } catch {
    return [];
  }
}

async function emptyDatabases() {
  const names = new Set([UPLOAD_QUEUE, ...(await listDatabases())]);
  await Promise.all([...names].filter(name => name.startsWith('dresser')).map(emptyDatabase));
}

function clearStorage() {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('dresser') && !DEVICE_KEYS.includes(key)) {
      localStorage.removeItem(key);
    }
  }
  sessionStorage.clear();
}

/** Or the alerts of the one before would go on arriving here. */
async function stopAlerts() {
  const registration = await navigator.serviceWorker?.getRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  await subscription?.unsubscribe();
}

/** Remove everything of the person who was here. The page still holds some of it in memory, so reload afterwards. */
export async function wipe() {
  tryStorage(clearStorage);
  await emptyDatabases();
  await stopAlerts().catch(() => {});
  await forget();
}

/** Noted before signing out, because the page may be reloaded before everything is cleared. Call the answer when they stay after all. */
export function leaving() {
  tryStorage(() => localStorage.setItem(LEFT_KEY, '1'));
  return () => tryStorage(() => localStorage.removeItem(LEFT_KEY));
}

/** Nobody is signed in: clear what the one who signed out left. A session that merely ended keeps unsent photos for its person, until somebody else comes. */
export async function cleared() {
  try {
    if (!localStorage.getItem(LEFT_KEY)) {
      return;
    }
    await wipe();
    localStorage.setItem(WHO_KEY, NOBODY);
  } catch {
    // storage is switched off
  }
}

function readLastPerson(fallback: string) {
  try {
    // nothing noted: from the time when there was only one
    return localStorage.getItem(WHO_KEY) ?? FIRST_PERSON;
  } catch {
    return fallback;
  }
}

/** True when what this browser kept belongs to this person, and nobody signed out since. From then on everything is sent as theirs. */
export function isStillHere(who: string) {
  try {
    if (localStorage.getItem(WHO_KEY) !== who || localStorage.getItem(LEFT_KEY)) {
      return false;
    }
  } catch {
    return false;
  }
  setWho(who);
  return true;
}

/** Called with the person who is signed in. False when somebody else was here before: their things are gone now, and the page has to start afresh. */
export async function settle(who: string) {
  const before = readLastPerson(who);
  const isSamePerson = before === who || before === NOBODY;
  if (!isSamePerson) {
    await wipe();
  }
  setWho(who);
  try {
    localStorage.setItem(WHO_KEY, who);
  } catch {
    return true;
  }
  return isSamePerson;
}

/** A tablet that shows somebody else's wall now. It has nothing of its own to clear but the last known state and pictures. */
export async function turn(who: string) {
  tryStorage(() => localStorage.setItem(WHO_KEY, who));
  setWho(who);
  await forget();
}
