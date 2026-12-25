// Putting Dresser on a phone's home screen or in a computer's dock. Chrome and Edge can ask; Safari and Firefox cannot, so there the steps are shown.
import { useState, useSyncExternalStore } from 'react';
import { Button } from '../components/ui/button.tsx';
import { Icon, type IconName } from '../components/ui/Icon.tsx';
import { Sheet } from '../components/ui/Sheet.tsx';
import { isIos, standalone, useUpdate } from './pwa.tsx';

type InstallPrompt = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
/** How it goes on this device. */
export type How = 'ask' | ManualHow | 'https' | null;
/** The browser cannot ask, so its own steps are shown. */
type ManualHow = 'ios' | 'mac' | 'android' | 'windows';

let installPrompt: InstallPrompt | null = null;
let isInstalled = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const findSafariVersion = () => Number(/Version\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0);

/** Safari on a Mac, which can add to the Dock since version 17. */
function canAddToDock() {
  const { userAgent } = navigator;
  const isMac = /Macintosh/.test(userAgent) && !/Chrom|Edg|Firefox|OPR/.test(userAgent);
  return isMac && /Version\/\d+.*Safari/.test(userAgent) && findSafariVersion() >= 17;
}

const isAndroid = () => /Android/.test(navigator.userAgent);
const findFirefoxVersion = () => Number(/Firefox\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0);

/** Without the browser asking. Firefox can do it on Windows since version 143, and not at all on a Mac or on Linux. */
function findManualHow(): ManualHow | null {
  if (isIos()) {
    return 'ios';
  }
  if (isAndroid()) {
    return 'android';
  }
  if (canAddToDock()) {
    return 'mac';
  }
  return /Windows/.test(navigator.userAgent) && findFirefoxVersion() >= 143 ? 'windows' : null;
}

/** Nothing when Dresser runs as an app already, or this browser has no way: Chrome stays silent when Dresser is installed. */
function findHow(): How {
  if (isInstalled || standalone()) {
    return null;
  }
  if (!isSecureContext) {
    return 'https';
  }
  return installPrompt ? 'ask' : findManualHow();
}

export const useInstall = () => useSyncExternalStore(subscribe, findHow);

/** Called once at the start: the browser says only once that it can ask. */
export function watchInstall() {
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event as InstallPrompt;
    notify();
  });
  addEventListener('appinstalled', () => {
    isInstalled = true;
    installPrompt = null;
    endOffer();
  });
}

async function askToInstall() {
  const prompt = installPrompt;
  if (!prompt) {
    return;
  }
  // it can be used only once
  installPrompt = null;
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  if (outcome === 'accepted') {
    isInstalled = true;
  }
  notify();
}

/* ---- the offer after the first sign-in on a phone, once ---- */
const OFFER_KEY = 'dresser.install';

function readOffer() {
  try {
    return localStorage.getItem(OFFER_KEY);
  } catch {
    return 'done';
  }
}

function writeOffer(value: 'offer' | 'done') {
  try {
    localStorage.setItem(OFFER_KEY, value);
  } catch {
    // private window: no offer
  }
  notify();
}

const endOffer = () => writeOffer('done');
const isOffered = () => readOffer() === 'offer';
const isPhone = () =>
  matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;

/** Someone is signed in here, on their own device. */
export function offerInstall() {
  if (!readOffer() && isPhone() && !standalone()) {
    writeOffer('offer');
  }
}

/* ---- the steps where the browser cannot ask ---- */
type Step = [icon: IconName, text: string];

const MAC_STEPS: Step[] = [
  ['share', 'Share'],
  ['dock', 'Add to Dock'],
];

const WINDOWS_STEPS: Step[] = [['apps', 'Web apps button in the address bar']];

/** Every browser there has it in the menu. */
const listAndroidSteps = (): Step[] => [
  ['menu', 'Menu'],
  ['addhome', findFirefoxVersion() ? 'Install' : 'Add to Home screen'],
];

/** An iPhone keeps Share in a menu since version 26, under another name in each. An iPad never does. */
function findShareMenu(version: number): Step[] {
  if (!/iPhone|iPod/.test(navigator.userAgent) || version < 26) {
    return [];
  }
  return version === 26 ? [['more', 'More']] : [['pagemenu', 'Page menu']];
}

/** As Safari shows it on iOS 26.3 and 27.3. Since 26 the share sheet hides the rest behind View More. Its version is in "Version/", the one after "OS" no longer counts up. */
function listSteps(how: ManualHow): Step[] {
  if (how === 'mac') {
    return MAC_STEPS;
  }
  if (how === 'windows') {
    return WINDOWS_STEPS;
  }
  if (how === 'android') {
    return listAndroidSteps();
  }
  const version = findSafariVersion();
  const viewMore: Step[] = version < 26 ? [] : [['chevron', 'View More']];
  return [
    ...findShareMenu(version),
    ['share', 'Share'],
    ...viewMore,
    ['addhome', 'Add to Home Screen'],
  ];
}

const InstallSteps = ({ how, close }: { how: ManualHow; close: () => void }) => (
  <Sheet title="Install app" close={close}>
    <ol className="divide-y border-y">
      {listSteps(how).map(([icon, text]) => (
        <li key={text} className="flex min-h-14 items-center gap-4 text-sm">
          <Icon name={icon} size={24} />
          {text}
        </li>
      ))}
    </ol>
  </Sheet>
);

/** What a button for it does, and the sheet with the steps while it is open. */
export function useInstallButton() {
  const how = useInstall();
  const [isOpen, setIsOpen] = useState(false);
  const manualHow = how === 'ask' || how === 'https' ? null : how;
  const press = () => {
    if (how === 'ask') {
      askToInstall();
    } else if (manualHow) {
      setIsOpen(true);
    }
  };
  const sheet =
    isOpen && manualHow ? <InstallSteps how={manualHow} close={() => setIsOpen(false)} /> : null;
  return { how, press, sheet };
}

/** Above the tab bar, where the update message also comes; that one goes first. */
export function InstallBar() {
  const isOnOffer = useSyncExternalStore(subscribe, isOffered);
  const hasUpdate = useUpdate();
  const { how, press, sheet } = useInstallButton();
  const isShown = isOnOffer && !hasUpdate && (how === 'ask' || how === 'ios' || how === 'android');
  const accept = () => {
    press();
    endOffer();
  };
  return (
    <>
      {isShown && (
        <div
          className="fixed bottom-[calc(5rem+var(--dock,0px)+env(safe-area-inset-bottom,0px))] left-1/2 z-40 flex w-max -translate-x-1/2 items-center rounded-md border bg-background p-1 text-sm lg:bottom-[calc(1.5rem+var(--dock,0px))]"
          role="region"
          aria-label="Install app"
        >
          <Button type="button" variant="ghost" size="sm" onClick={accept}>
            <Icon name="addhome" size={18} />
            Install app
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Dismiss"
            title="Dismiss"
            onClick={endOffer}
          >
            <Icon name="close" size={16} />
          </Button>
        </div>
      )}
      {sheet}
    </>
  );
}
