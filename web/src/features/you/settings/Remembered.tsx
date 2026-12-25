// What the assistant remembers about the person, each with a way to delete it. Shows nothing while there is nothing.
import { useEffect, useState } from 'react';
import { SectionHeading } from '../../../components/SectionHeading.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { MovingList } from '../../../components/ui/MovingList.tsx';
import { api } from '../../../lib/api.ts';
import { useApp } from '../../../lib/store.tsx';

interface Memory {
  id: string;
  text: string;
}

export function Remembered() {
  const { s: state, act } = useApp();
  const [memories, setMemories] = useState<Memory[]>([]);
  // every change on the server raises the number, an Undo as well
  useEffect(() => {
    api<{ data: Memory[] }>('GET', '/api/memory').then(
      answer => setMemories(answer.data),
      () => {
        /* offline: what is on the page stays */
      },
    );
  }, [state.rev]);

  if (!memories.length) {
    return null;
  }
  return (
    <section aria-label="Remembered">
      <SectionHeading title="Remembered" />
      <MovingList className="divide-y border-y">
        {memories.map(memory => (
          <li key={memory.id} className="flex min-h-12 items-center gap-4 text-sm">
            <span className="min-w-0 flex-1 py-2 break-words">{memory.text}</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${memory.text}`}
              title="Delete"
              onClick={() => void act('DELETE', `/api/memory/${memory.id}`, undefined, 'Deleted')}
            >
              <Icon name="trash" size={18} />
            </Button>
          </li>
        ))}
      </MovingList>
    </section>
  );
}
