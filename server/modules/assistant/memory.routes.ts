// What the assistant remembers, for the page that lists it. New things are only remembered in the conversation.
import type { Module } from '../../core/context.ts';
import { deleteMemory, listMemories } from './memory.ts';

export const memory: Module = r => {
  r.app.get('/api/memory', async () => ({ data: listMemories(r) }));
  r.app.delete('/api/memory/:id', async request => {
    const { id } = request.params as { id: string };
    return deleteMemory(r, id).change;
  });
};
