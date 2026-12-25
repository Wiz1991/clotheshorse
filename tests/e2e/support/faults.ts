// Checks for any screen: nothing sticks out, nothing is too small to tap, nothing a screen reader trips over.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/** Things wider than the screen, unless they sit in a strip that scrolls on purpose. */
const findTooWide = (page: Page) =>
  page.evaluate(() => {
    const MOST_FAULTS = 6;
    const root = document.documentElement;
    const screenWidth = root.clientWidth;
    const faults: string[] = [];
    if (root.scrollWidth > screenWidth + 1) {
      faults.push(`page is ${root.scrollWidth} wide on a ${screenWidth} screen`);
    }

    const isInStrip = (element: Element) => {
      let parent = element.parentElement;
      while (parent && parent !== document.body) {
        const { overflowX } = getComputedStyle(parent);
        if (['auto', 'scroll', 'hidden', 'clip'].includes(overflowX)) {
          return true;
        }
        parent = parent.parentElement;
      }
      return false;
    };

    for (const element of document.body.querySelectorAll('*')) {
      const { width, height, left, right } = element.getBoundingClientRect();
      // the wall view bleeds over the edge on purpose, so that it can drift a few pixels and not burn in
      const allowance = element.closest('.wallv') ? 13 : 1.5;
      const sticksOut = right > screenWidth + allowance || left < -allowance;
      if (
        width &&
        height &&
        sticksOut &&
        getComputedStyle(element).position !== 'fixed' &&
        !isInStrip(element)
      ) {
        const tag = element.tagName.toLowerCase();
        const classes = String((element as HTMLElement).className).slice(0, 40);
        faults.push(`${tag}.${classes} spans ${Math.round(left)} to ${Math.round(right)}`);
      }
    }
    return faults.slice(0, MOST_FAULTS);
  });

/** Controls a finger would miss: under 44 px in either direction (36 for a mouse, see docs/UI.md), counting an enlarged hit area or the label around it. Links inside a sentence are exempt, as in WCAG 2.5.8. */
const findTooSmall = (page: Page) =>
  page.evaluate(() => {
    const MOST_FAULTS = 12;
    const CONTROLS =
      'a[href],button,input,select,textarea,summary,[role=button],[role=switch],[role=tab]';
    const least = matchMedia('(pointer: coarse)').matches ? 44 : 36;
    // a sheet covers the rest
    const top = document.querySelector('[role=dialog],dialog[open]') ?? document.body;
    const faults: string[] = [];
    const seen = new Set<Element>();

    /** What a finger can hit: for a box or a switch also the label around it. */
    const targetOf = (control: HTMLElement): HTMLElement => {
      const canHaveLabel = control.matches('input,[role=switch],[role=checkbox]');
      return (canHaveLabel && control.closest('label')) || control;
    };

    const cannotBeUsed = (control: HTMLElement) =>
      getComputedStyle(control).visibility === 'hidden' ||
      (control as HTMLButtonElement).disabled ||
      control.closest('[inert],[hidden]') !== null ||
      !control.checkVisibility?.();

    /** The name under a picture leads to the same place as the picture, which is large enough (WCAG 2.5.8, equivalent). */
    const hasLargerTwin = (link: HTMLAnchorElement) =>
      [...top.querySelectorAll<HTMLAnchorElement>('a[href]')].some(
        other =>
          other !== link &&
          other.href === link.href &&
          other.offsetWidth >= least &&
          other.offsetHeight >= least,
      );

    const isInSentence = (link: HTMLElement) =>
      getComputedStyle(link).display === 'inline' &&
      link.parentElement!.textContent!.trim().length > link.textContent!.trim().length + 3;

    /** Whether a tap that far from the middle still lands on it, in all four directions. */
    const hasLargeHitArea = (control: HTMLElement, target: HTMLElement) => {
      const { x, y, width, height } = target.getBoundingClientRect();
      const middleX = x + width / 2;
      const middleY = y + height / 2;
      const reach = least / 2 - 1;
      const taps = [
        [middleX - reach, middleY],
        [middleX + reach, middleY],
        [middleX, middleY - reach],
        [middleX, middleY + reach],
      ];
      return taps
        .filter(([tapX, tapY]) => tapX > 0 && tapY > 0 && tapX < innerWidth && tapY < innerHeight)
        .every(([tapX, tapY]) => {
          const hit = document.elementFromPoint(tapX, tapY);
          return hit !== null && (target.contains(hit) || control.contains(hit));
        });
    };

    for (const control of top.querySelectorAll<HTMLElement>(CONTROLS)) {
      const target = targetOf(control);
      const size = target.getBoundingClientRect();
      if (seen.has(target) || !size.width || !size.height || cannotBeUsed(control)) {
        continue;
      }
      seen.add(target);

      if (size.width >= least - 0.5 && size.height >= least - 0.5) {
        continue;
      }
      if (
        control instanceof HTMLAnchorElement &&
        (hasLargerTwin(control) || isInSentence(control))
      ) {
        continue;
      }
      // only what is on the screen can be hit
      target.scrollIntoView({ block: 'center', inline: 'center' });
      if (!hasLargeHitArea(control, target)) {
        const { width, height } = target.getBoundingClientRect();
        const tag = control.tagName.toLowerCase();
        const name = (control.getAttribute('aria-label') ?? control.textContent ?? '').trim();
        const measures = `${Math.round(width)}x${Math.round(height)}`;
        faults.push(`${tag} "${name.slice(0, 40)}" is ${measures}`);
      }
    }
    scrollTo(0, 0);
    return faults.slice(0, MOST_FAULTS);
  });

/** Serious accessibility faults only, each with where it is. */
async function findInaccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
    // the one rule left out is still experimental in axe and off by default
    .disableRules(['label-content-name-mismatch'])
    .analyze();

  const serious = violations.filter(({ impact }) => impact === 'serious' || impact === 'critical');
  return serious.map(({ id, nodes }) => {
    const places = nodes.slice(0, 4).map(node => {
      const place = node.target.join(' ');
      return id === 'color-contrast' ? `${place} ${node.any[0]?.data?.contrastRatio}` : place;
    });
    return `${id}: ${places.join(' | ')}`;
  });
}

/** While something fades in it is too pale, and while it slides in it sticks out. What turns for ever is not waited for. */
const waitUntilStill = (page: Page) =>
  page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        ({ playState, effect }) =>
          playState !== 'running' ||
          effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY,
      ),
  );

/** Everything above at once, one line per fault. */
export async function findFaults(page: Page, screen: string) {
  await waitUntilStill(page);
  const tooWide = await findTooWide(page);
  const tooSmall = await findTooSmall(page);
  const inaccessible = await findInaccessible(page);
  return [
    ...tooWide.map(fault => `${screen}: too wide: ${fault}`),
    ...tooSmall.map(fault => `${screen}: too small: ${fault}`),
    ...inaccessible.map(fault => `${screen}: ${fault}`),
  ];
}
