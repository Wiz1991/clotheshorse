// A shim: this moved to features/assistant. New code imports it from there.
export {
  AssistantButton,
  AssistantHost,
  AssistantTab,
} from '../../features/assistant/AssistantButtons.tsx';
export {
  type Context,
  closeAssistant,
  openAssistant,
} from '../../features/assistant/assistant-store.ts';
