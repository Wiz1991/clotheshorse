// Talks to the assistant the way the web app does, and takes the answer apart.
import type { ChatDone, ChatMessage } from '../../shared/types.ts';
import type { TestDresser } from './dresser.ts';

export interface Reply {
  status: number;
  text: string;
  done?: ChatDone;
}

export async function say(
  dresser: TestDresser,
  text: string,
  more: { about?: string; page?: string } = {},
): Promise<Reply> {
  const response = await dresser.post('/api/chat', { text, ...more });
  const chunks = String(response.body)
    .split('\n\n')
    .filter(line => line.startsWith('data: {'))
    .map(line => JSON.parse(line.slice('data: '.length)));
  return {
    status: response.status,
    text: chunks.flatMap(chunk => (chunk.type === 'text-delta' ? [chunk.delta] : [])).join(''),
    done: chunks.find(chunk => chunk.type === 'data-done')?.data,
  };
}

export const messagesOf = async (dresser: TestDresser): Promise<ChatMessage[]> =>
  (await dresser.get('/api/chat')).body.data.messages;
