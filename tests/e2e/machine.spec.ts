// The washing machine and the dryer: from their manual, typed in, and as an example.
import type { Page } from '@playwright/test';
import { where } from '../../shared/logic.ts';
import type { State } from '../../shared/types.ts';
import { selectOf, type Wash } from '../../shared/washing.ts';
import { button, chooseFromList, exactButton, mainView } from './support/controls.ts';
import type { Dresser } from './support/dresser.ts';
import { findFaults } from './support/faults.ts';
import { goBackToLaundry, loadList, loadsIn, openLoad } from './support/laundry.ts';
import { CLOTHES } from './support/sample.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { MINUTE } from './support/time.ts';
import { WORDS } from './support/words.ts';

const LAUNDRY = WORDS.laundry;

/** The loads for which the machine has a programme. */
const loadsWithProgramme = (state: State) => loadsIn(state).filter(load => load.set);

const removeMachine = (dresser: Dresser) => dresser.call('DELETE', '/api/machine');

async function fillInMachine(page: Page) {
  await mainView(page).getByLabel('Brand').fill('Norda');
  await mainView(page).getByLabel('Model').fill('WX 840');
}

const programmes = (page: Page) =>
  mainView(page).getByRole('list', { name: LAUNDRY.programmes, exact: true });
const dryingProgrammes = (page: Page) =>
  mainView(page).getByRole('list', { name: LAUNDRY.dryingProgrammes });

/** What is open: beside the list on a laptop, in it on a phone. */
function openedLoad(page: Page, load: Wash) {
  const beside = page.getByRole('region', { name: load.name, exact: true });
  const inTheList = loadList(page)
    .getByRole('listitem')
    .filter({ has: page.locator('[aria-expanded=true]') });
  return beside.or(inTheList).first();
}

test.describe('with a key', () => {
  test.use({ keys: true });

  test('from the model to what to select, on the phone and beside the machine', async ({
    page,
    dresser,
  }) => {
    test.slow();
    await removeMachine(dresser);
    const sheet = page.getByRole('dialog');

    await test.step('the manual is found and read', async () => {
      await openScreen(page, 'laundry');
      await page.getByRole('link', { name: LAUNDRY.addMachine }).click();
      await fillInMachine(page);
      await button(mainView(page), 'Find manual').click();
      await expect(programmes(page)).toContainText('Easy Care', { timeout: 60_000 });
      await expect(dryingProgrammes(page)).toContainText('Cupboard Dry');

      const machine = (await dresser.state()).machine!;
      expect(machine).toMatchObject({
        state: 'ready',
        kg: 8,
        dryKg: 5,
        manual: { file: true, pages: 40 },
      });
      expect(machine.programmes.every(programme => !programme.unsure.length)).toBe(true);
    });

    await test.step('a figure is corrected by hand', async () => {
      await button(mainView(page), /^Wool/).click();
      const manualPage = sheet.getByRole('link', { name: 'Manual, page 14' });
      await expect(manualPage).toHaveAttribute('href', '/api/machine/manual#page=14');
      await sheet.getByLabel('Minutes').fill('55');
      await exactButton(sheet, WORDS.save).click();
      await dresser.until(({ machine }) => {
        const wool = machine!.programmes.find(programme => programme.name === 'Wool')!;
        return wool.minutes === 55;
      });
      await expect(programmes(page), 'back in the list').toBeVisible();
      await expect(sheet).toBeHidden();
    });

    await openScreen(page, 'laundry');
    await page.reload(); // without the message on top
    const loads = loadsWithProgramme(await dresser.state());
    expect(loads.length).toBeGreaterThan(0);
    const [firstLoad] = loads;

    await test.step('every load says what to select', async () => {
      for (const load of loads) {
        await openLoad(page, load.name);
        const opened = openedLoad(page, load);
        await expect(opened).toContainText(load.set!.programme.name);
        await expect(opened).toContainText(`${load.set!.temp}°`);
        for (const { programme } of load.tumble) {
          if (programme) {
            await expect(opened).toContainText(programme.name);
          }
        }
      }
      await expect(loadList(page)).toContainText(firstLoad.name);
      await openLoad(page, firstLoad.name);
      await expect(openedLoad(page, firstLoad)).toContainText('drawer II');
    });

    await test.step('the same on the wall, and the time of the programme counts', async () => {
      await openScreen(page, 'wall');
      // with its number: the clothes for at home have a Laundry button each
      await button(page, /^Laundry \d/).click();
      for (const setting of selectOf(firstLoad)) {
        await expect(sheet).toContainText(setting);
      }
      await button(sheet, `${LAUNDRY.startWash}, ${firstLoad.name}`).click();

      const idsOfLoad = firstLoad.items.map(item => item.id);
      const [washing] = await dresser.until(({ items }) => {
        const inMachine = items.filter(
          ({ id, status }) => status === 'washing' && idsOfLoad.includes(id),
        );
        return inMachine.length === idsOfLoad.length ? inMachine : null;
      });
      expect(washing.washMin).toBe(firstLoad.set!.programme.minutes);
      const timeLeft = where(washing).until! - Date.now();
      expect(timeLeft).toBeLessThan((washing.washMin! + 1) * MINUTE);
    });
  });
});

