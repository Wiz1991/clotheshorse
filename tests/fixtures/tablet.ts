// A tablet on the wall, paired with the code that the owner reads out.
import type { TestDresser } from './dresser.ts';

/** Gives the cookie of the tablet, and the code that was used up for it. */
export async function pairTablet(dresser: TestDresser, name?: string) {
  const { code } = (await dresser.post('/api/tablets/code')).body as { code: string };
  const paired = await dresser.call('POST', '/api/tablets/pair', { code, name }, { cookie: '' });
  const cookie = String(paired.headers['set-cookie']).split(';')[0];
  return { code, cookie };
}
