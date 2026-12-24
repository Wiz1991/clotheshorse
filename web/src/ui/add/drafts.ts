// A shim: this moved to features/add/drafts, with words for names. The tests still import it from here.
export {
  describeDoubts as toCheck,
  listDoubts as doubts,
} from '../../features/add/drafts/draft-doubts.ts';
export {
  describeSource as nameSource,
  listWaiting as waiting,
} from '../../features/add/drafts/draft-words.ts';
export { findTwin as twin } from '../../features/add/drafts/find-twin.ts';
export {
  isMaterialKnown as compKnown,
  listKnownFacts as settled,
} from '../../features/add/drafts/known-facts.ts';
export {
  findReasonNotToSave,
  isComplete as complete,
  isReadyToSave,
  isSaveable,
} from '../../features/add/drafts/save-rules.ts';
