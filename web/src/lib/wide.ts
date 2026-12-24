import { useEffect, useState } from 'react';
import { useAssistant } from '../features/assistant/assistant-store.ts';

const TWO_COLUMNS = 1024;
const TWO_COLUMNS_AND_ASSISTANT = 1480;

/** Is there room for two columns? On a laptop and a landscape tablet yes, unless the assistant stands beside the page and takes the second one. */
export function useWide(): boolean {
  const { isOpen: isAssistantOpen } = useAssistant();
  const [width, setWidth] = useState(innerWidth);
  useEffect(() => {
    const update = () => setWidth(innerWidth);
    addEventListener('resize', update);
    return () => removeEventListener('resize', update);
  }, []);
  return width >= (isAssistantOpen ? TWO_COLUMNS_AND_ASSISTANT : TWO_COLUMNS);
}
