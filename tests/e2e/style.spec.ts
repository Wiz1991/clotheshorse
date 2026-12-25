// The Style tab: colouring from a photo or by hand, build and age, comparing colours, likes and dislikes, advice.
import { button, chooseFromList, exactButton } from './support/controls.ts';
import { asFile, asForm, FACE, face, garment, person } from './support/pictures.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const LOOK = WORDS.look;

/** How far two colours are apart: the largest difference in red, green or blue, 0 to 255. */
function distance(one: string, other: string) {
  const channels = (colour: string) =>
    [1, 3, 5].map(start => Number.parseInt(colour.slice(start, start + 2), 16));
  const channelsOfOther = channels(other);
  return Math.max(
    ...channels(one).map((value, channel) => Math.abs(value - channelsOfOther[channel])),
  );
}

test('colouring by hand, build, age and a dislike, without a photo or a key', async ({
  page,
  dresser,
}) => {
  const look = async () => (await dresser.state()).settings.look;
  const sheet = page.getByRole('dialog');
  const birthYear = page.getByLabel(LOOK.born);

  await test.step('what needs a photo or a key is not offered', async () => {
    await openScreen(page, 'you');
    await page.getByRole('link', { name: LOOK.tab }).click();
    await expect(page.getByRole('heading', { name: LOOK.howYouLook })).toBeVisible();
    await expect(button(page, LOOK.getAdvice)).toHaveCount(0);
    await expect(button(page, LOOK.compare), 'needs a photo').toHaveCount(0);
  });

  await test.step('skin, hair and eyes', async () => {
    await exactButton(page, LOOK.change).click();
    const choices = [
      { part: LOOK.skin, index: 3 },
      { part: LOOK.hair, index: 2 },
      { part: LOOK.eyes, index: 1 },
    ];
    for (const { part, index } of choices) {
      const colours = page.getByRole('group', { name: part, exact: true });
      const colour = colours.getByRole('button').nth(index);
      await colour.click();
      await expect(colour).toHaveAttribute('aria-pressed', 'true');
    }
    await dresser.until(({ settings: { look } }) => look.skin && look.hair && look.eyes);
    expect((await look()).src).toEqual({ skin: 'you', hair: 'you', eyes: 'you' });
  });

  await test.step('no hair, and a build', async () => {
    const hair = page.getByRole('group', { name: LOOK.hair, exact: true });
    await button(hair, LOOK.none).click();
    await dresser.until(({ settings }) => settings.look.bald);
    await chooseFromList(page, LOOK.build, 'Athletic');
    await dresser.until(({ settings }) => settings.look.build === 'athletic');
    await button(sheet, LOOK.done).click();
    await expect(sheet).toHaveCount(0);
    const advice = page.getByText(LOOK.suitYou, { exact: true }).first();
    await expect(advice, 'advice on colours follows by itself').toBeVisible();
  });

  await test.step('age', async () => {
    await birthYear.fill('1890');
    await birthYear.press('Tab');
    await expect(birthYear).toHaveAttribute('aria-invalid', 'true');
    expect((await look()).born, 'an impossible year is not saved').toBeUndefined();

    await birthYear.fill('2001');
    await birthYear.press('Tab');
    await dresser.until(({ settings }) => settings.look.born === 2001);
    await button(page, LOOK.seemsYounger).click();
    await dresser.until(({ settings }) => settings.look.seems === 'younger');
  });

  await test.step('a dislike', async () => {
    await exactButton(page, WORDS.add).click();
    const add = exactButton(sheet, WORDS.add);
    await expect(add, 'nothing chosen yet').toBeDisabled();
    await chooseFromList(page, LOOK.dislikedType, 'Jeans');
    await chooseFromList(page, LOOK.dislikedCut, 'Slim');
    await add.click();
    await expect(sheet).toHaveCount(0);
    expect((await look()).rules).toMatchObject([{ say: 'never', type: 'jeans', cut: 'slim' }]);
  });

  await test.step('a dislike can be taken back, and the rest is still there', async () => {
    await page.reload();
    await openScreen(page, 'you-style');
    const removeDislike = button(page, /^Remove .*jeans/i);
    await removeDislike.click();
    await dresser.until(({ settings }) => !settings.look.rules?.length);
    await expect(removeDislike).toHaveCount(0);
    await expect(birthYear).toHaveValue('2001');
  });
});

