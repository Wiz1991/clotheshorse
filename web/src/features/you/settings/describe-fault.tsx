import type { Integration } from '../../../../../shared/types.ts';

/** The first sentence of what is wrong with a connection. Undefined while it works, so a caller can go on with `??`. */
export function describeFault(integration?: Integration) {
  if (integration?.state !== 'error') {
    return undefined;
  }
  const firstSentence = integration.detail?.split(/(?<=\.) /)[0].replace(/\.$/, '');
  return <span className="text-destructive">{firstSentence ?? 'Not working'}</span>;
}
