// Whether a storage does what it says: one file that was sent, or all of it with a file for a try.
import { createHash, randomBytes } from 'node:crypto';
import { md5 } from './disk.ts';
import { Away, type Checksum, type Files, type Span } from './storage.ts';

/** Whether a file arrived as it was sent. Where a service gives no MD5 (AWS with its own encryption keys) the file is read back. */
export async function arrivedWhole(files: Files, key: string, sent: Checksum) {
  const stored = await files.head(key);
  if (!stored || stored.bytes !== sent.bytes) {
    return false;
  }
  if (stored.sum === sent.sum) {
    return true;
  }
  const opened = await files.open(key);
  if (!opened) {
    return false;
  }
  const hash = createHash('md5');
  for await (const chunk of opened.stream) {
    hash.update(chunk);
  }
  return hash.digest('hex') === sent.sum;
}

const assertWorks = (works: boolean, problem: string) => {
  if (!works) {
    throw new Away(`The bucket does not work as it should: ${problem}`, problem);
  }
};
async function readPart(files: Files, key: string, span: Span) {
  const part = await files.open(key, span);
  const chunks: Buffer[] = [];
  for await (const chunk of part?.stream ?? []) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Writes a small file, reads it back whole and in part, finds it in the list and deletes it. Throws the reason when any of that fails. */
export async function check(files: Files) {
  const key = `check/${randomBytes(6).toString('hex')}.txt`;
  const copyKey = key.replace('.', '-2.');
  const content = randomBytes(2000);
  await files.put(key, content);
  try {
    const whole = await files.get(key);
    assertWorks(!!whole?.equals(content), 'what was written cannot be read');
    const part = await readPart(files, key, { from: 10, to: 19 });
    assertWorks(part.equals(content.subarray(10, 20)), 'parts of a file cannot be read');
    const listed = await files.list('check/');
    assertWorks(
      listed.some(file => file.key === key),
      'files cannot be listed',
    );
    await files.copy(key, copyKey);
    const sent = { bytes: content.length, sum: md5(content) };
    assertWorks(await arrivedWhole(files, copyKey, sent), 'files cannot be copied');
  } finally {
    await files.remove([key, copyKey]);
  }
  assertWorks(!(await files.head(key)), 'files cannot be deleted');
}
