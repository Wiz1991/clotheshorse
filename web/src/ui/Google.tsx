// A shim: this moved to components/ConnectGoogle.tsx and components/GoogleMarks.tsx. ui/add still imports it from here.
import { ConnectGoogle, type ConnectGoogleProps } from '../components/ConnectGoogle.tsx';

export { CalendarMark, GmailMark } from '../components/GoogleMarks.tsx';

// This has the old, short names of the properties too.
export const Connect = ({
  again,
  ready,
  ...rest
}: Omit<ConnectGoogleProps, 'isAgain' | 'isReady'> & { again?: boolean; ready?: boolean }) => (
  <ConnectGoogle isAgain={again} isReady={ready} {...rest} />
);
