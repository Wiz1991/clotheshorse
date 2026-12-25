// The stand-ins for outside services. setup.ts starts them once for the whole run and leaves their addresses in the environment.
interface RunningFakes {
  /** The variables that point Dresser at them, with their keys. */
  env: Record<string, string>;
  /** The address of each, by its name. */
  urls: Record<string, string>;
}
export const fakes = (): RunningFakes =>
  JSON.parse(process.env.E2E_FAKES ?? '{"env":{},"urls":{}}');

/** Fakes run on this machine; from inside a container it has another name. */
export const fromContainer = (url: string) =>
  url.replace(/127\.0\.0\.1|localhost/, 'host.docker.internal');

/** What one euro is worth in the tests, so that a converted price can be worked out by hand. */
export const RATES = { GBP: 0.8, USD: 1.25, SEK: 11, CHF: 0.95, JPY: 160, PLN: 4.25 };

/** The address of a stand-in, for something that Dresser itself opens. */
export const fakeUrl = (name: string) => fromContainer(fakes().urls[name]);
