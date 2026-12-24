// Where things are on the disk. Nothing else works out a path from its own place in the source.
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..');

export const PACKAGE_FILE = join(ROOT, 'package.json');
export const MIGRATIONS_DIR = join(ROOT, 'server', 'migrations');
/** Read when it is needed: the tests change the environment. */
export const dataDir = () => process.env.DATA_DIR ?? join(ROOT, 'data');
export const modelsDir = () => process.env.MODELS_DIR ?? join(dataDir(), 'models');
export const webDir = () => process.env.WEB_DIR ?? join(ROOT, 'dist');
