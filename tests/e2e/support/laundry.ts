import { expect, type Page } from '@playwright/test';
import { upcoming } from '../../../shared/logic.ts';
import type { State } from '../../../shared/types.ts';
import type { Wash } from '../../../shared/washing.ts';
import { findDeadlines, sortIntoLoads } from '../../../web/src/features/laundry/loads.ts';
import { button } from './controls.ts';
import { WORDS } from './words.ts';

const PLAN_DAYS = 10;

/** The loads that wait, as the screens sort them. */
export const loadsIn = (state: State): Wash[] =>
  sortIntoLoads(state, findDeadlines(state, upcoming(state, PLAN_DAYS))).map(load => load.w);

/** The load one piece goes in. */
export const loadWith = (state: State, id: string) =>
  loadsIn(state).find(load => load.items.some(item => item.id === id))!;

export const loadList = (page: Page) => page.getByRole('list', { name: WORDS.laundry.loads });

/** Opens a load on Laundry, unless it is open: the first one is from the start. */
export async function openLoad(page: Page, name: string) {
  const row = button(loadList(page), new RegExp(`^${name}`)).first();
  await expect(row).toBeVisible();
  const isPressed = (await row.getAttribute('aria-pressed')) === 'true';
  if (!isPressed && (await row.getAttribute('aria-expanded')) !== 'true') {
    await row.click();
  }
}

/** The way back on the page of the machine. */
export const goBackToLaundry = (page: Page) => page.getByTitle('Laundry', { exact: true }).click();