test('without a key the programmes are typed in, and the way back leads to the laundry', async ({
  page,
  dresser,
}) => {
  await removeMachine(dresser);
  const main = mainView(page);
  const form = page.getByRole('dialog', { name: 'Programme' });
  const press = async (...names: string[]) => {
    for (const name of names) {
      await exactButton(form, name).click();
    }
  };

  await test.step('the machine', async () => {
    await openScreen(page, 'laundry-settings');
    await fillInMachine(page);
    await exactButton(main, WORDS.save).click();
  });

  await test.step('a programme that washes', async () => {
    await button(main, 'Add programme').click();
    await form.getByLabel('Name').fill('Cottons');
    await press('Cotton', 'Darks', 'Cold', '30°', '40°');
    await form.getByLabel('Load, kg').fill('7');
    await press(WORDS.save);
    await dresser.until(state => state.machine?.programmes.length === 1);
    await expect(programmes(page)).toContainText('Up to 40°');
  });

  await test.step('and one that dries, for the same machine', async () => {
    await button(main, 'Add programme').click();
    await form.getByLabel('Name').fill('Low Dry');
    await chooseFromList(page, 'Does', 'Dry');
    await press('Cotton', 'Low');
    await form.getByLabel('Minutes').fill('70');
    await press(WORDS.save);
    await dresser.until(({ settings }) => settings.dryer && settings.dries?.length === 1);
    await expect(dryingProgrammes(page)).toContainText('Low heat');
  });

  await test.step('the way back leads to the laundry', async () => {
    await expect(main).toContainText('Norda WX 840');
    await expect(page.getByRole('switch', { name: LAUNDRY.dryer })).toBeChecked();
    await goBackToLaundry(page);
    await expect(page).toHaveURL(/#laundry$/);
  });

  await test.step('a dark load gets both programmes', async () => {
    const darks = loadsWithProgramme(await dresser.state()).find(
      load => load.set!.programme.name === 'Cottons' && load.tumble.length,
    )!;
    await openLoad(page, darks.name);
    await expect(openedLoad(page, darks)).toContainText('Cottons');
    await expect(openedLoad(page, darks)).toContainText('Low Dry, 1 h 10');
  });
});

test('the example machine shows every step, and leaves with the sample wardrobe', async ({
  page,
  dresser,
}) => {
  const state = await dresser.state();
  /** The one with the white shirt, which has a stain. */
  const load = loadsWithProgramme(state).find(({ items }) =>
    items.some(item => item.id === CLOTHES.whiteShirt),
  )!;
  expect(state.machine!.sample).toBe(true);
  expect(load.set!.programme.by).toBe('example');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await test.step('a load shows every step', async () => {
    await openScreen(page, 'laundry');
    await expect(page.getByRole('link', { name: LAUNDRY.addMachine })).toHaveCount(0);
    await openLoad(page, load.name);

    const opened = openedLoad(page, load);
    for (const name of ['Programme', 'Temperature', 'Spin', 'Time', 'Detergent', 'Weight']) {
      const term = opened.getByRole('term').filter({ hasText: new RegExp(`^${name}$`) });
      await expect(term).toHaveCount(1);
    }
    await expect(opened).toContainText(/treat stain/i);
    const leaveOutButtons = button(opened, new RegExp(`^${LAUNDRY.leaveOut} `));
    await expect(leaveOutButtons).toHaveCount(load.items.length);
    expect(await findFaults(page, 'a load')).toEqual([]);
  });

  await test.step('it leaves with the sample wardrobe', async () => {
    await openScreen(page, 'laundry-settings');
    await expect(mainView(page)).toContainText('Built in');
    await dresser.call('DELETE', '/api/sample');
    expect((await dresser.state()).machine).toBeUndefined();
  });
});
