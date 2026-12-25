import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { as, OWNER } from '../../../server/core/user.ts';
import type { Look, StyleRule } from '../../../shared/types.ts';
import { type FakeAI, startFakeAI } from '../../fakes/ai.ts';
import { aPin, type FakePinterest, startFakePinterest } from '../../fakes/pinterest.ts';
import { startDresser, type TestDresser } from '../../fixtures/dresser.ts';
import { withEnv } from '../../fixtures/environment.ts';

const LINK = 'https://www.pinterest.com/someone/looks/';
const TASTE = { words: 'Loose jeans and heavy layers.', onYou: ['Keep the jacket short.'] };
const ORANGE_SCARF = { type: 'scarf', colour: 'Orange', hex: '#d9772b', pattern: 'plain' } as const;

let ai: FakeAI;
let pinterest: FakePinterest;
let dresser: TestDresser;
beforeEach(async () => {
  ai = await startFakeAI();
  pinterest = await startFakePinterest();
  withEnv({ ANTHROPIC_BASE_URL: ai.url, ANTHROPIC_API_KEY: 'fake', ...pinterest.env });
  ai.answers['style:board'] = pinterest.see;
  ai.answers['style:board-taste'] = TASTE;
  dresser = await startDresser({ modules: ['style', 'system'], sample: true, jobs: true });
});
afterEach(async () => {
  await dresser.close();
  await ai.close();
  await pinterest.close();
});

const board = async () => (await dresser.state()).board;
const look = async () => (await dresser.state()).settings.look;
const setLook = (change: Look) => dresser.patch('/api/settings', { look: change });
const questions = (what: string) => ai.calls.filter(call => call.what === what);
const follow = async (link = LINK) => {
  const answer = await dresser.post('/api/style/board', { link });
  await dresser.jobsDone();
  return answer;
};
const readAgain = async () => {
  const answer = await dresser.post('/api/style/board/read');
  await dresser.jobsDone();
  return answer;
};
const lovesFromBoard = async () =>
  ((await look()).rules ?? [])
    .filter(rule => rule.from === 'board')
    .map(({ type, tone, cut, pattern }) => ({ type, tone, cut, pattern }));
const aRule = (about: Partial<StyleRule>): StyleRule => ({
  id: 'own',
  say: 'never',
  at: 1,
  ...about,
});

describe('following a board', () => {
  it('reads the clothes in every picture, newest first', async () => {
    await follow();

    const followed = await board();
    expect(followed).toMatchObject({ url: LINK, name: 'Looks' });
    expect(followed?.reading).toBeUndefined();
    expect(followed?.looks.map(({ about }) => about)).toEqual([
      'Brown jacket, striped T-shirt and dark jeans',
      'Navy jumper with ecru jeans and a burgundy cap',
      'Camel coat, cream jumper and grey trousers',
      'Olive overshirt over a white T-shirt with loose jeans',
    ]);
    expect(followed?.looks[0].pieces[0]).toEqual({
      type: 'jacket',
      colour: 'Brown',
      hex: '#5b4030',
      pattern: 'plain',
    });
  });

  it('puts what the looks have in common into the profile', async () => {
    await follow();

    expect((await look()).board).toMatchObject({
      words: TASTE.words,
      onYou: ['Keep the jacket short'],
      pictures: 4,
    });
    expect(await lovesFromBoard()).toEqual([{ type: 'jeans', cut: 'wide' }]);
  });

  it.each([
    ['with words around it', `Look at this board! ${LINK}?invite_code=1 `],
    ['from another country', 'https://pl.pinterest.com/someone/looks/'],
    ['without https', 'pinterest.com/someone/looks'],
    ['of one part of the board', `${LINK}winter/`],
    ['from the app', 'https://pin.it/looks'],
  ])('takes a link %s', async (_, link) => {
    await follow(link);

    expect((await board())?.url).toBe(LINK);
  });

  it.each([
    ['another site', 'https://example.com/someone/looks/'],
    ['a site that sounds like it', 'https://pinterest.example.com/someone/looks/'],
    ['one pin', 'https://www.pinterest.com/pin/914793680224/'],
    ['a profile', 'https://www.pinterest.com/someone/'],
    ['everything somebody saved', 'https://www.pinterest.com/someone/_saved/'],
    ['no link', 'my board'],
  ])('refuses %s', async (_, link) => {
    const answer = await follow(link);

    expect(answer).toMatchObject({ status: 400, body: { code: 'not_a_board' } });
    expect(await board()).toBeUndefined();
  });

  it('says so when the board is not there or not public', async () => {
    const answer = await follow('https://www.pinterest.com/someone/secret/');

    expect(answer).toMatchObject({ status: 404, body: { code: 'board_gone' } });
    expect(await board()).toBeUndefined();
  });

  it('needs a service that can look at pictures', async () => {
    withEnv({ ANTHROPIC_API_KEY: undefined });

    expect(await follow()).toMatchObject({ status: 409, body: { code: 'no_ai' } });
  });
});

