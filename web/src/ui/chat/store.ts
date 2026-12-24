// A shim: this moved to features/assistant/assistant-store.ts, with words for names.
import { useAssistant } from '../../features/assistant/assistant-store.ts';

export const useTalk = () => ({ open: useAssistant().isOpen });
