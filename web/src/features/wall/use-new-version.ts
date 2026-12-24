import { useEffect } from 'react';
import { MINUTE } from './use-minute.ts';

const findAppScript = (page: Document) =>
  [...page.querySelectorAll('script[type=module][src]')]
    .map(script => script.getAttribute('src')!)
    .find(address => /\/assets\//.test(address));

async function fetchAppScript() {
  const answer = await fetch('/', { cache: 'no-store' });
  if (!answer.ok) {
    return undefined;
  }
  return findAppScript(new DOMParser().parseFromString(await answer.text(), 'text/html'));
}

/** After an update on the server the wall loads the new version by itself, when nobody is using it. */
export function useNewVersion(isQuiet: () => boolean) {
  useEffect(() => {
    const current = findAppScript(document);
    if (!current) {
      return;
    }
    const check = async () => {
      if (!isQuiet() || document.hidden) {
        return;
      }
      try {
        const latest = await fetchAppScript();
        if (latest && latest !== current) {
          location.reload();
        }
      } catch {
        // offline
      }
    };
    const timer = setInterval(check, 15 * MINUTE);
    return () => clearInterval(timer);
  }, []);
}
