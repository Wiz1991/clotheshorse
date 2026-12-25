// How people get in here, chosen by whoever runs the server: a name and a password, Google, or no sign-in at all.

const WAYS = ['password', 'google', 'none'] as const;
export type SignInWay = (typeof WAYS)[number];

/** SIGN_IN. Without it a server that has a list of addresses stays with Google, and any other asks for a password. Leaving the door open is only ever done by name. */
export function signInWay(): SignInWay {
  const setting = (process.env.SIGN_IN ?? '').trim().toLowerCase();
  if (!setting) {
    const hasList = [process.env.OWNER_EMAIL, process.env.ALLOWED_EMAILS].some(list =>
      list?.trim(),
    );
    return hasList ? 'google' : 'password';
  }
  const way = WAYS.find(one => one === setting);
  if (!way) {
    throw new Error(`SIGN_IN is "${setting}". It can be ${WAYS.join(', ')}.`);
  }
  return way;
}
