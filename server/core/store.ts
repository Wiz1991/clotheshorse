// All reads and writes of app data. Every change goes through change(), which bumps the revision, tells other screens, and can be undone.
// Most of the server imports from here. The parts are in store/.
export { Fail } from '../../shared/fail.ts';
export type { Kind, Kinds } from './schema.ts';
export { DEFAULT_SETTINGS } from './store/default-settings.ts';
export { id } from './store/id.ts';
export { Store } from './store/store.ts';
