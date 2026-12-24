// Talking to the assistant in a scenario. It is one sidebar for every page, opened by the button at the top, on a phone by the one at the bottom: beside the page on a laptop, over it on anything narrower.
import type { Page } from '@playwright/test';
import { button, expect, W } from './test.ts';
export const talk = (p: Page) => p.locator(`section[aria-label="${W.plan.talk}"]`);
/** The way in: only one of the two is there. */
export const opener = (p: Page) => p.locator('#bar, nav').getByRole('button', { name: W.plan.talk, exact: true });
/** What the person wrote, in the conversation. */
export const said = (p: Page, text: string) => talk(p).locator('[data-mine]').filter({ hasText: text }).last();
/** Opens it unless it is open. On a phone it is there again by itself after a reload, like any page one can go back from. */
export const openTalk = async (p: Page) => { await expect(p.locator('main#view')).toBeVisible(); if (!await p.evaluate(() => !!history.state?.assistant) && !await talk(p).isVisible()) await opener(p).click(); await expect(talk(p)).toBeVisible(); };
export const say = async (p: Page, text: string) => { await openTalk(p); await talk(p).getByRole('textbox', { name: W.plan.message }).fill(text); await button(talk(p), W.plan.send).click(); await expect(said(p, text)).toBeVisible(); await expect(button(talk(p), W.plan.stop)).toHaveCount(0); };
/** Out of it again: "Back" where it covers the page, "Close" beside it. */
export const leave = async (p: Page) => { if (await talk(p).isVisible()) await button(talk(p), new RegExp(`^(${W.plan.back}|${W.close})$`)).filter({ visible: true }).click(); await expect(talk(p)).toBeHidden(); };