test.describe('with a photo and a key', () => {
  test.use({ keys: true });

  test('one press reads my photos, then compare colours, get advice, delete a photo', async ({
    page,
    dresser,
  }) => {
    test.slow();
    await dresser.signInAsOwner();
    await dresser.call('PATCH', '/api/settings', { adultConfirmed: true });
    const look = async () => (await dresser.state()).settings.look;

    await test.step('without photos nothing is asked', async () => {
      await openScreen(page, 'you-style');
      const skin = page.getByRole('group', { name: LOOK.skin });
      await expect(skin, 'nobody is asked for a skin colour').toHaveCount(0);
      await expect(exactButton(page, LOOK.change)).toHaveCount(0);
    });

    await test.step('who gets the photos is said before', async () => {
      const PHOTOS = { face: face(), front: person() };
      for (const [kind, picture] of Object.entries(PHOTOS)) {
        const form = await asForm(picture, { kind, anyway: '1' });
        await dresser.call('POST', '/api/body/photos', form);
      }
      await page.reload();
      const notice = page.getByText(
        /^Finds your skin, hair, eyes and build\. Your selfie and full-length photo go to /,
      );
      await expect(notice, 'who gets them is said before').toBeVisible();
    });

    await test.step('one press reads them', async () => {
      await button(page, LOOK.readMyPhotos).click();

      const known = page.getByLabel('What is known');
      await expect(known.getByText('Green')).toBeVisible();
      await expect(
        known.getByText('Average'),
        'the tape measure knows the build better than a picture',
      ).toBeVisible();
      const found = await look();
      expect(found.build).toBe('athletic');
      expect(found.src).toEqual({ skin: 'photo', hair: 'photo', eyes: 'photo', build: 'photo' });
      for (const part of ['skin', 'hair', 'eyes'] as const) {
        const colour = found[part]!;
        const drawn = FACE[part];
        expect(distance(colour, drawn), `${part}: ${colour} for ${drawn}`).toBeLessThan(45);
      }
    });

    await test.step('compare colours', async () => {
      const sheet = page.getByRole('dialog');
      await button(page, LOOK.compare).click();
      for (let comparison = 0; comparison < 14; comparison++) {
        await sheet.locator('button:has(img)').first().click();
      }
      await exactButton(sheet, WORDS.save).click();
      await expect(sheet).toHaveCount(0);
      const { tones } = await look();
      expect(Object.keys(tones ?? {}).length).toBeGreaterThan(8);
    });

    await test.step('get advice', async () => {
      const notice = page.getByText(/^Your selfie and full-length photo go to/);
      await expect(notice, 'the service is named before the photo is sent').toBeVisible();
      await button(page, LOOK.getAdvice).click();
      const advice = await dresser.until(state => state.advice, 40_000);
      expect(advice.sum).toMatch(/mid blue/);
      await expect(page.getByText(advice.sum!)).toBeVisible();
      expect(advice.ideas.length).toBeGreaterThan(0);
      await expect(button(page, LOOK.updateAdvice)).toBeEnabled();
    });

    await test.step('delete a photo', async () => {
      await button(page, 'Delete face photo').click();
      await dresser.until(({ bodyPhotos }) => bodyPhotos.length === 1);
    });
  });

  test('pictures of looks I like become words and likes, and can be deleted', async ({
    page,
    dresser,
  }) => {
    await openScreen(page, 'you-style');
    const looks = page.getByRole('region', { name: 'Looks you like' });
    const removeOvershirts = button(page, 'Remove overshirts');
    await expect(looks.getByText(/reads them once/), 'who reads them is said before').toBeVisible();

    await looks
      .locator('input[type=file]')
      .setInputFiles([
        await asFile('one', garment('#585b3b')),
        await asFile('two', garment('#54382a')),
      ]);

    await expect(looks.getByText(/Loose shapes in heavy cotton/)).toBeVisible();
    await expect(looks.getByText('From 2 pictures')).toBeVisible();
    await expect(removeOvershirts).toBeVisible();

    await button(looks, LOOK.deleteLikedLooks).click();
    await expect(removeOvershirts).toHaveCount(0);
    expect((await dresser.state()).settings.look.liked).toBeUndefined();
  });

  test('follow a Pinterest board, wear one of its looks, and unfollow it', async ({
    page,
    dresser,
  }) => {
    const looks = page.getByRole('region', { name: 'Looks you like' });

    await test.step('a link is enough', async () => {
      await openScreen(page, 'you-style');
      await looks.getByLabel(LOOK.pinterestBoard).fill('https://www.pinterest.com/someone/looks/');
      await button(looks, LOOK.follow).click();
      await expect(looks.getByText('4 looks, checked today')).toBeVisible();
      await expect(looks.getByText(/Loose jeans and one heavy layer/)).toBeVisible();
      await expect(button(page, 'Remove wide jeans')).toBeVisible();
    });

    await test.step('a look from own clean clothes', async () => {
      await looks.getByRole('link', { name: 'Saved looks' }).click();
      const saved = page.getByRole('region', { name: 'Looks from Pinterest' });
      await button(saved, /^Olive overshirt over a white T-shirt/).click();
      await expect(page.getByRole('heading', { name: 'Wear this look' })).toBeVisible();
      await button(page, WORDS.item.wearToday).click();
      const wearing = await dresser.until(state => state.wearing);
      const { items } = await dresser.state();
      const types = items.filter(({ id }) => wearing.ids.includes(id)).map(({ type }) => type);
      expect(types).toEqual(expect.arrayContaining(['overshirt', 'tee', 'jeans', 'sneaker']));
    });

    await test.step('unfollow', async () => {
      await openScreen(page, 'you-style');
      await button(looks, 'More').click();
      await page.getByRole('menuitem', { name: LOOK.unfollow }).click();
      await expect(looks.getByLabel(LOOK.pinterestBoard)).toBeVisible();
      expect((await dresser.state()).settings.look.rules).toEqual([]);
    });
  });
});