describe('reading it again', () => {
  beforeEach(async () => {
    await follow();
    ai.calls.length = 0;
  });

  it('asks nothing when nothing is new', async () => {
    await readAgain();

    expect(ai.calls).toEqual([]);
  });

  it('shows a model only what is new', async () => {
    pinterest.asked.length = 0;
    pinterest.board.pins.push(aPin('An orange scarf', [ORANGE_SCARF]));

    await readAgain();

    expect(questions('style:board')).toHaveLength(1);
    expect(pinterest.asked.filter(path => path.startsWith('/564x/'))).toHaveLength(1);
    expect((await board())?.looks[0].about).toBe('An orange scarf');
    expect((await board())?.looks).toHaveLength(5);
  });

  it('drops what was taken off the board, without looking at the others again', async () => {
    pinterest.board.pins.pop();

    await readAgain();

    expect((await board())?.looks).toHaveLength(3);
    expect(questions('style:board')).toHaveLength(0);
    expect((await look()).board?.pictures).toBe(3);
  });

  it('keeps older looks that the answer has no room for', async () => {
    pinterest.board.page = 2;

    await readAgain();

    expect((await board())?.looks).toHaveLength(4);
  });

  it('reads old pins once when somebody moves them to the top of a full board', async () => {
    const { board: shown } = pinterest;
    const old = [...shown.pins];
    for (const _ of ['50 new ones', 'and 50 more']) {
      shown.pins.push(...Array.from({ length: 50 }, () => aPin('A scarf', [ORANGE_SCARF])));
      await readAgain();
    }
    expect((await board())?.looks.map(({ about }) => about)).toEqual(Array(100).fill('A scarf'));
    shown.pins = [...shown.pins.filter(pin => !old.includes(pin)), ...old];
    await readAgain();
    expect((await board())?.looks[0].about).toBe('Brown jacket, striped T-shirt and dark jeans');
    ai.calls.length = 0;

    await readAgain();

    expect(ai.calls).toEqual([]);
  });

  it.each([
    [404, 'gone'],
    [503, 'away'],
  ])('keeps the taste when Pinterest answers %i', async (status, problem) => {
    pinterest.board.status = status;
    await readAgain();
    expect((await board())?.problem).toBe(problem);
    expect((await board())?.looks).toHaveLength(4);
    expect((await look()).board?.words).toBe(TASTE.words);

    pinterest.board.status = 200;
    await readAgain();

    expect((await board())?.problem).toBeUndefined();
  });
});

describe('when it goes wrong', () => {
  it('keeps what was read and says that the rest is missing', async () => {
    pinterest.board.pins.push(
      ...Array.from({ length: 4 }, () => aPin('An orange scarf', [ORANGE_SCARF])),
    );
    let round = 0;
    ai.answers['style:board'] = (call: { text: string }) =>
      ++round === 1 ? pinterest.see(call) : { odd: 'answer' };

    await follow();

    const followed = await board();
    expect(followed?.problem).toBe('away');
    expect(followed?.reading).toBeUndefined();
    expect(followed?.looks.length).toBeGreaterThan(3);
  });

  it('takes a board without clothes as it is', async () => {
    pinterest.board.pins = [aPin('', []), aPin('', [])];

    await follow();

    expect((await board())?.looks).toEqual([]);
    expect((await look()).board).toBeUndefined();
    expect(questions('style:board-taste')).toEqual([]);
  });
});

describe('what the person said themselves', () => {
  it('is never contradicted', async () => {
    await setLook({ rules: [aRule({ type: 'jeans' })] });

    await follow();

    expect(await lovesFromBoard()).toEqual([]);
  });

  it('stays taken away', async () => {
    await follow();
    await setLook({ rules: [] });
    pinterest.board.pins.push(aPin('An orange scarf', [ORANGE_SCARF]));

    await readAgain();

    expect(await lovesFromBoard()).toEqual([]);
  });
});

describe('letting it go', () => {
  it('takes back what came from the board and nothing else', async () => {
    const liked = aRule({ id: 'mine', say: 'love', tone: 'olive' });
    await setLook({ rules: [liked] });
    await follow();

    await dresser.delete('/api/style/board');

    expect(await board()).toBeUndefined();
    expect((await look()).board).toBeUndefined();
    expect((await look()).rules).toEqual([liked]);
  });

  it('changes to another board in the middle of reading', async () => {
    await dresser.post('/api/style/board', { link: LINK });
    await dresser.post('/api/style/board', { link: 'https://pin.it/looks' });
    await dresser.jobsDone();

    expect((await board())?.looks).toHaveLength(4);
    expect((await board())?.reading).toBeUndefined();
  });
});

describe('the pictures', () => {
  it('come through this server and are never stored', async () => {
    await follow();
    const before = dresser.server.media.rows().length;
    const [first] = (await board())!.looks;

    const answer = await dresser.get(`/looks/${first.id}`);

    expect(answer.status).toBe(200);
    expect(answer.headers['content-type']).toBe('image/jpeg');
    expect(answer.headers['cache-control']).toBe('private, max-age=86400');
    expect(dresser.server.media.rows()).toHaveLength(before);
  });

  it('are only those of the board', async () => {
    await follow();

    expect((await dresser.get('/looks/1')).status).toBe(404);
  });
});

it('is not shown on a tablet', async () => {
  await follow();

  const { store } = dresser.server;
  const onWall = JSON.stringify(as(OWNER, () => store.state('tablet')));

  expect(onWall).not.toContain('pinterest');
  expect(onWall).not.toContain(TASTE.words);
});

it('moves with a backup', async () => {
  await follow();
  const looks = (await board())?.looks;
  const zip = await dresser.server.app.inject({
    url: '/api/export',
    headers: { 'x-dresser': '1', cookie: dresser.cookie },
  });
  await dresser.delete('/api/style/board');

  await dresser.upload('/api/restore', [
    { name: 'dresser.zip', type: 'application/zip', data: zip.rawPayload },
  ]);

  expect((await board())?.looks).toEqual(looks);
});
